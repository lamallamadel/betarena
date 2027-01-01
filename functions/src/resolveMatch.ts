/**
 * Moteur de Résolution des Gains - Cloud Function
 * SFD Page 2: https://github.com/lamallamadel/betarena/wiki/SFD-:-Moteur-de-R%C3%A9solution-des-Gains-&-Leaderboards
 */

import { onRequest } from "firebase-functions/https";
import { onDocumentUpdated } from "firebase-functions/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { addLeaguePoints, readScoringLeagues } from "./leagues";
import { oldStakeOf } from "./oldStake";
import { PREDICTION_REWARD } from "./rewards";

// Initialize admin if not already initialized
if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1"; // Match frontend APP_ID

// Types
type PredictionType = "1N2" | "EXACT_SCORE" | "PENALTY_MISS";
type PredictionStatus = "PENDING" | "WON" | "LOST" | "VOID";
type PenaltyResult = "Goal" | "Saved" | "Missed" | "Woodwork";

interface Prediction {
    id: string;
    userId: string;
    matchId: string;
    type: PredictionType;
    selection: string;
    /** Mise d'avant la gratuité, toujours rendue. 0 pour les pronostics actuels. */
    amount?: number;
    status: PredictionStatus;
}

interface MatchResult {
    matchId: string;
    /** Coup d'envoi (ms), pour les points de ligue. */
    kickoff: number | null;
    status: "FINISHED";
    score: { h: number; a: number };
    hadPenaltyShootout: boolean;
    penaltyScore: { h: number; a: number } | null;
    penaltyEvents?: Array<{
        player: string;
        result: PenaltyResult;
        team: "home" | "away";
    }>;
}

// ============================================
// CORE RESOLUTION LOGIC
// ============================================

/**
 * RG-B01: Détermine le vainqueur final du match
 */
const determineWinner = (
    score: { h: number; a: number },
    hadPenaltyShootout: boolean = false,
    penaltyScore: { h: number; a: number } | null = null
): "1" | "N" | "2" => {
    if (hadPenaltyShootout && penaltyScore) {
        return penaltyScore.h > penaltyScore.a ? "1" : "2";
    }
    if (score.h > score.a) return "1";
    if (score.a > score.h) return "2";
    return "N";
};

/**
 * RG-B01: Résout un pari Penalty Miss
 * Saved/Missed/Woodwork = GAGNANT (car pas de but)
 */
const resolvePenaltyBet = (
    prediction: Prediction,
    penaltyEvents: MatchResult["penaltyEvents"]
): { status: PredictionStatus; gain: number; reason?: string } => {
    if (!penaltyEvents || penaltyEvents.length === 0) {
        // Pas d'événements penalty - pronostic annulé
        return {
            status: "VOID",
            gain: 0,
            reason: "Aucun penalty tiré durant le match",
        };
    }

    // selection format: "PlayerName" (le joueur qui doit rater)
    const playerName = prediction.selection;
    const playerPenalty = penaltyEvents.find(
        (e) => e.player.toLowerCase() === playerName.toLowerCase()
    );

    if (!playerPenalty) {
        // Le joueur n'a pas tiré - pronostic annulé
        return {
            status: "VOID",
            gain: 0,
            reason: `${playerName} n'a pas tiré de penalty`,
        };
    }

    // Si le résultat n'est PAS un but -> GAGNANT
    if (
        playerPenalty.result === "Saved" ||
        playerPenalty.result === "Missed" ||
        playerPenalty.result === "Woodwork"
    ) {
        return {
            status: "WON",
            gain: PREDICTION_REWARD[prediction.type],
        };
    }

    // Le joueur a marqué -> PERDANT
    return { status: "LOST", gain: 0 };
};

/**
 * Résout un pari individuel
 */
const resolveBet = (
    prediction: Prediction,
    match: MatchResult
): { status: PredictionStatus; gain: number; reason?: string } => {
    const winner = determineWinner(
        match.score,
        match.hadPenaltyShootout,
        match.penaltyScore
    );
    const finalScore = `${match.score.h}-${match.score.a}`;

    // Type 1N2
    if (prediction.type === "1N2") {
        if (match.hadPenaltyShootout && prediction.selection === "N") {
            return {
                status: "VOID",
                gain: 0,
                reason: "Match avec prolongations/TAB",
            };
        }
        if (prediction.selection === winner) {
            return { status: "WON", gain: PREDICTION_REWARD[prediction.type] };
        }
        return { status: "LOST", gain: 0 };
    }

    // Type EXACT_SCORE
    if (prediction.type === "EXACT_SCORE") {
        if (prediction.selection === finalScore) {
            return { status: "WON", gain: PREDICTION_REWARD[prediction.type] };
        }
        return { status: "LOST", gain: 0 };
    }

    // Type PENALTY_MISS
    if (prediction.type === "PENALTY_MISS") {
        return resolvePenaltyBet(prediction, match.penaltyEvents);
    }

    return { status: "LOST", gain: 0 };
};

// ============================================
// BATCH RESOLUTION FUNCTION
// ============================================

/**
 * Paris PENDING d'un match, tous joueurs confondus (collection group `predictions`).
 * Index composite collection group (matchId, status) dans firestore.indexes.json.
 */
const getPendingBets = async (matchId: string) => {
    const snap = await db.collectionGroup("predictions")
        .where("matchId", "==", matchId)
        .where("status", "==", "PENDING")
        .get();
    return snap.docs;
};

/**
 * Résout tous les paris d'un match
 */
const resolveMatchBets = async (matchResult: MatchResult): Promise<{
    resolved: number;
    won: number;
    lost: number;
    voided: number;
}> => {
    const stats = { resolved: 0, won: 0, lost: 0, voided: 0 };

    // 1. Récupérer tous les paris PENDING pour ce match.
    // Collection group : les docs users/{uid} n'existent pas (seules leurs sous-collections),
    // un .get() sur `users` ne renvoie donc aucun utilisateur.
    const pendingBets = await getPendingBets(matchResult.matchId);

    {
        for (const betDoc of pendingBets) {
            const userId = betDoc.ref.parent.parent?.id;
            if (!userId) continue;
            const prediction = { id: betDoc.id, userId, ...betDoc.data() } as Prediction;

            // 2. Résoudre le pari
            const result = resolveBet(prediction, matchResult);

            // 3. Transaction atomique: update pari + créditer wallet
            await db.runTransaction(async (t: admin.firestore.Transaction) => {
                const userProfileRef = db
                    .collection("artifacts")
                    .doc(APP_ID)
                    .collection("users")
                    .doc(userId)
                    .collection("data")
                    .doc("profile");

                const profileDoc = await t.get(userProfileRef);
                const freshBet = await t.get(betDoc.ref);
                // Idempotence : un trigger rejoué ne doit pas payer deux fois
                if (freshBet.data()?.status !== "PENDING") return;
                const currentCoins = profileDoc.data()?.coins || 0;
                const leagues = result.status === "WON"
                    ? await readScoringLeagues(t, userId, prediction.type, matchResult.kickoff)
                    : [];

                const refund = oldStakeOf(freshBet.data());
                // Update prediction status
                t.update(betDoc.ref, {
                    status: result.status,
                    resolvedAt: Date.now(),
                    gain: result.gain,
                    reason: result.reason || null,
                    ...(refund > 0 ? { refund } : {}),
                });

                if (result.gain + refund > 0) {
                    t.update(userProfileRef, { coins: currentCoins + result.gain + refund });
                }

                // Update exact_score_count si applicable
                if (result.status === "WON" && prediction.type === "EXACT_SCORE") {
                    const currentCount = profileDoc.data()?.exact_score_count || 0;
                    t.update(userProfileRef, { exact_score_count: currentCount + 1 });
                }

                addLeaguePoints(t, leagues, userId, prediction.type);
            });

            // Le classement suit le profil : voir onProfileWritten (leaderboard.ts)

            stats.resolved++;
            if (result.status === "WON") stats.won++;
            else if (result.status === "LOST") stats.lost++;
            else stats.voided++;
        }
    }

    return stats;
};

// ============================================
// CLOUD FUNCTION EXPORTS
// ============================================

/** Résultat d'un match tel qu'enregistré en base : la seule source pour payer des pronostics. */
const toMatchResult = (matchId: string, match: admin.firestore.DocumentData): MatchResult => ({
    matchId,
    kickoff: match.kickoff_at?.toMillis?.() ?? null,
    status: "FINISHED",
    score: match.score || { h: 0, a: 0 },
    hadPenaltyShootout: match.hadPenaltyShootout || false,
    penaltyScore: match.penaltyScore || null,
    penaltyEvents: match.penaltyEvents || [],
});

/**
 * Relance la résolution d'un match terminé. POST /resolveMatch { matchId }
 * Adresse publique : le score est lu en base, jamais dans la requête.
 */
export const resolveMatch = onRequest(async (req, res) => {
    if (req.method !== "POST") {
        res.status(405).send("Method Not Allowed");
        return;
    }

    try {
        const matchId = req.body?.matchId;
        if (!matchId || typeof matchId !== "string" || matchId.includes("/")) {
            res.status(400).json({ error: "matchId required" });
            return;
        }
        const match = (await db.doc(`artifacts/${APP_ID}/public/data/matches/${matchId}`).get()).data();
        if (match?.status !== "FINISHED") {
            res.status(400).json({ error: "Match not finished" });
            return;
        }
        const matchResult = toMatchResult(matchId, match);

        logger.info(`Resolving match ${matchResult.matchId}`, { matchResult });

        const stats = await resolveMatchBets(matchResult);

        logger.info(`Match ${matchResult.matchId} resolved`, { stats });
        res.json({ success: true, stats });
    } catch (error) {
        logger.error("Error resolving match", { error });
        res.status(500).json({ error: "Internal server error" });
    }
});

/**
 * RG-A06 : annule les pronostics en attente d'un match annulé ou reporté, et rend les anciennes mises
 */
const refundMatchBets = async (matchId: string, reason: string): Promise<number> => {
    let refunded = 0;

    const pendingBets = await getPendingBets(matchId);

    {
        for (const betDoc of pendingBets) {
            const userId = betDoc.ref.parent.parent?.id;
            if (!userId) continue;
            await db.runTransaction(async (t: admin.firestore.Transaction) => {
                const userProfileRef = db
                    .collection("artifacts")
                    .doc(APP_ID)
                    .collection("users")
                    .doc(userId)
                    .collection("data")
                    .doc("profile");

                const profileDoc = await t.get(userProfileRef);
                const freshBet = await t.get(betDoc.ref);
                if (freshBet.data()?.status !== "PENDING") return;
                const currentCoins = profileDoc.data()?.coins || 0;
                const refund = oldStakeOf(freshBet.data());

                t.update(betDoc.ref, {
                    status: "VOID",
                    resolvedAt: Date.now(),
                    gain: 0,
                    reason,
                    ...(refund > 0 ? { refund } : {}),
                });

                if (refund > 0) t.update(userProfileRef, { coins: currentCoins + refund });
            });

            refunded++;
        }
    }

    return refunded;
};

/**
 * Firestore trigger: Auto-resolve when match status changes to FINISHED,
 * or void all predictions if CANCELLED/POSTPONED (RG-A06)
 */
export const onMatchFinished = onDocumentUpdated(
    // Chemin réel des matchs (synchro API, admin, matchs de test)
    `artifacts/${APP_ID}/public/data/matches/{matchId}`,
    async (event) => {
        const before = event.data?.before.data();
        const after = event.data?.after.data();

        if (!after || before?.status === after.status) return;

        if (after.status === "FINISHED") {
            logger.info(`Auto-resolving match ${event.params.matchId}`);
            await resolveMatchBets(toMatchResult(event.params.matchId, after));
        }

        // RG-A06 : match annulé ou reporté
        if (after.status === "CANCELLED" || after.status === "POSTPONED") {
            logger.info(`Voiding predictions for ${after.status} match ${event.params.matchId}`);
            const refunded = await refundMatchBets(
                event.params.matchId,
                `Match ${after.status.toLowerCase()} — pronostic annulé`
            );
            logger.info(`Voided ${refunded} predictions for match ${event.params.matchId}`);
        }
    }
);
