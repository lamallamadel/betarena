import { onCall, HttpsError } from "firebase-functions/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { requireOpen } from "./flags";
import { FieldValue } from "firebase-admin/firestore";
import {
    BENCH_KEEPER_SLOT, BUDGET, COINS_PER_POINT, FORMATIONS, LAST_SLOT, MAX_PER_CLUB, SQUAD, STARTERS, XP_PER_POINT, pointsFor, scoreLineup, starterPositions, sumPoints,
    type LineupPlayer, type PlayerStats, type Position,
} from "./fantasyScoring";
import { isAdmin } from "./adminManagement";
import { rankingRef, seasonOf, withGameweek, type RankingEntry } from "./fantasyRanking";
import { countTransfers, MAX_FREE_TRANSFERS } from "./fantasyTransfers";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

/** Équipes traitées en même temps au verrouillage et au calcul. */
const BATCH_SIZE = 20;
/** Une journée se joue sur 4 jours, comme gameweekWindow côté client. */
const GAMEWEEK_MS = 4 * 24 * 60 * 60 * 1000;

const publicData = () => db.doc(`artifacts/${APP_ID}/public/data`);
const gameweeksRef = () => publicData().collection("gameweeks");
/** Joueurs du marché et leurs prix, en un seul document : { players: { id: {...} } }. */
const catalogueRef = (isMock: boolean) => publicData().collection("fantasy").doc(isMock ? "players_mock" : "players");
const userRef = (uid: string) => db.doc(`artifacts/${APP_ID}/users/${uid}`);

const invalid = (message: string) => new HttpsError("invalid-argument", message);

interface CataloguePlayer { name: string; club: string; position: Position; price?: number; retired?: boolean }
/** `price` : prix payé. Une correction de prix ne change donc pas le budget de ceux qui ont déjà le joueur. */
interface TeamPlayer extends LineupPlayer { price: number }
/** Point de départ des transferts : l'équipe du dernier verrouillage. Absent avant la première journée de l'utilisateur. */
interface Transfers { gameweek_id: string; free: number; base: TeamPlayer[] }
interface Team {
    is_mock: boolean;
    formation: string;
    captain_id: string;
    players: TeamPlayer[];
    budget_left: number;
    updated_at: number;
    transfers?: Transfers;
    joker?: { week: string; price: number };
    jokerUsed?: boolean;
}
interface Gameweek { number: number; status: string; deadline_at: number; locked_at?: admin.firestore.Timestamp | number; is_mock?: boolean; refill?: boolean }

/** Joueurs demandés, un par place : les places et la formation sont contrôlées ici. */
const parseTeam = (data: Record<string, unknown>) => {
    const { formation, captainId, players, isMock = false } = data;
    if (typeof isMock !== "boolean") throw invalid("Équipe invalide.");
    if (typeof formation !== "string" || !Object.keys(FORMATIONS).includes(formation)) throw invalid("Formation invalide.");
    if (!Array.isArray(players) || players.length !== LAST_SLOT) throw invalid("Ton équipe doit avoir 15 joueurs.");
    const team = players.map((p) => ({ id: p?.id, slot: p?.slot })) as { id: string; slot: number }[];
    if (!team.every((p) => typeof p.id === "string" && p.id && Number.isInteger(p.slot) && p.slot >= 1 && p.slot <= LAST_SLOT)) {
        throw invalid("Équipe invalide.");
    }
    if (new Set(team.map((p) => p.slot)).size !== team.length) throw invalid("Deux joueurs à la même place.");
    if (new Set(team.map((p) => p.id)).size !== team.length) throw invalid("Le même joueur est choisi deux fois.");
    if (!team.some((p) => p.slot <= STARTERS && p.id === captainId)) throw invalid("Le capitaine doit être titulaire.");
    return { formation, captainId: captainId as string, team, isMock };
};

/** Vérifie les places, les postes, les clubs et le budget (100 au plus). */
const checkTeam = (formation: string, players: TeamPlayer[]) => {
    const positions = starterPositions(formation);
    const count = (test: (p: LineupPlayer["player"]) => boolean) => players.filter((p) => test(p.player)).length;
    for (const { slot, player } of players) {
        const fits = slot <= STARTERS ? positions[slot - 1] === player.position : (slot === BENCH_KEEPER_SLOT) === (player.position === "GK");
        if (!fits) throw invalid(`${player.name} ne peut pas jouer à cette place.`);
        if (count((p) => p.club === player.club) > MAX_PER_CLUB) throw invalid(`Pas plus de ${MAX_PER_CLUB} joueurs du même club.`);
    }
    for (const [position, quota] of Object.entries(SQUAD)) {
        if (count((p) => p.position === position) !== quota) throw invalid("Il faut 2 gardiens, 5 défenseurs, 5 milieux et 3 attaquants.");
    }
};

/** Moment où les équipes d'une journée se figent : l'heure limite, ou avant si l'admin l'a verrouillée plus tôt. */
const lockTime = ({ deadline_at: deadline, locked_at: lockedAt }: Gameweek) =>
    Math.min(deadline, (typeof lockedAt === "object" ? lockedAt.toMillis() : lockedAt) ?? Infinity);

type Catalogue = Map<string, CataloguePlayer>;
const readCatalogue = (snapshot: admin.firestore.DocumentSnapshot): Catalogue => new Map(Object.entries(snapshot.data()?.players ?? {}));

/**
 * Fige l'équipe pour une journée : sa copie, que la suite des changements ne touche plus, avec le coût des
 * transferts, puis le point de départ des transferts de la journée suivante. Une trêve ne touche pas à la réserve.
 */
const freeze = (uid: string, gameweekId: string, gameweek: Gameweek, team: Team, catalogue: Catalogue) => {
    const ids = (players: TeamPlayer[]) => players.map((p) => p.player.id);
    const reserve = team.transfers?.free ?? 0;
    const { made, cost, left } = team.transfers ?
        countTransfers(ids(team.transfers.base), ids(team.players), gameweek.refill ? MAX_FREE_TRANSFERS : reserve,
            (id) => catalogue.get(id)?.retired ?? !catalogue.has(id)) :
        { made: 0, cost: 0, left: 0 };
    const free = Math.min(MAX_FREE_TRANSFERS, (gameweek.refill ? reserve : left) + 1);
    const transfers: Transfers = { gameweek_id: gameweekId, free, base: team.players };
    return { lineup: { ...frozenLineup(uid, gameweekId, gameweek, team), transfer_count: made, transfer_cost: cost }, transfers };
};

const frozenLineup = (uid: string, gameweekId: string, gameweek: Gameweek, team: Team) => ({
    user_id: uid,
    gameweek_id: gameweekId,
    gameweek_number: gameweek.number,
    is_mock: team.is_mock,
    formation: team.formation,
    captain_id: team.captain_id,
    status: "LOCKED",
    players: team.players,
});

const jokerConfig = () => publicData().collection("fantasy").doc("joker");
const account = (uid: string) => userRef(uid).collection("data").doc("profile");

/** Le prix accepté est figé. Seule la transaction qui crée la composition débite le solde. */
export const setJoker = onCall(async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Connexion requise.");
    const uid = request.auth.uid;
    await requireOpen(uid, "ultimate_fantazia");
    const { week, active, price } = request.data ?? {};
    if (typeof week !== "string" || !week || week.includes("/") || typeof active !== "boolean") throw invalid("Journée invalide.");
    const adminUser = await isAdmin(uid);
    await db.runTransaction(async (t) => {
        const [snapshot, config, profile] = await t.getAll(gameweeksRef().doc(week), jokerConfig(), account(uid));
        const gw = snapshot.data() as Gameweek | undefined;
        if (!gw || gw.status !== "OPEN" || lockTime(gw) <= Date.now() || (gw.is_mock && !adminUser)) {
            throw new HttpsError("failed-precondition", "Journée fermée.");
        }
        const ref = userRef(uid).collection("fantasy_teams").doc(gw.is_mock ? "mock" : "season");
        const team = (await t.get(ref)).data() as Team | undefined;
        if (!team) throw invalid("Équipe indisponible.");
        const isHere = team.joker?.week === week;
        if (team.joker && !isHere) {
            // Journée supprimée ou terminée : ce Joker ne servira plus. En cours, l'équipe n'est peut-être pas encore figée
            const held = (await t.get(gameweeksRef().doc(team.joker.week))).data() as Gameweek | undefined;
            if (held && held.status !== "FINISHED") throw new HttpsError("failed-precondition", "Joker déjà posé sur une autre journée.");
        }
        if (!active) {
            t.update(ref, { joker: FieldValue.delete() });
            return;
        }
        if (isHere) return;
        const fee = team.jokerUsed ? config.get("price") ?? 1000 : 0;
        if (config.get("enabled") !== true || !Number.isSafeInteger(fee) || fee < 0 || price !== fee ||
            !profile.exists || !(profile.get("coins") >= fee)) throw new HttpsError("failed-precondition", "Joker indisponible.");
        t.update(ref, { joker: { week, price: fee } });
    });
    return { success: true };
});

/** Même traitement au verrouillage planifié et lors d'une sauvegarde arrivée juste après la limite. */
const freezeWithJoker = async (t: admin.firestore.Transaction, uid: string, week: string, gw: Gameweek, team: Team, catalogue: Catalogue) => {
    const frozen = freeze(uid, week, gw, team, catalogue);
    if (team.joker?.week !== week) return { ...frozen, consumed: false, applied: false };
    const price = team.joker.price;
    const profile = await t.get(account(uid));
    const applied = profile.exists && profile.get("coins") >= price;
    if (applied && price > 0) t.update(profile.ref, { coins: FieldValue.increment(-price) });
    if (applied) {
        frozen.lineup.transfer_cost = 0;
        frozen.transfers.free = Math.min(MAX_FREE_TRANSFERS, (team.transfers?.free ?? 0) + 1);
    }
    return { ...frozen, consumed: true, applied, lineup: { ...frozen.lineup, joker_applied: applied, joker_price: applied ? price : 0 } };
};

/** Enregistre l'équipe de l'utilisateur, gardée d'une journée à l'autre (US-M1). */
export const saveFantasyTeam = onCall(async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Connexion requise.");
    const uid = request.auth.uid;
    await requireOpen(uid, "ultimate_fantazia");
    const { formation, captainId, team, isMock } = parseTeam(request.data ?? {});
    // Une journée de test paie de vraies pièces
    if (isMock && !await isAdmin(uid)) throw new HttpsError("permission-denied", "Réservé aux admins.");
    const teamRef = userRef(uid).collection("fantasy_teams").doc(isMock ? "mock" : "season");

    await db.runTransaction(async (t) => {
        const now = Date.now();
        const [teamSnap, catalogueSnap] = await t.getAll(teamRef, catalogueRef(isMock));
        const previous = teamSnap.data() as Team | undefined;
        const catalogue = readCatalogue(catalogueSnap);

        // Une journée se verrouille peut-être en ce moment : l'équipe d'avant y est d'abord figée
        const active = previous ? (await t.get(gameweeksRef().where("status", "in", ["OPEN", "LIVE"]))).docs : [];
        const started = active.filter((d) => {
            const gameweek = d.data() as Gameweek;
            return Boolean(gameweek.is_mock) === isMock && (gameweek.status === "LIVE" || gameweek.deadline_at <= now) &&
                previous!.updated_at <= lockTime(gameweek);
        }).sort((a, b) => a.data().deadline_at - b.data().deadline_at);
        const lineups = started.length ? await t.getAll(...started.map((d) => userRef(uid).collection("lineups").doc(d.id))) : [];

        let transfers = previous?.transfers;
        let joker = previous?.joker;
        let jokerUsed = previous?.jokerUsed;
        const frozen = [];
        for (const [i, snapshot] of lineups.entries()) {
            if (snapshot.exists) continue;
            const result = await freezeWithJoker(t, uid, snapshot.id, started[i].data() as Gameweek, { ...previous!, transfers, joker }, catalogue);
            if (result.consumed) joker = undefined;
            if (result.applied) jokerUsed = true;
            transfers = result.transfers;
            frozen.push({ ref: snapshot.ref, lineup: result.lineup });
        }

        const players = team.map(({ id, slot }): TeamPlayer => {
            // Un joueur vendu puis repris avant le verrouillage garde son ancien prix
            const owned = [...(previous?.players ?? []), ...(transfers?.base ?? [])].find((p) => p.player.id === id);
            const listed = catalogue.get(id);
            const price = owned?.price ?? (listed?.retired ? undefined : listed?.price);
            const source = listed ?? owned?.player;
            if (price === undefined || !source) throw new HttpsError("not-found", "Un joueur n'est plus disponible.");
            return { slot, price, player: { id, name: source.name, club: source.club, position: source.position } };
        });
        checkTeam(formation, players);
        const budgetLeft = BUDGET - players.reduce((sum, p) => sum + p.price, 0);
        if (budgetLeft < 0) throw new HttpsError("failed-precondition", "L'équipe dépasse le budget.");

        frozen.forEach(({ ref, lineup }) => t.set(ref, lineup));
        const saved: Team = {
            is_mock: isMock, formation, captain_id: captainId,
            players: players.sort((x, y) => x.slot - y.slot), budget_left: budgetLeft, updated_at: now,
            ...(transfers && { transfers }),
            ...(joker && { joker }), ...(jokerUsed && { jokerUsed }),
        };
        t.set(teamRef, saved);
    });
    return { success: true };
});

/** Traite des documents par paquets, chacun dans sa transaction. Un échec n'arrête pas les autres. */
const forEachDoc = async (
    query: admin.firestore.Query,
    gameweekId: string,
    handle: (t: admin.firestore.Transaction, ref: admin.firestore.DocumentReference) => Promise<void>
) => {
    const snapshot = await query.get();
    let failed = 0;
    for (let i = 0; i < snapshot.docs.length; i += BATCH_SIZE) {
        const results = await Promise.allSettled(snapshot.docs.slice(i, i + BATCH_SIZE).map((d) => db.runTransaction((t) => handle(t, d.ref))));
        results.forEach((r) => {
            if (r.status === "rejected") {
                failed++;
                logger.error("Lineup processing failed", { gameweekId, error: String(r.reason) });
            }
        });
    }
    if (failed) throw new Error(`${failed} lineup(s) failed for gameweek ${gameweekId}`);
};

/** Copie chaque équipe dans la journée, sauf celles enregistrées après le verrouillage. Peut être relancé sans risque. */
export const lockLineups = async (gameweekId: string) => {
    const gameweek = (await gameweeksRef().doc(gameweekId).get()).data() as Gameweek | undefined;
    if (!gameweek) throw new Error(`Gameweek ${gameweekId} not found`);
    const catalogue = readCatalogue(await catalogueRef(Boolean(gameweek.is_mock)).get());
    const teams = db.collectionGroup("fantasy_teams").where("is_mock", "==", Boolean(gameweek.is_mock));
    await forEachDoc(teams, gameweekId, async (t, ref) => {
        const user = ref.parent.parent!;
        const [teamSnap, lineup] = await t.getAll(ref, user.collection("lineups").doc(gameweekId));
        const team = teamSnap.data() as Team | undefined;
        if (!team || lineup.exists || team.updated_at > lockTime(gameweek)) return;
        const frozen = await freezeWithJoker(t, user.id, gameweekId, gameweek, team, catalogue);
        t.set(lineup.ref, frozen.lineup);
        t.update(ref, { transfers: frozen.transfers,
            ...(frozen.consumed && { joker: FieldValue.delete() }), ...(frozen.applied && { jokerUsed: true }) });
    });
};

/** Adversaire de chaque club pendant la journée, pour la fiche des joueurs. */
const opponentsOf = async (gameweek: Gameweek) => {
    const matches = await publicData().collection("matches")
        .where("kickoff_at", ">=", new Date(gameweek.deadline_at)).where("kickoff_at", "<", new Date(gameweek.deadline_at + GAMEWEEK_MS)).get();
    const opponents = new Map<string, string>();
    matches.docs.map((d) => d.data()).filter((m) => m.status === "FINISHED").forEach(({ home, away }) => {
        if (!opponents.has(home)) opponents.set(home, away);
        if (!opponents.has(away)) opponents.set(away, home);
    });
    return opponents;
};

/** Points de chaque joueur sur la journée, lus par sa fiche. Les statistiques elles-mêmes restent réservées à l'admin. */
const savePlayerScores = async (gameweekId: string, gameweek: Gameweek, stats: Map<string, PlayerStats>) => {
    const isMock = Boolean(gameweek.is_mock);
    const [catalogue, opponents] = await Promise.all([catalogueRef(isMock).get(), opponentsOf(gameweek)]);
    const players = (catalogue.data()?.players ?? {}) as Record<string, CataloguePlayer>;
    const writer = db.bulkWriter();
    const writes = [...stats].map(([id, s]) => {
        const player = players[id];
        if (!player?.position) return null;
        const points = s.minutes > 0 ? sumPoints(pointsFor(player.position, s)) : 0;
        const { minutes, goals, assists } = s;
        return writer.set(publicData().collection("fantasy_scores").doc(id), {
            is_mock: isMock,
            gameweeks: { [gameweekId]: { number: gameweek.number, points, minutes, goals, assists, opponent: opponents.get(player.club) ?? null } },
        }, { merge: true });
    });
    await Promise.all([...writes, writer.close()]);
};

/** Calcule les points d'une journée terminée et crédite les joueurs (US-M4). Peut être relancé sans risque. */
export const settleGameweek = async (gameweekId: string) => {
    const gameweekRef = gameweeksRef().doc(gameweekId);
    const [gameweekSnap, statsSnap] = await Promise.all([gameweekRef.get(), gameweekRef.collection("stats").get()]);
    // Sans statistiques, tout le monde aurait 0 : les équipes attendent verrouillées
    if (statsSnap.empty) throw new Error(`No player stats for gameweek ${gameweekId}`);
    const stats = new Map(statsSnap.docs.map((d) => [d.id, d.data() as PlayerStats]));

    await lockLineups(gameweekId);
    const gameweek = gameweekSnap.data() as Gameweek;
    const season = seasonOf(gameweek);
    await savePlayerScores(gameweekId, gameweek, stats);
    // Requête par groupe de collections : les documents users/{uid} n'existent pas, on ne peut pas les parcourir
    await forEachDoc(db.collectionGroup("lineups").where("gameweek_id", "==", gameweekId), gameweekId, async (t, ref) => {
        const user = ref.parent.parent!;
        const [lineupSnap, profileSnap, rankingSnap] = await t.getAll(ref, user.collection("data").doc("profile"), rankingRef(user.id, season));
        const lineup = lineupSnap.data();
        // Relu dans la transaction : relancer le traitement ne compte jamais deux fois
        if (lineup?.status !== "LOCKED") return;
        const result = scoreLineup(lineup.formation, lineup.captain_id, lineup.players, stats);
        const total = result.total - (lineup.transfer_cost ?? 0);
        const coins = Math.max(0, total) * COINS_PER_POINT;
        const xp = Math.max(0, total) * XP_PER_POINT;
        t.update(ref, { status: "FINISHED", players: result.players, score_total: total, coins_won: coins, xp_won: xp });
        const profile = profileSnap.data();
        // Compte supprimé entre-temps : ni gain ni place au classement
        if (!profile) return;
        t.set(rankingSnap.ref, withGameweek(
            rankingSnap.data() as RankingEntry | undefined,
            { season, userId: user.id, pseudo: profile.pseudo || "", avatar: profile.avatar || null },
            gameweekId,
            { number: gameweek.number, points: total, locked_at: lockTime(gameweek) }
        ));
        if (coins > 0) {
            t.update(profileSnap.ref, {
                coins: FieldValue.increment(coins),
                xp: FieldValue.increment(xp),
            });
        }
    });
};

/** Passe en cours les journées dont l'heure limite est dépassée ; onGameweekLive fige alors les équipes. */
export const lockDueGameweeks = async () => {
    const open = await gameweeksRef().where("status", "==", "OPEN").get();
    const due = open.docs.filter((d) => d.data().deadline_at <= Date.now());
    await Promise.all(due.map((d) => d.ref.update({ status: "LIVE" })));
    return due.length;
};

export const scheduledGameweekLock = onSchedule("every 15 minutes", async () => {
    const count = await lockDueGameweeks();
    if (count) logger.info("Gameweeks locked", { count });
});
