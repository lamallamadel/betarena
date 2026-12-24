import { collection, doc, getDocs, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import type { BlitzTournament } from '../../types/types';
import { isMockEnvironment, logAdminAction } from '../../utils/seedMockMatches';

/** Tournoi Blitz de test (dev). Tout porte `is_mock` : masqué hors dev. */

type Admin = { uid: string; name: string };

const OPEN_MS = 2 * 60 * 60 * 1000;
/** Joueurs p1 à p21 du tirage (functions/src/blitz.ts). */
const DRAFT_PLAYERS = 21;

const tournamentsRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'blitz_tournaments');

const assertDev = () => {
    if (!isMockEnvironment()) throw new Error('Les données de test ne sont disponibles que sur localhost.');
};

export const openMockBlitz = async (admin: Admin) => {
    assertDev();
    const id = `mock_${Date.now()}`;
    await setDoc(doc(tournamentsRef(), id), {
        is_mock: true, name: 'Blitz de test', status: 'OPEN', start_time: Date.now() + OPEN_MS,
        entry_fee: 100, rake_percent: 10, prize_pool: 0, participant_count: 0,
    });
    await logAdminAction(admin, 'OPEN_MOCK_BLITZ', {}, id);
};

export const startMockBlitz = async (admin: Admin, { id }: BlitzTournament) => {
    assertDev();
    await updateDoc(doc(tournamentsRef(), id), { status: 'LIVE', start_time: Date.now() });
    await logAdminAction(admin, 'START_MOCK_BLITZ', {}, id);
};

/** Écrit des statistiques au hasard, puis termine le tournoi : le serveur classe et paie. */
export const finishMockBlitz = async (admin: Admin, { id }: BlitzTournament) => {
    assertDev();
    const chance = (p: number) => Number(Math.random() < p);
    const batch = writeBatch(db);
    for (let n = 1; n <= DRAFT_PLAYERS; n++) {
        batch.set(doc(tournamentsRef(), id, 'stats', `p${n}`), {
            minutes: 90, goals: chance(0.3) + chance(0.1), assists: chance(0.25), yellow: chance(0.15), red: chance(0.03), conceded: Math.floor(Math.random() * 4),
        });
    }
    batch.update(doc(tournamentsRef(), id), { status: 'COMPLETED' });
    await batch.commit();
    await logAdminAction(admin, 'FINISH_MOCK_BLITZ', {}, id);
};

/** Supprime les tournois de test et les inscriptions de l'admin. */
export const clearMockBlitz = async (admin: Admin, tournaments: BlitzTournament[]) => {
    assertDev();
    const isMock = where('is_mock', '==', true);
    const lists = await Promise.all([
        ...tournaments.flatMap(({ id }) => ['stats', 'leaderboard'].map((name) => getDocs(collection(tournamentsRef(), id, name)))),
        getDocs(query(tournamentsRef(), isMock)),
        getDocs(query(collection(db, 'artifacts', APP_ID, 'users', admin.uid, 'blitz_entries'), isMock)),
    ]);
    const batch = writeBatch(db);
    lists.flatMap((list) => list.docs).forEach((d) => batch.delete(d.ref));
    await batch.commit();
    await logAdminAction(admin, 'CLEAR_MOCK_BLITZ', {}, 'blitz_tournaments');
};
