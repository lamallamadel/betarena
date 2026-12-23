import { onCall, HttpsError } from "firebase-functions/https";
import * as admin from "firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

/** RG-D02 : un message signalé par ce nombre de joueurs différents est masqué. */
const AUTO_HIDE_REPORTS = 3;

/**
 * Signale un message du chat. Côté serveur : les messages ne sont pas modifiables par
 * les joueurs, et un même joueur ne doit compter qu'une fois.
 */
export const reportMessage = onCall(async (request) => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "Connexion requise.");
    const { messageId } = (request.data || {}) as { messageId?: string };
    if (!messageId || typeof messageId !== "string" || messageId.includes("/")) {
        throw new HttpsError("invalid-argument", "Message manquant.");
    }

    const messageRef = db.doc(`artifacts/${APP_ID}/public/data/messages/${messageId}`);
    const reportRef = messageRef.collection("reports").doc(uid);

    return db.runTransaction(async (t) => {
        const [message, report] = await Promise.all([t.get(messageRef), t.get(reportRef)]);
        if (!message.exists) throw new HttpsError("not-found", "Message introuvable.");
        if (report.exists) return { alreadyReported: true };
        const reportCount = (Number(message.data()?.reportCount) || 0) + 1;
        t.set(reportRef, { timestamp: FieldValue.serverTimestamp() });
        t.update(messageRef, { reportCount, isReported: true, isHidden: reportCount >= AUTO_HIDE_REPORTS });
        return { alreadyReported: false };
    });
});
