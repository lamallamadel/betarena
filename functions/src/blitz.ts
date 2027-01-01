import { onCall, HttpsError } from "firebase-functions/https";
import * as admin from "firebase-admin";
import { requireOpen } from "./flags";

if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const APP_ID = "botola-v1";

/**
 * Blitz côté serveur : inscription (débit du droit d'entrée, RG-N03) et
 * composition (RG-N04). Les règles Firestore interdisent ces écritures au client.
 */

type PlayerPosition = "GK" | "DEF" | "MID" | "FWD";
type DraftCardTier = "GOLD" | "SILVER" | "BRONZE";
interface PlayerReference { id: string; name: string; club: string; position: PlayerPosition; base_value: number }
interface DraftCard { player_reference_id: string; player: PlayerReference; tier: DraftCardTier }

// Pool fictif de joueurs pour le tirage (les statistiques du tournoi utilisent ces identifiants)
const MOCK_PLAYER_POOL: PlayerReference[] = [
  // GOLD tier
  { id: 'p1', name: 'Mbappé', club: 'PSG', position: 'FWD', base_value: 5000 },
  { id: 'p2', name: 'Haaland', club: 'Man City', position: 'FWD', base_value: 5000 },
  { id: 'p3', name: 'Bellingham', club: 'Real Madrid', position: 'MID', base_value: 4500 },
  { id: 'p4', name: 'De Bruyne', club: 'Man City', position: 'MID', base_value: 4500 },
  { id: 'p5', name: 'Donnarumma', club: 'PSG', position: 'GK', base_value: 3000 },
  { id: 'p6', name: 'Salah', club: 'Liverpool', position: 'FWD', base_value: 4800 },
  { id: 'p7', name: 'Vinícius Jr', club: 'Real Madrid', position: 'FWD', base_value: 4700 },
  // SILVER tier
  { id: 'p8', name: 'Hakimi', club: 'PSG', position: 'DEF', base_value: 3000 },
  { id: 'p9', name: 'Tchouaméni', club: 'Real Madrid', position: 'MID', base_value: 2800 },
  { id: 'p10', name: 'Gündoğan', club: 'Barcelone', position: 'MID', base_value: 2500 },
  { id: 'p11', name: 'Rüdiger', club: 'Real Madrid', position: 'DEF', base_value: 2500 },
  { id: 'p12', name: 'Maignan', club: 'AC Milan', position: 'GK', base_value: 2200 },
  { id: 'p13', name: 'Barella', club: 'Inter', position: 'MID', base_value: 2800 },
  { id: 'p14', name: 'Díaz', club: 'Liverpool', position: 'FWD', base_value: 2600 },
  // BRONZE tier
  { id: 'p15', name: 'Kolo Muani', club: 'PSG', position: 'FWD', base_value: 1500 },
  { id: 'p16', name: 'Nuno Mendes', club: 'PSG', position: 'DEF', base_value: 1400 },
  { id: 'p17', name: 'Camavinga', club: 'Real Madrid', position: 'MID', base_value: 1600 },
  { id: 'p18', name: 'Koundé', club: 'Barcelone', position: 'DEF', base_value: 1500 },
  { id: 'p19', name: 'Svilar', club: 'AS Roma', position: 'GK', base_value: 1000 },
  { id: 'p20', name: 'Xhaka', club: 'Leverkusen', position: 'MID', base_value: 1200 },
  { id: 'p21', name: 'Thuram', club: 'Inter', position: 'FWD', base_value: 1400 },
];

const shuffle = <T>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// RG-N02: Generate a balanced pool of 15 cards (5 Gold, 5 Silver, 5 Bronze)
// MUST guarantee positional coverage: min 2 GK, 2 DEF, 4 MID, 2 FWD
const generateDraftPool = (): DraftCard[] => {
  const gold = MOCK_PLAYER_POOL.filter((p) => p.base_value >= 4000);
  const silver = MOCK_PLAYER_POOL.filter((p) => p.base_value >= 2000 && p.base_value < 4000);
  const bronze = MOCK_PLAYER_POOL.filter((p) => p.base_value < 2000);

  const pickFromTier = (tier: PlayerReference[], n: number, tierName: DraftCardTier): DraftCard[] =>
    shuffle(tier).slice(0, n).map((p): DraftCard => ({ player_reference_id: p.id, player: p, tier: tierName }));

  // Build initial pool
  const pool: DraftCard[] = [
    ...pickFromTier(gold, 5, 'GOLD'),
    ...pickFromTier(silver, 5, 'SILVER'),
    ...pickFromTier(bronze, 5, 'BRONZE'),
  ];

  // RG-N02: Validate positional coverage (2 GK, 2 DEF, 4 MID, 2 FWD)
  const countPos = (pos: string) => pool.filter((c) => c.player.position === pos).length;
  const allPlayers = shuffle([...MOCK_PLAYER_POOL]);

  const ensureMinimum = (pos: PlayerPosition, min: number) => {
    while (countPos(pos) < min && pool.length <= 15) {
      const candidate = allPlayers.find(
        (p) => p.position === pos && !pool.some((c) => c.player_reference_id === p.id)
      );
      if (!candidate) break;
      // Replace a random player of the most over-represented position
      const overPos = (['GK', 'DEF', 'MID', 'FWD'] as PlayerPosition[])
        .filter((pp) => pp !== pos)
        .sort((a, b) => countPos(b) - countPos(a))[0];
      const replaceIdx = pool.findIndex((c) => c.player.position === overPos);
      if (replaceIdx >= 0) {
        const tier = pool[replaceIdx].tier;
        pool[replaceIdx] = { player_reference_id: candidate.id, player: candidate, tier };
      }
    }
  };

  ensureMinimum('GK', 2);
  ensureMinimum('DEF', 2);
  ensureMinimum('MID', 4);
  ensureMinimum('FWD', 2);

  return pool;
};


const tournamentRef = (id: string) => db.doc(`artifacts/${APP_ID}/public/data/blitz_tournaments/${id}`);

/** Inscriptions et équipes se ferment au départ, même si le statut n'a pas encore changé. */
const assertOpen = (tournament: admin.firestore.DocumentData | undefined) => {
    if (!tournament) throw new HttpsError("not-found", "Tournoi introuvable.");
    if (tournament.status !== "OPEN" || Number(tournament.start_time) <= Date.now()) {
        throw new HttpsError("failed-precondition", "Tournoi fermé.");
    }
};

const isId = (value: unknown): value is string => typeof value === "string" && value !== "" && !value.includes("/");

const entryRef = (uid: string, tournamentId: string) =>
    db.collection("artifacts").doc(APP_ID).collection("users").doc(uid)
        .collection("blitz_entries").doc(tournamentId);

export const joinBlitz = onCall(async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Connexion requise.");
    const uid = request.auth.uid;
    await requireOpen(uid, "blitz_mode");
    const tournamentId = request.data?.tournamentId;
    if (!isId(tournamentId)) throw new HttpsError("invalid-argument", "Tournoi manquant.");

    const tournament = tournamentRef(tournamentId);
    const userRef = db.collection("artifacts").doc(APP_ID)
        .collection("users").doc(uid).collection("data").doc("profile");
    const myEntry = entryRef(uid, tournamentId);

    await db.runTransaction(async (t) => {
        const [tournDoc, userDoc, entryDoc] = await Promise.all([t.get(tournament), t.get(userRef), t.get(myEntry)]);
        assertOpen(tournDoc.data());
        if (!userDoc.exists) throw new HttpsError("failed-precondition", "Profil introuvable.");
        // Sans ce contrôle, un double clic débitait deux fois le droit d'entrée
        if (entryDoc.exists) throw new HttpsError("already-exists", "Déjà inscrit à ce tournoi.");

        const tourn = tournDoc.data() || {};
        const coins = Number(userDoc.data()?.coins) || 0;
        const fee = Number(tourn.entry_fee) || 0;
        if (coins < fee) throw new HttpsError("out-of-range", "Solde insuffisant.");

        // RG-N03 : rake prélevé sur le droit d'entrée
        const rake = Math.floor(fee * ((Number(tourn.rake_percent) || 0) / 100));
        t.update(userRef, { coins: coins - fee });
        t.update(tournament, {
            prize_pool: (Number(tourn.prize_pool) || 0) + (fee - rake),
            participant_count: (Number(tourn.participant_count) || 0) + 1,
        });
        t.set(myEntry, {
            tournament_id: tournamentId,
            user_id: uid,
            is_mock: Boolean(tourn.is_mock),
            draft_pool: generateDraftPool(),
            selected_lineup: [],
            total_score: 0,
            rank: 0,
            win_amount: 0,
            created_at: Date.now(),
        });
    });
    return { ok: true };
});

export const submitBlitzLineup = onCall(async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Connexion requise.");
    const uid = request.auth.uid;
    await requireOpen(uid, "blitz_mode");
    const { tournamentId, playerIds } = (request.data || {}) as { tournamentId?: string; playerIds?: string[] };
    if (!isId(tournamentId)) throw new HttpsError("invalid-argument", "Tournoi manquant.");
    if (!Array.isArray(playerIds) || playerIds.length !== 5 || new Set(playerIds).size !== 5) {
        throw new HttpsError("invalid-argument", "Sélectionnez exactement 5 joueurs différents.");
    }

    const myEntry = entryRef(uid, tournamentId);
    await db.runTransaction(async (t) => {
        const [entryDoc, tournament] = await t.getAll(myEntry, tournamentRef(tournamentId));
        assertOpen(tournament.data());
        if (!entryDoc.exists) throw new HttpsError("not-found", "Entrée introuvable.");
        const pool: DraftCard[] = entryDoc.data()?.draft_pool || [];

        // Anti-triche : chaque joueur doit venir du tirage enregistré côté serveur
        const selected = playerIds.map((id) => {
            const card = pool.find((c) => c.player_reference_id === id);
            if (!card) throw new HttpsError("invalid-argument", "Joueur invalide (anti-cheat).");
            return card;
        });

        // RG-N04 : formation 1-1-2-1
        const positions: Record<PlayerPosition, number> = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
        selected.forEach((c) => { positions[c.player.position]++; });
        if (positions.GK !== 1) throw new HttpsError("invalid-argument", "Il faut exactement 1 Gardien.");
        if (positions.DEF !== 1) throw new HttpsError("invalid-argument", "Il faut exactement 1 Défenseur.");
        if (positions.MID !== 2) throw new HttpsError("invalid-argument", "Il faut exactement 2 Milieux.");
        if (positions.FWD !== 1) throw new HttpsError("invalid-argument", "Il faut exactement 1 Attaquant.");

        t.update(myEntry, { selected_lineup: selected, created_at: Date.now() });
    });
    return { ok: true };
});
