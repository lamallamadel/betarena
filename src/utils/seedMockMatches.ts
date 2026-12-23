import {
    collection, collectionGroup, doc, getDocs, query, where, writeBatch, addDoc, serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { db, APP_ID } from '../config/firebase';
import { getEnvironment } from '../hooks/useFeatureFlags';

/**
 * Matchs de test pour le développement.
 * Le plan gratuit d'API-Football ne donne pas accès à la saison en cours,
 * donc on remplit Firestore avec des matchs fictifs marqués `is_mock: true`.
 * L'écriture dans `public/data/matches` est réservée aux admins (firestore.rules).
 * Réservé à l'environnement dev ; useMatchFeed masque ces matchs hors dev.
 */

/** Préfixe des IDs de matchs de test. */
export const MOCK_MATCH_PREFIX = 'mock_';

export const isMockEnvironment = () => getEnvironment() === 'dev';

function assertDev() {
    if (!isMockEnvironment()) {
        throw new Error("Les matchs de test ne sont disponibles qu'en environnement dev (localhost).");
    }
}

type Team = { name: string; logo: string };

const LEAGUES: Record<string, Team[]> = {
    'Botola Pro': [
        { name: 'Raja CA', logo: '🦅' }, { name: 'Wydad AC', logo: '🔴' },
        { name: 'AS FAR', logo: '⚫' }, { name: 'RS Berkane', logo: '🟠' },
        { name: 'FUS Rabat', logo: '🔵' }, { name: 'MAS Fès', logo: '🟡' },
    ],
    'Premier League': [
        { name: 'Arsenal', logo: '🔫' }, { name: 'Man City', logo: '🔵' },
        { name: 'Chelsea', logo: '🦁' }, { name: 'Liverpool', logo: '🔴' },
    ],
    'Ligue 1': [
        { name: 'PSG', logo: '🗼' }, { name: 'OM', logo: '⚪' },
        { name: 'Lyon', logo: '🦁' }, { name: 'Monaco', logo: '👑' },
    ],
    'La Liga': [
        { name: 'Real Madrid', logo: '⚪' }, { name: 'Barça', logo: '🔵' },
    ],
    'Serie A': [
        { name: 'Inter', logo: '⚫' }, { name: 'Juventus', logo: '🦓' },
    ],
};

const KICKOFF_HOURS = [14, 16, 18, 20, 21];

const pad = (n: number) => String(n).padStart(2, '0');
const localDateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const randomGoals = () => Math.floor(Math.random() * 4);
const randomOdd = (min: number, max: number) => Math.round((min + Math.random() * (max - min)) * 100) / 100;

const eventsRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'match_events');

/** 4-3-3 : [poste, x %, y %], du gardien à l'attaque. */
const FORMATION: [string, number, number][] = [
    ['GK', 50, 91], ['DEF', 13, 70], ['DEF', 38, 72], ['DEF', 62, 72], ['DEF', 87, 70],
    ['MID', 22, 46], ['MID', 50, 49], ['MID', 78, 46], ['FWD', 20, 19], ['FWD', 50, 15], ['FWD', 80, 19],
];
const HOME_NAMES = ['Kadiri', 'Saadi', 'Amrani', 'Filali', 'Jabri', 'Naciri', 'Sabri', 'Toumi', 'Haddad', 'Zaki', 'Alaoui'];
const AWAY_NAMES = ['Bennis', 'Idrissi', 'Tazi', 'Chraibi', 'Lahlou', 'Fassi', 'Mansouri', 'Rami', 'Berrada', 'Ouali', 'Kabbaj'];

// Comme la synchro API (mapLineup) : les positions de l'équipe extérieure sont inversées
const lineup = (names: string[], isHome: boolean) => ({
    formation: '4-3-3',
    starters: names.map((name, i) => ({ name, num: i + 1, pos: FORMATION[i][0], x: FORMATION[i][1], y: isHome ? FORMATION[i][2] : 100 - FORMATION[i][2] })),
    bench: ['Slimani', 'Cherkaoui', 'Benali', 'Daoudi'],
});

/** Événements du match de test en direct (score 2-1). */
const LIVE_EVENTS = [
    { type: 'GOAL', minute: 12, team: 'home', player_main: 'Zaki', player_assist: 'Naciri' },
    { type: 'CARD_YELLOW', minute: 26, team: 'away', player_main: 'Tazi' },
    { type: 'GOAL', minute: 38, team: 'away', player_main: 'Berrada' },
    { type: 'GOAL', minute: 61, team: 'home', player_main: 'Haddad' },
];

const matchesRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'matches');

/**
 * Crée des matchs de J-2 à J+4 (heure locale). Renvoie le nombre de matchs écrits.
 * Un match de test qui existe déjà n'est jamais réécrit : son score et ses cotes
 * restent ceux sur lesquels les joueurs ont parié.
 */
export async function seedMockMatches(admin: { uid: string; name: string }): Promise<number> {
    assertDev();
    const existing = await getDocs(query(matchesRef(), where('is_mock', '==', true)));
    const existingIds = new Set(existing.docs.map((d) => d.id));
    const batch = writeBatch(db);
    const now = new Date();
    let count = 0;

    for (let offset = -2; offset <= 4; offset++) {
        const day = new Date(now);
        day.setDate(day.getDate() + offset);
        const dateKey = localDateKey(day);
        let slot = 0;

        for (const [competition, teams] of Object.entries(LEAGUES)) {
            // Une rotation simple pour varier les affiches selon le jour
            const shift = (offset + 2) % teams.length;
            const rotated = [...teams.slice(shift), ...teams.slice(0, shift)];

            for (let i = 0; i + 1 < rotated.length; i += 2) {
                const home = rotated[i];
                const away = rotated[i + 1];
                const kickoff = new Date(day);
                kickoff.setHours(KICKOFF_HOURS[slot % KICKOFF_HOURS.length], 0, 0, 0);
                slot++;

                let status = 'SCHEDULED';
                let minute = 0;
                let score = { h: 0, a: 0 };
                if (offset < 0) {
                    status = 'FINISHED';
                    minute = 90;
                    score = { h: randomGoals(), a: randomGoals() };
                } else if (offset === 0 && i === 0 && competition === 'Botola Pro') {
                    status = 'LIVE_2ND_HALF';
                    minute = 67;
                    score = { h: 2, a: 1 };
                } else if (offset === 0 && i === 0 && competition === 'Premier League') {
                    status = 'HALF_TIME';
                    minute = 45;
                    score = { h: 0, a: 0 };
                }

                const id = `${MOCK_MATCH_PREFIX}${dateKey}_${competition.replace(/\s+/g, '').toLowerCase()}_${i / 2}`;
                if (existingIds.has(id)) continue;
                batch.set(doc(matchesRef(), id), {
                    id,
                    is_mock: true,
                    competition,
                    league_round: `Journée ${10 + offset + 2}`,
                    home: home.name,
                    away: away.name,
                    homeLogo: home.logo,
                    awayLogo: away.logo,
                    time: `${pad(kickoff.getHours())}:00`,
                    kickoff_at: Timestamp.fromDate(kickoff),
                    status,
                    minute,
                    score,
                    odds: { h: randomOdd(1.5, 3.2), n: randomOdd(2.8, 3.6), a: randomOdd(1.8, 4.5) },
                    updated_at: serverTimestamp(),
                    ...(minute > 0 && offset === 0
                        ? { lineups: { confirmed: true, home: lineup(HOME_NAMES, true), away: lineup(AWAY_NAMES, false) } }
                        : {}),
                });
                if (status === 'LIVE_2ND_HALF') {
                    LIVE_EVENTS.forEach((event, n) => batch.set(doc(eventsRef(), `${id}_${n}`), {
                        ...event, match_id: id, is_mock: true, timestamp: kickoff.getTime() + event.minute * 60000,
                    }));
                }
                count++;
            }
        }
    }

    if (count > 0) await batch.commit();
    await logAdminAction(admin, 'SEED_MOCK_MATCHES', { count });
    return count;
}

/** Nombre de paris en attente sur des matchs de test (tous joueurs confondus). */
export async function countPendingMockBets(): Promise<number> {
    // Requête collection group : nécessite la règle `{path=**}/predictions` et
    // l'index collection group sur `status` (firestore.rules / firestore.indexes.json).
    const pending = await getDocs(query(collectionGroup(db, 'predictions'), where('status', '==', 'PENDING')));
    return pending.docs.filter((d) => String(d.data().matchId ?? '').startsWith(MOCK_MATCH_PREFIX)).length;
}

/**
 * Supprime tous les matchs marqués `is_mock: true`. Renvoie le nombre supprimé.
 * Refuse s'il reste des paris en attente sur ces matchs : leurs mises ne seraient
 * jamais remboursées (RG-A03), et seul le serveur peut créditer d'autres joueurs.
 */
export async function clearMockMatches(admin: { uid: string; name: string }): Promise<number> {
    assertDev();
    const pendingBets = await countPendingMockBets();
    if (pendingBets > 0) {
        throw new Error(`${pendingBets} pari(s) en attente sur des matchs de test : suppression bloquée pour ne pas perdre les mises.`);
    }
    const isMock = where('is_mock', '==', true);
    const [snapshot, events] = await Promise.all([getDocs(query(matchesRef(), isMock)), getDocs(query(eventsRef(), isMock))]);
    const batch = writeBatch(db);
    [...snapshot.docs, ...events.docs].forEach((d) => batch.delete(d.ref));
    await batch.commit();
    await logAdminAction(admin, 'CLEAR_MOCK_MATCHES', { count: snapshot.size });
    return snapshot.size;
}

// RG-G01 : toute action admin est journalisée
async function logAdminAction(admin: { uid: string; name: string }, action: string, diff: Record<string, unknown>) {
    try {
        await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'admin_logs'), {
            adminId: admin.uid,
            adminName: admin.name,
            action,
            targetId: 'matches',
            diff,
            timestamp: serverTimestamp(),
        });
    } catch (err) {
        console.error('[Admin] Error logging action:', err);
    }
}
