import { onCall, HttpsError } from "firebase-functions/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { requireOpen } from "./flags";
import { FieldValue } from "firebase-admin/firestore";
import { levelFor } from "./levels";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

/**
 * Économie côté serveur : le serveur fait foi.
 * Les règles Firestore interdisent au client de modifier coins / xp / inventaire
 * et d'écrire des pronostics : toutes ces écritures passent par ces fonctions.
 */

// ============================================
// CONSTANTES MÉTIER
// ============================================

const START_COINS = 500;
const REFERRAL_BONUS = 200;
const MIN_STAKE = 10;
const MAX_STAKE = 10000;
// Gains pour une mise de référence de 100, quand le match n'a pas de cote.
// EXACT_SCORE = 3,5x : c'est la cote affichée par MatchCenterView (garder les deux alignés).
const FIXED_GAIN_PER_100: Record<string, number> = {
    "1N2": 200,
    "EXACT_SCORE": 350,
    "PENALTY_MISS": 500,
};
/** La 2e mi-temps commence au plus tôt 60 minutes après le coup d'envoi. Même délai dans src/features/match/status.ts. */
const SECOND_HALF_AFTER_MS = 60 * 60 * 1000;
const DAILY_BONUS_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const DAILY_BONUS_XP = 50;

// Catalogue boutique : la source de vérité des prix est ici, pas dans le client.
// Garder aligné sur SHOP_ITEMS (src/features/shop/shop.ts), qui sert à l'affichage.
const SHOP_CATALOG: Record<number, { price: number; minLevel: number; type: "AVATAR" | "FRAME"; asset: string }> = {
    1: { price: 500, minLevel: 1, type: "AVATAR", asset: "🦁" },
    2: { price: 1200, minLevel: 3, type: "AVATAR", asset: "🥷" },
    3: { price: 800, minLevel: 2, type: "FRAME", asset: "border-emerald-500" },
    4: { price: 3000, minLevel: 8, type: "FRAME", asset: "border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]" },
};

const PRE_KICKOFF = ["PRE_MATCH", "SCHEDULED"];
const CLOSED = ["FINISHED", "CANCELLED", "POSTPONED"];

// ============================================
// HELPERS
// ============================================

const profileRef = (uid: string) =>
    db.collection("artifacts").doc(APP_ID).collection("users").doc(uid).collection("data").doc("profile");

const requireUid = (request: { auth?: { uid: string } }): string => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Connexion requise.");
    return request.auth.uid;
};

/** Cherche un profil par code de parrainage (collection group `data`). */
const findProfileByReferralCode = async (code: string) => {
    const snap = await db.collectionGroup("data")
        .where("referralCode", "==", code)
        .limit(1)
        .get();
    return snap.empty ? null : snap.docs[0];
};

const generateReferralCode = async (pseudo: string): Promise<string> => {
    const prefix = pseudo.replace(/[^a-zA-Z]/g, "").substring(0, 3).toUpperCase().padEnd(3, "X");
    for (let attempt = 0; attempt < 10; attempt++) {
        const code = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
        if (!(await findProfileByReferralCode(code))) return code;
    }
    throw new HttpsError("resource-exhausted", "Impossible de générer un code de parrainage, réessaie.");
};

// ============================================
// ONBOARDING : création du profil + parrainage vérifié
// ============================================

export const createProfile = onCall(async (request) => {
    const uid = requireUid(request);
    const { pseudo, referralCode } = (request.data || {}) as { pseudo?: string; referralCode?: string };

    const cleanPseudo = String(pseudo || "").trim();
    if (cleanPseudo.length < 3 || cleanPseudo.length > 20) {
        throw new HttpsError("invalid-argument", "Le pseudo doit faire entre 3 et 20 caractères.");
    }

    const ref = profileRef(uid);
    if ((await ref.get()).exists) {
        throw new HttpsError("already-exists", "Profil déjà créé.");
    }

    // Parrainage : le code doit exister et ne pas être le sien
    let referredBy: string | null = null;
    const inputCode = String(referralCode || "").trim().toUpperCase();
    if (inputCode) {
        const referrer = await findProfileByReferralCode(inputCode);
        if (!referrer) {
            throw new HttpsError("not-found", "Code de parrainage inconnu.");
        }
        referredBy = inputCode;
    }

    const myReferralCode = await generateReferralCode(cleanPseudo);

    await db.runTransaction(async (t) => {
        const snap = await t.get(ref);
        if (snap.exists) throw new HttpsError("already-exists", "Profil déjà créé.");
        t.set(ref, {
            uid,
            pseudo: cleanPseudo,
            coins: START_COINS + (referredBy ? REFERRAL_BONUS : 0),
            level: 1,
            xp: 0,
            inventory: [],
            referralCode: myReferralCode,
            referredBy,
            lastDailyBonus: 0,
            dailyShareCount: 0,
            lastShareDate: "",
            isAdmin: false,
            createdAt: FieldValue.serverTimestamp(),
        });
    });

    logger.info("Profile created", { uid, referred: !!referredBy });
    return { referralCode: myReferralCode, referralBonus: referredBy ? REFERRAL_BONUS : 0 };
});

// ============================================
// PARIS (RG-A01, RG-A02, RG-A03)
// ============================================

/** Choix 1N2 → champ du match (cotes et votes). */
const VOTE_KEYS: Record<string, "h" | "n" | "a"> = { "1": "h", "N": "n", "2": "a" };

export const placeBet = onCall(async (request) => {
    const uid = requireUid(request);
    await requireOpen(uid);
    const { matchId, type, selection, amount } = (request.data || {}) as {
        matchId?: string; type?: string; selection?: string; amount?: number;
    };

    if (!matchId || typeof matchId !== "string") throw new HttpsError("invalid-argument", "Match manquant.");
    if (!type || !(type in FIXED_GAIN_PER_100)) throw new HttpsError("invalid-argument", "Type de pari invalide.");
    if (!Number.isInteger(amount) || (amount as number) < MIN_STAKE || (amount as number) > MAX_STAKE) {
        throw new HttpsError("invalid-argument", `Mise invalide (entre ${MIN_STAKE} et ${MAX_STAKE}).`);
    }
    const stake = amount as number;
    const sel = String(selection || "");
    if (type === "1N2" && !["1", "N", "2"].includes(sel)) {
        throw new HttpsError("invalid-argument", "Sélection 1N2 invalide.");
    }
    if (type === "EXACT_SCORE" && !/^\d{1,2}-\d{1,2}$/.test(sel)) {
        throw new HttpsError("invalid-argument", "Score exact invalide (format 2-1).");
    }

    const matchRef = db.collection("artifacts").doc(APP_ID)
        .collection("public").doc("data").collection("matches").doc(matchId);
    const userRef = profileRef(uid);
    const predRef = db.collection("artifacts").doc(APP_ID)
        .collection("users").doc(uid).collection("predictions").doc(`${matchId}_${type}`);

    const result = await db.runTransaction(async (t) => {
        const [matchSnap, userSnap, predSnap] = await Promise.all([t.get(matchRef), t.get(userRef), t.get(predRef)]);
        if (!matchSnap.exists) throw new HttpsError("not-found", "Match introuvable.");
        if (!userSnap.exists) throw new HttpsError("failed-precondition", "Profil introuvable.");

        const match = matchSnap.data() || {};
        const status = String(match.status || "");

        // Statut lu sur le match en base, jamais celui envoyé par le client
        if (CLOSED.includes(status)) throw new HttpsError("failed-precondition", "Paris fermés pour ce match.");
        if (type === "1N2" && !PRE_KICKOFF.includes(status)) {
            throw new HttpsError("failed-precondition", "Paris 1N2 fermés (match commencé).");
        }
        if (type === "EXACT_SCORE" && status === "LIVE_2ND_HALF") {
            throw new HttpsError("failed-precondition", "Paris score fermés (2ème mi-temps commencée).");
        }

        // Les scores arrivent avec quelques minutes de retard : l'heure ferme aussi les pronostics
        const kickoff: number | undefined = match.kickoff_at?.toMillis?.();
        if (kickoff && Date.now() >= kickoff + (type === "EXACT_SCORE" ? SECOND_HALF_AFTER_MS : 0)) {
            throw new HttpsError("failed-precondition", "Paris fermés : le match a commencé.");
        }

        // RG-A03 : upsert, l'ancienne mise est remboursée dans la même transaction
        const previous = predSnap.exists ? predSnap.data() || {} : null;
        if (previous && previous.status !== "PENDING") {
            throw new HttpsError("failed-precondition", "Ce pari est déjà résolu.");
        }
        const previousStake = previous ? Number(previous.amount) || 0 : 0;
        const coins = Number(userSnap.data()?.coins) || 0;
        const available = coins + previousStake;
        if (available < stake) {
            throw new HttpsError("failed-precondition", `Solde insuffisant (disponible : ${available}, requis : ${stake}).`);
        }

        // Cote lue sur le match (1N2) ; sinon barème forfaitaire proportionnel à la mise
        const oddKey = VOTE_KEYS[sel];
        const odd = type === "1N2" && match.odds && typeof match.odds[oddKey] === "number" ? match.odds[oddKey] : null;
        const potentialGain = odd
            ? Math.floor(stake * odd)
            : Math.floor(stake * (FIXED_GAIN_PER_100[type] / 100));

        // Votes de la communauté (RG-A04), affichés en % sur le match. Un vote par joueur :
        // changer de choix déplace le vote. voteCounted distingue les paris d'avant ce compteur.
        // Limite : ~1 écriture/s par match ; au-delà, passer à un compteur réparti.
        if (type === "1N2") {
            const previousKey = previous?.voteCounted ? VOTE_KEYS[String(previous.selection)] : undefined;
            if (previousKey !== VOTE_KEYS[sel]) {
                t.update(matchRef, {
                    [`votes.${VOTE_KEYS[sel]}`]: FieldValue.increment(1),
                    ...(previousKey ? { [`votes.${previousKey}`]: FieldValue.increment(-1) } : {}),
                });
            }
        }

        t.update(userRef, { coins: available - stake });
        t.set(predRef, {
            userId: uid,
            matchId,
            type,
            selection: sel,
            amount: stake,
            odd,
            potentialGain,
            status: "PENDING",
            timestamp: Date.now(),
            // Seuls les paris marqués "server" voient leur potentialGain payé tel quel
            source: "server",
            ...(type === "1N2" ? { voteCounted: true } : {}),
        });
        return { balance: available - stake, potentialGain };
    });

    return result;
});

// ============================================
// BOUTIQUE
// ============================================

export const buyShopItem = onCall(async (request) => {
    const uid = requireUid(request);
    await requireOpen(uid);
    const itemId = Number((request.data || {}).itemId);
    const item = SHOP_CATALOG[itemId];
    if (!item) throw new HttpsError("not-found", "Article inconnu.");

    const userRef = profileRef(uid);
    return db.runTransaction(async (t) => {
        const snap = await t.get(userRef);
        if (!snap.exists) throw new HttpsError("failed-precondition", "Profil introuvable.");
        const profile = snap.data() || {};
        const inventory: unknown[] = Array.isArray(profile.inventory) ? profile.inventory : [];
        if (inventory.includes(itemId)) throw new HttpsError("already-exists", "Déjà possédé !");
        if (levelFor(profile.xp) < item.minLevel) {
            throw new HttpsError("failed-precondition", `Niveau ${item.minLevel} requis.`);
        }
        const coins = Number(profile.coins) || 0;
        if (coins < item.price) throw new HttpsError("failed-precondition", "Pas assez de coins !");

        t.update(userRef, {
            coins: coins - item.price,
            inventory: FieldValue.arrayUnion(itemId),
        });
        return { balance: coins - item.price };
    });
});

/** Équipe un avatar ou un cadre, uniquement s'il est dans l'inventaire. */
export const equipShopItem = onCall(async (request) => {
    const uid = requireUid(request);
    await requireOpen(uid);
    const { type, asset } = (request.data || {}) as { type?: string; asset?: string };
    const entry = Object.entries(SHOP_CATALOG).find(([, item]) => item.type === type && item.asset === asset);
    if (!entry) throw new HttpsError("not-found", "Article inconnu.");
    const itemId = Number(entry[0]);

    const userRef = profileRef(uid);
    const snap = await userRef.get();
    if (!snap.exists) throw new HttpsError("failed-precondition", "Profil introuvable.");
    const inventory: unknown[] = Array.isArray(snap.data()?.inventory) ? snap.data()?.inventory : [];
    if (!inventory.includes(itemId)) throw new HttpsError("permission-denied", "Article non possédé.");

    await userRef.update(type === "AVATAR" ? { avatar: asset } : { frame: asset });
    return { ok: true };
});

// ============================================
// BONUS QUOTIDIEN (RG-E01)
// ============================================

export const claimDailyBonus = onCall(async (request) => {
    const uid = requireUid(request);
    await requireOpen(uid);
    const userRef = profileRef(uid);
    return db.runTransaction(async (t) => {
        const snap = await t.get(userRef);
        if (!snap.exists) throw new HttpsError("failed-precondition", "Profil introuvable.");
        const profile = snap.data() || {};
        const now = Date.now();
        const last = Number(profile.lastDailyBonus) || 0;
        if (now - last < DAILY_BONUS_COOLDOWN_MS) {
            const hoursLeft = Math.ceil((DAILY_BONUS_COOLDOWN_MS - (now - last)) / 3600000);
            throw new HttpsError("failed-precondition", `Patience ! Encore ${hoursLeft} h.`);
        }
        // RG-E01 : mécanique comeback, 200 si solde < 50, sinon 100
        const coins = Number(profile.coins) || 0;
        const bonus = coins < 50 ? 200 : 100;
        t.update(userRef, {
            coins: coins + bonus,
            xp: (Number(profile.xp) || 0) + DAILY_BONUS_XP,
            lastDailyBonus: now,
        });
        return { bonus, nextAvailableAt: now + DAILY_BONUS_COOLDOWN_MS };
    });
});
