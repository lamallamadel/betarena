import { onDocumentWritten } from "firebase-functions/firestore";
import * as admin from "firebase-admin";
import { syncRankingIdentity } from "./fantasyRanking";
import { syncLeagueIdentity } from "./leagues";
import { levelFor } from "./levels";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

/** Champs du profil visibles dans le classement public. */
const PUBLIC_FIELDS = ["pseudo", "avatar", "xp", "coins", "exact_score_count"] as const;

/**
 * Copie publique du profil dans `leaderboard/{uid}`, à chaque changement utile.
 * Les profils ne sont lisibles que par leur propriétaire : le classement lit cette copie.
 */
export const onProfileWritten = onDocumentWritten(
    `artifacts/${APP_ID}/users/{userId}/data/profile`,
    async (event) => {
        const before = event.data?.before.data();
        const after = event.data?.after.data();
        if (before && after && PUBLIC_FIELDS.every((field) => before[field] === after[field])) return;

        const { userId } = event.params;
        const profileRef = db.doc(`artifacts/${APP_ID}/users/${userId}/data/profile`);
        const entryRef = db.collection("leaderboard").doc(userId);

        // Relecture du profil : les événements peuvent arriver dans le désordre
        await db.runTransaction(async (t) => {
            const profile = (await t.get(profileRef)).data();
            if (!profile) {
                t.delete(entryRef);
                return;
            }
            t.set(entryRef, {
                userId,
                pseudo: profile.pseudo || "",
                avatar: profile.avatar || null,
                level: levelFor(profile.xp),
                totalCoins: profile.coins || 0,
                exactScoreCount: profile.exact_score_count || 0,
                updatedAt: Date.now(),
            });
        });

        if (before && after && (before.pseudo !== after.pseudo || before.avatar !== after.avatar)) {
            await Promise.all([
                syncLeagueIdentity(userId, after.pseudo || "", after.avatar || null),
                syncRankingIdentity(userId, after.pseudo || "", after.avatar || null),
            ]);
        }
    }
);
