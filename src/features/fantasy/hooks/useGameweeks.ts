import { collection, limit, orderBy, query } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import { useLiveList } from '../../../hooks/useLiveList';
import { isMockEnvironment } from '../../../utils/seedMockMatches';
import type { Gameweek } from '../types';
import { useNow } from './useNow';

/** Assez pour trouver la journée en cours et la suivante, même avec des journées de test. */
const MAX_GAMEWEEKS = 30;

/** Journée en cours et journée ouverte. Après l'heure limite, une journée est en cours même si le serveur n'a pas encore changé son statut. */
export const useGameweeks = () => {
    const now = useNow();
    const all = useLiveList<Gameweek>('gameweeks', () =>
        query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'gameweeks'), orderBy('number', 'desc'), limit(MAX_GAMEWEEKS)));
    const gameweeks = all && all.filter((g) => !g.is_mock || isMockEnvironment());
    const isOpen = (g: Gameweek) => g.status === 'OPEN' && g.deadline_at > now;
    const live = gameweeks?.find((g) => g.status !== 'FINISHED' && !isOpen(g));
    const next = gameweeks?.filter(isOpen).at(-1);
    // `reference` : la journée qui donne la saison, même quand aucune n'est ouverte
    // Les journées de test ont leurs propres joueurs et leur propre équipe
    const reference = live ?? next ?? gameweeks?.[0];
    return { now, live, next, reference, isMock: Boolean((live ?? next)?.is_mock), loading: gameweeks === null };
};
