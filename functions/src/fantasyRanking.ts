import * as admin from "firebase-admin";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

/**
 * Classement de la saison Fantazia : un document par utilisateur et par saison, points de chaque journée compris.
 * Le classement général trie sur `points` ; celui d'une ligue additionne les journées verrouillées après l'arrivée.
 */

interface RankingGameweek { number: number; points: number; locked_at: number }
export interface RankingEntry {
    season: string;
    userId: string;
    pseudo: string;
    avatar: string | null;
    points: number;
    gameweeks: Record<string, RankingGameweek>;
}

/** Une saison va de juillet à juin et porte l'année de son début. Doit rester identique à seasonOf côté client. */
export const seasonOf = (gameweek: { deadline_at: number; is_mock?: boolean }): string => {
    if (gameweek.is_mock) return "mock";
    const date = new Date(gameweek.deadline_at);
    return String(date.getUTCMonth() >= 6 ? date.getUTCFullYear() : date.getUTCFullYear() - 1);
};

const rankingsRef = () => db.collection(`artifacts/${APP_ID}/public/data/fantasy_rankings`);
export const rankingRef = (uid: string, season: string) => rankingsRef().doc(`${season}_${uid}`);

/** Entrée avec cette journée en plus. Le total est recalculé : la même journée n'est jamais comptée deux fois. */
export const withGameweek = (
    entry: RankingEntry | undefined,
    identity: Pick<RankingEntry, "season" | "userId" | "pseudo" | "avatar">,
    gameweekId: string,
    result: RankingGameweek
): RankingEntry => {
    const gameweeks = { ...entry?.gameweeks, [gameweekId]: result };
    return { ...identity, gameweeks, points: Object.values(gameweeks).reduce((sum, g) => sum + g.points, 0) };
};

/** Recopie pseudo et avatar dans les classements de l'utilisateur (appelé quand son profil change). */
export const syncRankingIdentity = async (userId: string, pseudo: string, avatar: string | null) => {
    await db.runTransaction(async (t) => {
        const entries = await t.get(rankingsRef().where("userId", "==", userId));
        entries.docs.forEach((d) => t.update(d.ref, { pseudo, avatar }));
    });
};
