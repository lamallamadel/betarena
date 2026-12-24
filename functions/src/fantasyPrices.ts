import * as admin from "firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";
/** Une écriture groupée Firestore est limitée à 500 opérations. */
const BATCH_SIZE = 400;

/** Au verrouillage d'une journée, les prix corrigés par l'admin (`next_price`) deviennent les prix du marché. */
export const applyNextPrices = async () => {
    const publicData = db.doc(`artifacts/${APP_ID}/public/data`);
    const waiting = await publicData.collection("player_references").where("next_price", ">", 0).get();
    for (let i = 0; i < waiting.docs.length; i += BATCH_SIZE) {
        const batch = db.batch();
        const change = (d: admin.firestore.QueryDocumentSnapshot) => ({ price: d.data().next_price, next_price: FieldValue.delete() });
        const docs = waiting.docs.slice(i, i + BATCH_SIZE);
        docs.forEach((d) => batch.update(d.ref, change(d)));
        // Même liste, lue par le marché et par saveFantasyTeam
        batch.set(publicData.collection("fantasy").doc("players"), { players: Object.fromEntries(docs.map((d) => [d.id, change(d)])) }, { merge: true });
        await batch.commit();
    }
};
