import { collection, doc, getDocs, query, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import type { PlayerPosition } from '../../types/types';
import { isMockEnvironment, logAdminAction } from '../../utils/seedMockMatches';
import type { Gameweek } from './types';

/**
 * Données de test Fantazia : un marché, une journée et des statistiques, à part de la vraie saison.
 * Tout porte `is_mock` et reste masqué hors dev.
 */

type Admin = { uid: string; name: string };

const FIRST_NUMBER = 15;
const OPEN_MS = (2 * 24 + 2) * 60 * 60 * 1000;

/** Joueurs inventés, dans les clubs des matchs de test. */
const PLAYERS: [name: string, club: string, position: PlayerPosition][] = [
    ['A. Alami', 'MAS Fès', 'GK'], ['F. Kabbaj', 'Raja CA', 'GK'], ['Y. Slimani', 'RS Berkane', 'GK'],
    ['H. Bennis', 'RS Berkane', 'DEF'], ['M. Tazi', 'Wydad AC', 'DEF'], ['R. Idrissi', 'AS FAR', 'DEF'], ['N. Saadi', 'Raja CA', 'DEF'],
    ['B. Lahlou', 'FUS Rabat', 'DEF'], ['S. Amrani', 'MAS Fès', 'DEF'], ['K. Filali', 'Wydad AC', 'DEF'],
    ['A. Naciri', 'Raja CA', 'MID'], ['O. Rami', 'Wydad AC', 'MID'], ['Y. Fassi', 'MAS Fès', 'MID'], ['J. Mansouri', 'RS Berkane', 'MID'],
    ['I. Sabri', 'AS FAR', 'MID'], ['M. Toumi', 'FUS Rabat', 'MID'], ['H. Jabri', 'Raja CA', 'MID'],
    ['S. Haddad', 'Raja CA', 'FWD'], ['Z. Zaki', 'AS FAR', 'FWD'], ['K. Berrada', 'Wydad AC', 'FWD'], ['T. Chraibi', 'FUS Rabat', 'FWD'],
    ['D. Ouazzani', 'RS Berkane', 'FWD'], ['L. Sefrioui', 'MAS Fès', 'FWD'],
];
const playerId = (index: number) => `mock_player_${index + 1}`;

const gameweeksRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'gameweeks');
const mockMarketRef = () => doc(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy', 'players_mock');
const scoresRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy_scores');
const myRef = (uid: string, name: string) => collection(db, 'artifacts', APP_ID, 'users', uid, name);
const rankingsRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy_rankings');
const isMock = where('is_mock', '==', true);

const assertDev = () => {
    if (!isMockEnvironment()) throw new Error('Les données de test ne sont disponibles que sur localhost.');
};

/** Prix de test : un poste offensif coûte plus cher, avec quelques écarts. */
const mockPrice = (index: number, position: PlayerPosition) => ({ GK: 4.5, DEF: 4.5, MID: 6, FWD: 7.5 }[position] + (index % 4) * 0.5);

/** Met les joueurs de test au marché et ouvre la journée suivante. */
export const openMockGameweek = async (admin: Admin, gameweeks: Gameweek[]) => {
    assertDev();
    const number = Math.max(FIRST_NUMBER - 1, ...gameweeks.map((g) => g.number)) + 1;
    const batch = writeBatch(db);
    batch.set(mockMarketRef(), {
        players: Object.fromEntries(PLAYERS.map(([name, club, position], index) => [playerId(index), { name, club, position, price: mockPrice(index, position) }])),
    });
    batch.set(doc(gameweeksRef(), `mock_${number}`), { is_mock: true, number, status: 'OPEN', deadline_at: Date.now() + OPEN_MS });
    await batch.commit();
    await logAdminAction(admin, 'OPEN_MOCK_GAMEWEEK', { number }, `mock_${number}`);
};

export const lockMockGameweek = async (admin: Admin, gameweek: Gameweek) => {
    assertDev();
    await updateDoc(doc(gameweeksRef(), gameweek.id), { status: 'LIVE', deadline_at: Date.now() });
    await logAdminAction(admin, 'LOCK_MOCK_GAMEWEEK', {}, gameweek.id);
};

/** Écrit des statistiques au hasard, cohérentes par club, puis termine la journée. */
export const finishMockGameweek = async (admin: Admin, gameweek: Gameweek) => {
    assertDev();
    const chance = (p: number) => Number(Math.random() < p);
    const conceded = new Map(PLAYERS.map(([, club]) => [club, Math.floor(Math.random() * 4)]));
    const batch = writeBatch(db);
    PLAYERS.forEach(([, club, position], index) => {
        const minutes = Math.random() < 0.15 ? 0 : Math.random() < 0.2 ? 30 : 90;
        const attack = { GK: 0, DEF: 0.08, MID: 0.2, FWD: 0.4 }[position];
        batch.set(doc(gameweeksRef(), gameweek.id, 'stats', playerId(index)), {
            minutes,
            goals: minutes && chance(attack) + chance(attack / 2),
            assists: minutes && chance(attack),
            yellow: minutes && chance(0.15),
            red: minutes && chance(0.03),
            conceded: conceded.get(club)!,
        });
    });
    batch.update(doc(gameweeksRef(), gameweek.id), { status: 'FINISHED' });
    await batch.commit();
    await logAdminAction(admin, 'FINISH_MOCK_GAMEWEEK', {}, gameweek.id);
};

/** Supprime les journées de test et ce que l'admin a en test. */
export const clearMockFantasy = async (admin: Admin, gameweeks: Gameweek[]) => {
    assertDev();
    const lists = await Promise.all([
        ...gameweeks.map((g) => getDocs(collection(gameweeksRef(), g.id, 'stats'))),
        getDocs(query(gameweeksRef(), isMock)),
        getDocs(query(myRef(admin.uid, 'cards'), isMock)),
        getDocs(query(myRef(admin.uid, 'lineups'), isMock)),
        getDocs(query(myRef(admin.uid, 'fantasy_teams'), isMock)),
        getDocs(query(scoresRef(), isMock)),
        getDocs(query(rankingsRef(), where('season', '==', 'mock'))),
    ]);
    const batch = writeBatch(db);
    lists.flatMap((list) => list.docs).forEach((d) => batch.delete(d.ref));
    batch.delete(mockMarketRef());
    await batch.commit();
    await logAdminAction(admin, 'CLEAR_MOCK_FANTASY', {}, 'gameweeks');
};
