import { useEffect } from 'react';
import { collection, limit, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import { useLiveList } from '../../../hooks/useLiveList';
import type { Gameweek } from '../types';

const STORAGE_KEY = 'betarena_has_gameweek';

/** Une journée Fantazia est ouverte ou en cours. La dernière réponse évite que le menu bouge au chargement. */
export const useHasGameweek = (): boolean => {
    const gameweeks = useLiveList<Gameweek>('gameweeks/actives', () =>
        query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'gameweeks'), where('status', 'in', ['OPEN', 'LIVE']), limit(20)));
    const hasGameweek = gameweeks ? gameweeks.length > 0 : localStorage.getItem(STORAGE_KEY) === 'true';
    useEffect(() => {
        if (gameweeks) localStorage.setItem(STORAGE_KEY, String(gameweeks.length > 0));
    }, [gameweeks]);
    return hasGameweek;
};
