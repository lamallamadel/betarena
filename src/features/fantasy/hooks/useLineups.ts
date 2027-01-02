import { collection, limit, orderBy, query } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import { useLiveList } from '../../../hooks/useLiveList';
import type { Lineup } from '../types';

const MAX_LINEUPS = 40;

/** Équipes figées de l'utilisateur, de la plus récente à la plus ancienne ; null pendant le chargement. */
export const useLineups = (userId: string) => useLiveList<Lineup>(`lineups/${userId}`, () =>
    query(collection(db, 'artifacts', APP_ID, 'users', userId, 'lineups'), orderBy('gameweek_number', 'desc'), limit(MAX_LINEUPS)));
