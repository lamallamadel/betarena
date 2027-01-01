import { randomInt } from "crypto";
import { onCall, HttpsError } from "firebase-functions/https";
import * as admin from "firebase-admin";
import { requireOpen } from "./flags";
import { FieldValue } from "firebase-admin/firestore";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

/**
 * Ligues privées entre amis. Tout est dans un seul document, membres compris
 * (50 au plus) : le classement se lit en une fois et reste cohérent.
 * Le client ne fait que lire, et seulement les ligues dont il est membre.
 */

const MAX_MEMBERS = 50;
const MAX_LEAGUES_PER_PLAYER = 20;
const CODE_LENGTH = 6;
/** Sans 0/O ni 1/I/L : le code se dicte et se recopie sans erreur. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Points de ligue par type de pronostic gagné. Les pièces ne comptent pas. */
const LEAGUE_POINTS: Record<string, { points: number; counter: "exact" | "winners" }> = {
    "EXACT_SCORE": { points: 3, counter: "exact" },
    "1N2": { points: 1, counter: "winners" },
};

interface LeagueMember {
    pseudo: string;
    avatar: string | null;
    joinedAt: number;
    points: number;
    exact: number;
    winners: number;
}

interface League {
    name: string;
    code: string;
    ownerId: string;
    memberIds: string[];
    members: Record<string, LeagueMember>;
}

const leaguesRef = () => db.collection("artifacts").doc(APP_ID).collection("private_leagues");
const leaguesOf = (uid: string) => leaguesRef().where("memberIds", "array-contains", uid);

const requireUid = (request: { auth?: { uid: string } }): string => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Connexion requise.");
    return request.auth.uid;
};

/** Profil et nombre de ligues du joueur, lus dans la transaction. */
const readNewMember = async (t: admin.firestore.Transaction, uid: string): Promise<LeagueMember> => {
    const [profile, leagues] = await Promise.all([
        t.get(db.doc(`artifacts/${APP_ID}/users/${uid}/data/profile`)),
        t.get(leaguesOf(uid)),
    ]);
    if (!profile.exists) throw new HttpsError("failed-precondition", "Profil introuvable.");
    if (leagues.size >= MAX_LEAGUES_PER_PLAYER) {
        throw new HttpsError("out-of-range", `Tu es déjà dans ${MAX_LEAGUES_PER_PLAYER} ligues.`);
    }
    return {
        pseudo: profile.data()?.pseudo || "",
        avatar: profile.data()?.avatar || null,
        joinedAt: Date.now(),
        points: 0,
        exact: 0,
        winners: 0,
    };
};

const randomCode = () => Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

export const createLeague = onCall(async (request) => {
    const uid = requireUid(request);
    await requireOpen(uid);
    const name = String((request.data || {}).name || "").trim().replace(/\s+/g, " ");
    if (name.length < 3 || name.length > 30) {
        throw new HttpsError("invalid-argument", "Le nom doit faire entre 3 et 30 caractères.");
    }

    const ref = leaguesRef().doc();
    return db.runTransaction(async (t) => {
        const member = await readNewMember(t, uid);
        const code = randomCode();
        const taken = await t.get(leaguesRef().where("code", "==", code).limit(1));
        if (!taken.empty) throw new HttpsError("aborted", "Réessaie.");
        t.set(ref, {
            name,
            code,
            ownerId: uid,
            memberIds: [uid],
            members: { [uid]: member },
            createdAt: FieldValue.serverTimestamp(),
        });
        return { leagueId: ref.id };
    });
});

export const joinLeague = onCall(async (request) => {
    const uid = requireUid(request);
    await requireOpen(uid);
    const code = String((request.data || {}).code || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) throw new HttpsError("not-found", "Code inconnu.");

    return db.runTransaction(async (t) => {
        const found = (await t.get(leaguesRef().where("code", "==", code).limit(1))).docs[0];
        if (!found) throw new HttpsError("not-found", "Code inconnu.");
        const league = found.data() as League;
        // Déjà membre : on ouvre la ligue sans remettre ses points à zéro
        if (league.memberIds.includes(uid)) return { leagueId: found.id };
        if (league.memberIds.length >= MAX_MEMBERS) {
            throw new HttpsError("resource-exhausted", `Cette ligue est complète (${MAX_MEMBERS} joueurs).`);
        }
        const member = await readNewMember(t, uid);
        t.update(found.ref, { memberIds: FieldValue.arrayUnion(uid), [`members.${uid}`]: member });
        return { leagueId: found.id };
    });
});

/** Quitte une ligue. Le plus ancien membre reprend une ligue sans créateur ; vide, elle est supprimée. */
export const leaveLeague = onCall(async (request) => {
    const uid = requireUid(request);
    await requireOpen(uid);
    const { leagueId } = (request.data || {}) as { leagueId?: string };
    if (!leagueId || typeof leagueId !== "string" || leagueId.includes("/")) {
        throw new HttpsError("invalid-argument", "Ligue manquante.");
    }
    const ref = leaguesRef().doc(leagueId);

    const isEmpty = await db.runTransaction(async (t) => {
        const league = (await t.get(ref)).data() as League | undefined;
        if (!league || !league.memberIds.includes(uid)) throw new HttpsError("not-found", "Ligue introuvable.");
        const others = league.memberIds.filter((id) => id !== uid);
        const oldest = [...others].sort((a, b) => league.members[a].joinedAt - league.members[b].joinedAt)[0];
        t.update(ref, {
            memberIds: others,
            [`members.${uid}`]: FieldValue.delete(),
            ...(league.ownerId === uid && oldest ? { ownerId: oldest } : {}),
            // Vide : le code ne doit plus permettre d'entrer pendant la suppression
            ...(oldest ? {} : { code: "" }),
        });
        return !oldest;
    });
    // Le chat est une sous-collection : il faut une suppression récursive
    if (isEmpty) await db.recursiveDelete(ref);
    return { success: true };
});

/**
 * Ligues où ce pronostic gagné rapporte des points. À lire avant toute écriture de la
 * transaction. Ne comptent que les matchs commencés après l'arrivée dans la ligue.
 */
export const readScoringLeagues = async (
    t: admin.firestore.Transaction, uid: string, type: string, kickoff: number | null
): Promise<admin.firestore.DocumentReference[]> => {
    if (!LEAGUE_POINTS[type] || kickoff === null) return [];
    const leagues = await t.get(leaguesOf(uid));
    return leagues.docs.filter((d) => (d.data() as League).members[uid]?.joinedAt < kickoff).map((d) => d.ref);
};

export const addLeaguePoints = (
    t: admin.firestore.Transaction, leagues: admin.firestore.DocumentReference[], uid: string, type: string
) => {
    for (const ref of leagues) {
        t.update(ref, {
            [`members.${uid}.points`]: FieldValue.increment(LEAGUE_POINTS[type].points),
            [`members.${uid}.${LEAGUE_POINTS[type].counter}`]: FieldValue.increment(1),
        });
    }
};

/** Recopie pseudo et avatar dans les ligues du joueur (appelé quand son profil change). */
export const syncLeagueIdentity = async (uid: string, pseudo: string, avatar: string | null) => {
    await db.runTransaction(async (t) => {
        const leagues = await t.get(leaguesOf(uid));
        leagues.docs.forEach((d) => t.update(d.ref, { [`members.${uid}.pseudo`]: pseudo, [`members.${uid}.avatar`]: avatar }));
    });
};
