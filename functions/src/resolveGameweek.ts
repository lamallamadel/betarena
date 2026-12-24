/** Module M : passage d'une journée Fantazia en cours, puis terminée. Le calcul est dans fantasy.ts. */

import { onRequest } from "firebase-functions/https";
import { onDocumentUpdated } from "firebase-functions/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { isAdmin } from "./adminManagement";
import { lockLineups, settleGameweek } from "./fantasy";
import { applyNextPrices } from "./fantasyPrices";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";
const TIMEOUT_SECONDS = 300;

/**
 * POST /resolveGameweek { gameweekId }, avec le jeton d'un admin (Authorization: Bearer …) : relance le calcul d'une journée déjà terminée,
 * par exemple si ses statistiques sont arrivées après coup. Rien d'autre n'est lu dans la requête.
 */
export const resolveGameweek = onRequest({ timeoutSeconds: TIMEOUT_SECONDS }, async (req, res) => {
    if (req.method !== "POST") {
        res.status(405).send("Method Not Allowed");
        return;
    }
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const caller = token ? await admin.auth().verifyIdToken(token).catch(() => null) : null;
    if (!caller || !await isAdmin(caller.uid)) {
        res.status(403).json({ error: "Admins only" });
        return;
    }
    const gameweekId = req.body?.gameweekId;
    if (typeof gameweekId !== "string" || !gameweekId || gameweekId.includes("/")) {
        res.status(400).json({ error: "gameweekId required" });
        return;
    }
    try {
        const gameweek = await db.doc(`artifacts/${APP_ID}/public/data/gameweeks/${gameweekId}`).get();
        if (gameweek.data()?.status !== "FINISHED") {
            res.status(400).json({ error: "Gameweek is not finished" });
            return;
        }
        await settleGameweek(gameweekId);
        res.json({ success: true });
    } catch (error) {
        logger.error("Error resolving gameweek", { gameweekId, error: String(error) });
        res.status(500).json({ error: "Internal server error" });
    }
});

/** LIVE : fige les équipes et applique les nouveaux prix. FINISHED : calcule les points et les gains. */
export const onGameweekLive = onDocumentUpdated(
    { document: `artifacts/${APP_ID}/public/data/gameweeks/{gameweekId}`, timeoutSeconds: TIMEOUT_SECONDS },
    async (event) => {
        const status = event.data?.after.data()?.status;
        if (event.data?.before.data()?.status === status) return;
        const { gameweekId } = event.params;
        logger.info("Gameweek status changed", { gameweekId, status });
        if (status === "LIVE") {
            const isMock = Boolean(event.data?.after.data()?.is_mock);
            await Promise.all([lockLineups(gameweekId), isMock ? null : applyNextPrices()]);
        }
        if (status === "FINISHED") await settleGameweek(gameweekId);
    }
);
