/** Module N : résultat d'un tournoi Blitz terminé. Barème identique à Fantazia (module M). */

import { onRequest } from "firebase-functions/https";
import { onDocumentUpdated } from "firebase-functions/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { pointsFor, type PlayerStats, type Position } from "./fantasyScoring";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";
const TIMEOUT_SECONDS = 300;
const BATCH_SIZE = 20;
/** Part des participants payés, et partage du pot : 50 % au premier, 25 % au deuxième, 25 % entre les suivants. */
const PAID_SHARE = 0.1;

interface BlitzPlayer { player_reference_id: string; player: { position: Position } }

const tournamentRef = (id: string) => db.doc(`artifacts/${APP_ID}/public/data/blitz_tournaments/${id}`);

const prizeFor = (index: number, paidCount: number, pool: number): number => {
    if (index >= paidCount) return 0;
    if (index === 0) return Math.floor(pool * 0.5);
    if (index === 1) return Math.floor(pool * 0.25);
    return Math.floor(Math.floor(pool * 0.25) / (paidCount - 2));
};

const scoreOf = (lineup: BlitzPlayer[], stats: Map<string, PlayerStats>) => lineup.reduce((total, { player_reference_id: id, player }) => {
    const playerStats = stats.get(id);
    if (!playerStats || playerStats.minutes <= 0) return total;
    return total + Object.values(pointsFor(player.position, playerStats)).reduce((sum, value) => sum + value, 0);
}, 0);

/**
 * Classe les équipes, paie les gagnants et publie le classement. Peut être relancé sans
 * payer deux fois. Sans statistiques, rien n'est calculé : les équipes attendent.
 */
export const settleBlitz = async (tournamentId: string) => {
    const ref = tournamentRef(tournamentId);
    const [tournament, statsSnap, entriesSnap] = await Promise.all([
        ref.get(),
        ref.collection("stats").get(),
        // Les documents users/{uid} n'existent pas : on passe par le groupe de collections
        db.collectionGroup("blitz_entries").where("tournament_id", "==", tournamentId).get(),
    ]);
    if (tournament.data()?.settled_at) return;
    if (statsSnap.empty) throw new Error(`No player stats for blitz ${tournamentId}`);
    const stats = new Map(statsSnap.docs.map((d) => [d.id, d.data() as PlayerStats]));

    // RG-N05 : à égalité, la première équipe validée passe devant
    const ranked = entriesSnap.docs
        .filter((d) => d.data().selected_lineup?.length > 0)
        .map((d) => ({ ref: d.ref, userId: d.data().user_id as string, createdAt: Number(d.data().created_at) || 0, score: scoreOf(d.data().selected_lineup, stats) }))
        .sort((a, b) => b.score - a.score || a.createdAt - b.createdAt);
    const paidCount = Math.max(1, Math.floor(ranked.length * PAID_SHARE));
    const pool = Number(tournament.data()?.prize_pool) || 0;

    for (let i = 0; i < ranked.length; i += BATCH_SIZE) {
        await Promise.all(ranked.slice(i, i + BATCH_SIZE).map((entry, offset) => db.runTransaction(async (t) => {
            const profileRef = db.doc(`artifacts/${APP_ID}/users/${entry.userId}/data/profile`);
            const [current, profile] = await t.getAll(entry.ref, profileRef);
            if (current.data()?.settled) return;
            const rank = i + offset + 1;
            const winAmount = prizeFor(rank - 1, paidCount, pool);
            t.update(entry.ref, { total_score: entry.score, rank, win_amount: winAmount, settled: true });
            t.set(ref.collection("leaderboard").doc(entry.userId), {
                user_id: entry.userId,
                pseudo: profile.data()?.pseudo || "",
                avatar: profile.data()?.avatar || null,
                total_score: entry.score,
                rank,
                win_amount: winAmount,
                created_at: entry.createdAt,
            });
            if (winAmount > 0 && profile.exists) t.update(profileRef, { coins: FieldValue.increment(winAmount) });
        })));
    }
    await ref.update({ settled_at: Date.now() });
    logger.info("Blitz settled", { tournamentId, entries: ranked.length });
};

/** POST /resolveBlitz { tournamentId } : relance le calcul d'un tournoi déjà terminé. */
export const resolveBlitz = onRequest({ timeoutSeconds: TIMEOUT_SECONDS }, async (req, res) => {
    if (req.method !== "POST") {
        res.status(405).send("Method Not Allowed");
        return;
    }
    const tournamentId = req.body?.tournamentId;
    if (typeof tournamentId !== "string" || !tournamentId || tournamentId.includes("/")) {
        res.status(400).json({ error: "tournamentId required" });
        return;
    }
    try {
        if ((await tournamentRef(tournamentId).get()).data()?.status !== "COMPLETED") {
            res.status(400).json({ error: "Tournament is not completed" });
            return;
        }
        await settleBlitz(tournamentId);
        res.json({ success: true });
    } catch (error) {
        logger.error("Error resolving blitz", { tournamentId, error: String(error) });
        res.status(500).json({ error: "Internal server error" });
    }
});

export const onBlitzCompleted = onDocumentUpdated(
    { document: `artifacts/${APP_ID}/public/data/blitz_tournaments/{tournamentId}`, timeoutSeconds: TIMEOUT_SECONDS },
    async (event) => {
        const status = event.data?.after.data()?.status;
        if (status !== "COMPLETED" || event.data?.before.data()?.status === status) return;
        await settleBlitz(event.params.tournamentId);
    }
);
