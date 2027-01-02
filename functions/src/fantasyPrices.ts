import * as admin from "firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";
/** Une écriture groupée Firestore est limitée à 500 opérations. */
const BATCH_SIZE = 400;

/**
 * Au verrouillage d'une journée, les prix corrigés par l'admin deviennent les prix du marché. Ils attendent dans un
 * document que seuls les admins lisent : sinon, on pourrait acheter un joueur juste avant sa hausse.
 */
export const applyNextPrices = async () => {
    const publicData = db.doc(`artifacts/${APP_ID}/public/data`);
    const pendingRef = publicData.collection("fantasy_private").doc("next_prices");
    const applyBatch = () => db.runTransaction(async (t) => {
        const waiting = Object.entries((await t.get(pendingRef)).data()?.prices ?? {}) as [string, number][];
        const prices = waiting.slice(0, BATCH_SIZE);
        if (prices.length === 0) return false;
        const write = (ref: admin.firestore.DocumentReference, entries: [string, unknown][], field: string) =>
            t.set(ref, { [field]: Object.fromEntries(entries) }, { merge: true });
        prices.forEach(([id, price]) => t.update(publicData.collection("player_references").doc(id), { price }));
        // Même liste, lue par le marché et par saveFantasyTeam
        write(publicData.collection("fantasy").doc("players"), prices.map(([id, price]) => [id, { price }]), "players");
        write(pendingRef, prices.map(([id]) => [id, FieldValue.delete()]), "prices");
        return waiting.length > BATCH_SIZE;
    });
    while (await applyBatch());
};
