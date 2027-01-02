import { createHash } from "node:crypto";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { onCall, HttpsError, type CallableRequest } from "firebase-functions/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import {
    SPORTS_API_KEY,
    SUPPORTED_LEAGUES,
    fetchFromApiDirect,
    getEventRef,
    getMatchRef,
    mapEvent,
    mapFixtureToMatch,
    mapLineup,
    refreshStandings,
    type ApiEvent,
    type ApiFixture,
    type ApiLineup,
    type ApiOddsResponse,
} from "./sportsapi";
import { readFlags } from "./flags";
import { FREE_LIMIT, FREE_POLL_MINUTES, MATCHES_PER_CALL, planLiveSync, SAFETY_CALLS, utcDay } from "./syncPlan";

/**
 * Synchro des matchs. L'offre gratuite d'API-Football refuse la saison en cours, mais
 * accepte `fixtures?date=` pour hier, aujourd'hui et demain, tous championnats confondus.
 * Au-delà de 100 appels par jour (offre payante), les matchs en cours sont relevés chaque minute
 * avec leurs buts et compositions, le calendrier s'étend et les classements sont mis à jour.
 * L'offre est reconnue au plafond annoncé par l'API : changer d'abonnement ne demande pas de changer le code.
 */

const db = admin.firestore();
const APP_ID = "botola-v1";
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const PAID_DAYS_AHEAD = 7;
/** Au-delà, un match resté « en cours » attend la synchro du matin. */
const LIVE_WINDOW = 4 * 60 * 60 * 1000;
const FINAL = ["FINISHED", "CANCELLED", "POSTPONED"];
const BET365 = 8;
const MATCH_WINNER = 1;
const MAX_ODDS_PER_RUN = 20;
/** Offre gratuite : appels laissés aux scores du jour, que la recherche des cotes n'entame pas. */
const LIVE_RESERVE = 40;
const MAX_DETAIL_ATTEMPTS = 3;
const TIMEOUT_SECONDS = 540;

const adminDoc = (path: string) => db.doc(`artifacts/${APP_ID}/admin/${path}`);
const matchesRef = () => db.collection(`artifacts/${APP_ID}/public/data/matches`);

type FixtureDetails = ApiFixture & { events?: ApiEvent[]; lineups?: ApiLineup[] };

/** Appels restants aujourd'hui, d'après notre compteur et celui du fournisseur. */
const readQuota = async (now: number) => {
    const statsOf = async (time: number) => (await adminDoc(`api_monitoring/daily_stats/${utcDay(time)}`).get()).data() || {};
    const stats = await statsOf(now);
    // Juste après minuit UTC, aucun appel n'a encore donné le plafond : celui de la veille évite de ralentir un match du soir
    const limit = Number(stats.last_limit ?? (await statsOf(now - DAY)).last_limit) || FREE_LIMIT;
    const cap = (await readFlags()).api_settings.max_daily_calls;
    const byUs = Math.min(limit, cap) - (Number(stats.total_calls) || 0);
    const left = typeof stats.last_remaining === "number" ? Math.min(byUs, stats.last_remaining) : byUs;
    return { left, isPaid: limit > FREE_LIMIT };
};

const signature = (match: admin.firestore.DocumentData) => JSON.stringify([
    match.status, match.minute, match.score?.h, match.score?.a, match.kickoff_at?.toMillis?.(),
    match.home, match.away, match.hadPenaltyShootout ?? false, match.penaltyScore ?? null, match.league_round ?? null,
]);

/** Enregistre les matchs suivis qui ont changé ; ceux verrouillés par un admin sont laissés. */
const saveFixtures = async (fixtures: ApiFixture[]) => {
    const matches = fixtures.filter((f) => f.league.id in SUPPORTED_LEAGUES).map(mapFixtureToMatch);
    if (matches.length === 0) return 0;
    const current = await db.getAll(...matches.map((m) => getMatchRef(m.id)));
    const batch = db.batch();
    let changed = 0;
    matches.forEach((match, i) => {
        const before = current[i].data();
        if (before?.isLocked || (before && signature(before) === signature(match))) return;
        batch.set(current[i].ref, match, { merge: true });
        changed++;
    });
    if (changed > 0) await batch.commit();
    return matches.length;
};

const syncDay = async (day: string) => saveFixtures((await fetchFromApiDirect(`/fixtures?date=${day}`) || []) as ApiFixture[]);

const digest = (value: unknown) => createHash("sha1").update(JSON.stringify(value)).digest("hex");

/** Enregistre buts, cartons, remplacements et compositions d'un match, seulement s'ils ont changé. */
const saveDetails = async (fixture: FixtureDetails) => {
    const apiId = fixture.fixture.id;
    const matchRef = getMatchRef(`api_${apiId}`);
    let current = (await matchRef.get()).data();
    if (!current) {
        await saveFixtures([fixture]);
        current = (await matchRef.get()).data();
    }
    // Championnat non suivi, ou match corrigé à la main par un admin
    if (!current || current.isLocked) return;

    const homeId = fixture.teams.home.id;
    const complete = (fixture.lineups || []).filter((l) => l.startXI?.length === 11);
    const home = complete.find((l) => l.team.id === homeId);
    const away = complete.find((l) => l.team.id !== homeId);
    const key = digest([fixture.events || [], home ?? null, away ?? null]);
    if (current.details_key === key) return;

    const events = (fixture.events || []).map((event, index) => mapEvent(event, apiId, homeId, index));
    const eventsRef = db.collection(`artifacts/${APP_ID}/public/data/match_events`);
    const saved = await eventsRef.where("match_id", "==", `api_${apiId}`).get();
    const before = new Map(saved.docs.map((d) => [d.id, d.data()]));
    const batch = db.batch();
    // Un événement corrigé par le fournisseur change de numéro : l'ancien est retiré
    const ids = new Set(events.map((event) => event.id));
    saved.docs.filter((d) => !ids.has(d.id)).forEach((d) => batch.delete(d.ref));
    for (const event of events) {
        const old = before.get(event.id);
        const same = old && old.type === event.type && old.player_main === event.player_main &&
            old.detail === event.detail && old.team === event.team && old.player_assist === event.player_assist && old.is_cancelled === event.is_cancelled;
        if (!same) batch.set(getEventRef(event.id), event);
    }
    batch.set(matchRef, {
        details_key: key,
        ...(home && away && { lineups: { confirmed: true, home: mapLineup(home, true), away: mapLineup(away, false) } }),
    }, { merge: true });
    await batch.commit();
};

/** Score et détail de ces matchs. `ids` en donne 20 par appel, avec une offre payante seulement. Renvoie ceux reçus. */
const syncDetails = async (apiIds: number[]) => {
    const received = new Set<number>();
    for (let i = 0; i < apiIds.length; i += MATCHES_PER_CALL) {
        const group = apiIds.slice(i, i + MATCHES_PER_CALL);
        const query = group.length === 1 ? `id=${group[0]}` : `ids=${group.join("-")}`;
        const fixtures = (await fetchFromApiDirect(`/fixtures?${query}`) || []) as FixtureDetails[];
        // Les buts avant le score : à « terminé », la fiche du match est déjà complète
        for (const fixture of fixtures) {
            try {
                await saveDetails(fixture);
                received.add(fixture.fixture.id);
            } catch (error) {
                // Un détail illisible ne doit pas bloquer les scores, ni les autres matchs
                logger.error("Match details error", { apiId: fixture.fixture.id, error: String(error) });
            }
        }
        await saveFixtures(fixtures);
    }
    return received;
};

const syncOdds = async (apiId: number) => {
    const [response] = (await fetchFromApiDirect(`/odds?fixture=${apiId}&bookmaker=${BET365}`) || []) as ApiOddsResponse[];
    const values = response?.bookmakers?.[0]?.bets?.find((bet) => bet.id === MATCH_WINNER)?.values || [];
    const odd = (name: string) => parseFloat(values.find((v) => v.value === name)?.odd || "");
    const odds = { h: odd("Home"), n: odd("Draw"), a: odd("Away") };
    if (Object.values(odds).every((value) => value > 1)) await getMatchRef(`api_${apiId}`).update({ odds });
};

const matchesBetween = async (from: number, to: number) => {
    const snap = await matchesRef()
        .where("kickoff_at", ">=", Timestamp.fromMillis(from))
        .where("kickoff_at", "<=", Timestamp.fromMillis(to))
        .get();
    return snap.docs.map((d) => ({ ref: d.ref, data: d.data(), kickoff: d.data().kickoff_at.toMillis() as number }))
        .filter((m) => m.data.api_id && !m.data.is_mock && !m.data.isLocked);
};

/** Calendrier, puis cotes des matchs à venir (la Botola d'abord), puis classements si l'offre les donne. */
export const runDailySync = async (now = Date.now()) => {
    let count = 0;
    const loadDays = async (offsets: number[]) => {
        for (const offset of offsets) {
            const day = utcDay(now + offset * DAY);
            try {
                count += await syncDay(day);
            } catch (error) {
                logger.error("Fixture sync error", { day, error: String(error) });
            }
        }
    };
    // Hier aussi : les matchs du soir finissent après minuit UTC
    await loadDays([0, 1, -1]);
    const { isPaid } = await readQuota(now);
    if (isPaid) await loadDays(Array.from({ length: PAID_DAYS_AHEAD - 1 }, (_, i) => i + 2));

    const upcoming = (await matchesBetween(now, now + 2 * DAY))
        .filter((m) => m.data.status === "SCHEDULED" && !m.data.odds)
        .sort((a, b) => b.data.league_id - a.data.league_id || a.kickoff - b.kickoff)
        .slice(0, MAX_ODDS_PER_RUN);
    for (const match of upcoming) {
        if ((await readQuota(now)).left <= (isPaid ? SAFETY_CALLS : LIVE_RESERVE)) break;
        try {
            await syncOdds(match.data.api_id);
        } catch (error) {
            logger.warn("Odds sync error", { apiId: match.data.api_id, error: String(error) });
        }
    }

    if (isPaid) await refreshStandings(Object.keys(SUPPORTED_LEAGUES).map(Number));
    logger.info("Daily sync done", { count, isPaid });
    return count;
};

/** Sans match en cours, la liste des matchs est relue toutes les 5 minutes, ou au prochain coup d'envoi. */
const IDLE_CHECK = 5 * MINUTE;

/** Relève les scores des matchs en cours : chaque minute avec une offre payante, sinon à un rythme qui tient la journée. */
export const runLiveSync = async (now = Date.now(), force = false): Promise<"idle" | "waiting" | "quota" | "synced"> => {
    const stateRef = adminDoc("match_sync");
    // Le planificateur passe chaque minute : ce seul document évite de relire tous les matchs pour rien
    if (!force && Number((await stateRef.get()).data()?.next_check_at) > now) return "waiting";
    const waitUntil = (time: number) => stateRef.set({ next_check_at: time }, { merge: true });

    const endOfDay = Date.parse(`${utcDay(now)}T23:59:59Z`);
    const matches = await matchesBetween(now - LIVE_WINDOW, Math.max(endOfDay, now + IDLE_CHECK));
    const pending = matches.filter((m) => !FINAL.includes(m.data.status));
    const live = pending.filter((m) => m.kickoff <= now);
    const needsDetails = (m: typeof matches[number]) =>
        m.data.status === "FINISHED" && !m.data.details_synced && (m.data.details_attempts || 0) < MAX_DETAIL_ATTEMPTS;
    if (live.length === 0 && !matches.some(needsDetails)) {
        await waitUntil(Math.min(now + IDLE_CHECK, ...pending.map((m) => m.kickoff)));
        return "idle";
    }

    const { left, isPaid } = await readQuota(now);
    const plan = planLiveSync({ now, callsLeft: left, kickoffs: pending.map((m) => m.kickoff), liveCount: live.length, isPaid });
    if (!plan) {
        logger.warn("Live sync paused: API quota reached", { left });
        await waitUntil(now + FREE_POLL_MINUTES * MINUTE);
        return "quota";
    }

    // Réserve le passage avant d'appeler l'API : deux exécutions simultanées ne comptent qu'une fois
    const claimed = await db.runTransaction(async (t) => {
        const last = Number((await t.get(stateRef)).data()?.last_poll_at) || 0;
        // 30 s de marge : le planificateur n'est pas à la seconde près
        const wait = plan.intervalMinutes * MINUTE - MINUTE / 2;
        if (!force && now - last < wait) return false;
        t.set(stateRef, { last_poll_at: now, interval_minutes: plan.intervalMinutes, next_check_at: now + wait });
        return true;
    });
    if (!claimed) return "waiting";

    if (isPaid) {
        const finished = matches.filter(needsDetails);
        const received = await syncDetails([...live, ...finished].map((m) => m.data.api_id));
        // Une panne de l'API lève une erreur plus haut et n'use donc pas d'essai : on redemande à la minute suivante
        await Promise.all(finished.map((m) => m.ref.update(received.has(m.data.api_id) ?
            { details_synced: true } : { details_attempts: FieldValue.increment(1) })));
        return "synced";
    }

    for (const day of new Set(live.map((m) => utcDay(m.kickoff)))) await syncDay(day);

    const after = (await matchesBetween(now - LIVE_WINDOW, now));
    const inPlay = (m: typeof after[number]) => !FINAL.includes(m.data.status) && m.data.status !== "SCHEDULED";
    for (const match of after.filter((m) => needsDetails(m) || (plan.withLiveDetails && inPlay(m)))) {
        const finished = match.data.status === "FINISHED";
        try {
            if (finished) await match.ref.update({ details_attempts: FieldValue.increment(1) });
            const received = await syncDetails([match.data.api_id]);
            if (finished && received.size > 0) await match.ref.update({ details_synced: true });
        } catch (error) {
            logger.error("Match details error", { apiId: match.data.api_id, error: String(error) });
        }
    }
    return "synced";
};

// ============================================
// FONCTIONS
// ============================================

/** À vérifier avant toute synchro : sinon chaque appel refusé compterait comme un essai raté du match. */
const areApiCallsOn = async () => {
    const isOn = (await readFlags()).api_settings.enable_api_calls;
    if (!isOn) logger.info("Sync skipped: API calls are switched off");
    return isOn;
};

export const scheduledFixtureSync = onSchedule(
    // 16 h en plus de 4 h : programmations tardives et cotes du lendemain
    { schedule: "0 4,16 * * *", timeZone: "Africa/Casablanca", timeoutSeconds: TIMEOUT_SECONDS, maxInstances: 1, secrets: [SPORTS_API_KEY] },
    async () => { if (await areApiCallsOn()) await runDailySync(); }
);

export const scheduledLiveSync = onSchedule(
    { schedule: "every 1 minutes", timeoutSeconds: 290, maxInstances: 1, secrets: [SPORTS_API_KEY] },
    async () => {
        if (!await areApiCallsOn()) return;
        const result = await runLiveSync();
        if (result === "quota" || result === "synced") logger.info("Live sync", { result });
    }
);

/** Chaque appel consomme le quota du jour : réservé aux admins. */
const requireSyncAdmin = async (request: CallableRequest) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Connexion requise.");
    const profile = await db.doc(`artifacts/${APP_ID}/users/${request.auth.uid}/data/profile`).get();
    if (profile.data()?.isAdmin !== true) throw new HttpsError("permission-denied", "Réservé aux admins.");
    if (!await areApiCallsOn()) throw new HttpsError("failed-precondition", "Appels API coupés dans les interrupteurs.");
};

const orUnavailable = async <T>(work: Promise<T>) => work.catch((error) => {
    throw new HttpsError("unavailable", String(error instanceof Error ? error.message : error));
});

/** Matchs d'un jour ({ date: "AAAA-MM-JJ" }), ou synchro complète sans date. */
export const syncFixtures = onCall({ timeoutSeconds: TIMEOUT_SECONDS, secrets: [SPORTS_API_KEY] }, async (request) => {
    await requireSyncAdmin(request);
    const date = request.data?.date;
    if (date === undefined) return { success: true, count: await runDailySync() };
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new HttpsError("invalid-argument", "Date attendue : AAAA-MM-JJ.");
    }
    return { success: true, count: await orUnavailable(syncDay(date)) };
});

export const syncLiveMatch = onCall({ secrets: [SPORTS_API_KEY] }, async (request) => {
    await requireSyncAdmin(request);
    const apiId = request.data?.apiId;
    if (!Number.isInteger(apiId)) throw new HttpsError("invalid-argument", "apiId manquant.");
    return { success: await orUnavailable(syncDetails([apiId]).then((received) => received.size > 0)) };
});

export const syncAllLive = onCall({ timeoutSeconds: 290, secrets: [SPORTS_API_KEY] }, async (request) => {
    await requireSyncAdmin(request);
    return { success: true, result: await orUnavailable(runLiveSync(Date.now(), true)) };
});

export const syncStandings = onCall({ timeoutSeconds: 120, secrets: [SPORTS_API_KEY] }, async (request) => {
    await requireSyncAdmin(request);
    const leagueId = request.data?.leagueId;
    return { success: await refreshStandings(leagueId ? [Number(leagueId)] : Object.keys(SUPPORTED_LEAGUES).map(Number)) };
});
