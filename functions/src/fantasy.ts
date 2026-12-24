import { onCall, HttpsError } from "firebase-functions/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import {
    BENCH_KEEPER_SLOT, FORMATIONS, LAST_SLOT, STARTERS, scoreLineup, starterPositions,
    type LineupPlayer, type PlayerStats,
} from "./fantasyScoring";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

const COINS_PER_POINT = 10;
const XP_PER_POINT = 5;
/** Équipes traitées en même temps au verrouillage et au calcul. */
const BATCH_SIZE = 20;

const gameweeksRef = () => db.collection(`artifacts/${APP_ID}/public/data/gameweeks`);
const userRef = (uid: string) => db.doc(`artifacts/${APP_ID}/users/${uid}`);

const invalid = (message: string) => new HttpsError("invalid-argument", message);

/** Cartes demandées, une par place : les places et la formation sont contrôlées ici. */
const parseTeam = (data: Record<string, unknown>) => {
    const { gameweekId, formation, captainId = null, players } = data;
    if (typeof gameweekId !== "string" || !gameweekId || gameweekId.includes("/")) throw invalid("Journée invalide.");
    if (typeof formation !== "string" || !Object.keys(FORMATIONS).includes(formation)) throw invalid("Formation invalide.");
    if (!Array.isArray(players) || players.length > LAST_SLOT) throw invalid("Équipe invalide.");
    const team = players.map((p) => ({ cardId: p?.cardId, slot: p?.slot }));
    if (!team.every((p) => typeof p.cardId === "string" && p.cardId && !p.cardId.includes("/") &&
        Number.isInteger(p.slot) && p.slot >= 1 && p.slot <= LAST_SLOT)) throw invalid("Équipe invalide.");
    if (new Set(team.map((p) => p.slot)).size !== team.length) throw invalid("Deux joueurs à la même place.");
    if (new Set(team.map((p) => p.cardId)).size !== team.length) throw invalid("La même carte est alignée deux fois.");
    const starters = team.filter((p) => p.slot <= STARTERS);
    if (starters.length !== STARTERS) throw invalid("Ton équipe doit avoir 11 titulaires.");
    if (captainId !== null && !starters.some((p) => p.cardId === captainId)) throw invalid("Le capitaine doit être titulaire.");
    return { gameweekId, formation, captainId: captainId as string | null, team: team as { cardId: string; slot: number }[] };
};

/** Enregistre l'équipe du joueur pour une journée encore ouverte (US-M1, RG-M02, RG-M04). */
export const saveLineup = onCall(async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Connexion requise.");
    const uid = request.auth.uid;
    const { gameweekId, formation, captainId, team } = parseTeam(request.data ?? {});
    const positions = starterPositions(formation);
    const lineupRef = userRef(uid).collection("lineups").doc(gameweekId);

    await db.runTransaction(async (t) => {
        const [gameweekSnap, ...cardSnaps] = await t.getAll(
            gameweeksRef().doc(gameweekId),
            ...team.map((p) => userRef(uid).collection("cards").doc(p.cardId))
        );
        const gameweek = gameweekSnap.data();
        if (!gameweek) throw new HttpsError("not-found", "Journée introuvable.");
        // L'heure limite compte même si la tâche de verrouillage n'est pas encore passée (US-M3)
        if (gameweek.status !== "OPEN" || gameweek.deadline_at <= Date.now()) {
            throw new HttpsError("failed-precondition", "La journée est verrouillée.");
        }

        const players = team.map(({ cardId, slot }, i): LineupPlayer => {
            const card = cardSnaps[i].data();
            if (!card || card.is_locked) throw new HttpsError("not-found", "Une carte n'est plus disponible.");
            if (Boolean(card.is_mock) !== Boolean(gameweek.is_mock)) throw invalid("Carte non valable pour cette journée.");
            const { id = card.player_reference_id, name, club, position } = card.player;
            const fits = slot <= STARTERS ? positions[slot - 1] === position : (slot === BENCH_KEEPER_SLOT) === (position === "GK");
            if (!fits) throw invalid(`${name} ne peut pas jouer à cette place.`);
            return { card_id: cardId, slot, player: { id, name, club, position } };
        });
        if (new Set(players.map((p) => p.player.id)).size !== players.length) throw invalid("Le même joueur est aligné deux fois.");

        t.set(lineupRef, {
            user_id: uid,
            gameweek_id: gameweekId,
            gameweek_number: gameweek.number,
            is_mock: Boolean(gameweek.is_mock),
            formation,
            captain_id: captainId,
            status: "SAVED",
            players: players.sort((a, b) => a.slot - b.slot),
            updated_at: Date.now(),
        });
    });
    return { success: true };
});

/** Traite les équipes d'une journée par paquets. Une équipe en échec n'arrête pas les autres. */
const forEachLineup = async (
    gameweekId: string,
    status: string,
    handle: (t: admin.firestore.Transaction, lineup: admin.firestore.DocumentSnapshot) => Promise<void>
) => {
    // Requête par groupe de collections : les documents users/{uid} n'existent pas, on ne peut pas les parcourir
    const snapshot = await db.collectionGroup("lineups").where("gameweek_id", "==", gameweekId).get();
    let failed = 0;
    for (let i = 0; i < snapshot.docs.length; i += BATCH_SIZE) {
        const results = await Promise.allSettled(snapshot.docs.slice(i, i + BATCH_SIZE).map((d) => db.runTransaction(async (t) => {
            const lineup = await t.get(d.ref);
            // Relu dans la transaction : relancer le traitement ne compte jamais deux fois
            if (lineup.data()?.status === status && Array.isArray(lineup.data()?.players)) await handle(t, lineup);
        })));
        results.forEach((r) => {
            if (r.status === "rejected") {
                failed++;
                logger.error("Lineup processing failed", { gameweekId, error: String(r.reason) });
            }
        });
    }
    if (failed) throw new Error(`${failed} lineup(s) failed for gameweek ${gameweekId}`);
};

/** Fige les équipes ; une carte vendue depuis l'enregistrement en sort (RG-M04). */
export const lockLineups = (gameweekId: string) => forEachLineup(gameweekId, "SAVED", async (t, lineup) => {
    const { players, captain_id: captainId } = lineup.data() as { players: LineupPlayer[]; captain_id: string | null };
    const cards = lineup.ref.parent.parent!.collection("cards");
    const owned = await t.getAll(...players.map((p) => cards.doc(p.card_id)));
    const kept = players.filter((_, i) => owned[i].exists);
    t.update(lineup.ref, {
        status: "LOCKED",
        players: kept,
        captain_id: kept.some((p) => p.card_id === captainId) ? captainId : null,
    });
});

/** Calcule les points d'une journée terminée et crédite les joueurs (US-M4). Peut être relancé sans risque. */
export const settleGameweek = async (gameweekId: string) => {
    const statsSnap = await gameweeksRef().doc(gameweekId).collection("stats").get();
    // Sans statistiques, tout le monde aurait 0 : les équipes attendent verrouillées
    if (statsSnap.empty) throw new Error(`No player stats for gameweek ${gameweekId}`);
    const stats = new Map(statsSnap.docs.map((d) => [d.id, d.data() as PlayerStats]));

    await lockLineups(gameweekId);
    await forEachLineup(gameweekId, "LOCKED", async (t, lineup) => {
        const { formation, captain_id: captainId, players } = lineup.data()!;
        const result = scoreLineup(formation, captainId, players, stats);
        const coins = Math.max(0, result.total) * COINS_PER_POINT;
        const xp = Math.max(0, result.total) * XP_PER_POINT;
        t.update(lineup.ref, {
            status: "FINISHED", players: result.players, score_total: result.total, coins_won: coins, xp_won: xp,
        });
        if (coins > 0) {
            t.update(lineup.ref.parent.parent!.collection("data").doc("profile"), {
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
