import { collection, limit, orderBy, query } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import { useLiveList } from '../../../hooks/useLiveList';
import type { Card } from '../../../types/types';
import type { Gameweek, Lineup } from '../types';

/** Journées lues : assez pour trouver celle en cours et la suivante, même avec des journées de test. */
const MAX_GAMEWEEKS = 30;
const MAX_LINEUPS = 20;

const NOTHING: never[] = [];

/** Journées, équipes (de la plus récente à la plus ancienne) et cartes du joueur, en temps réel. */
export const useFantasyData = (userId: string) => {
    const user = (name: string) => collection(db, 'artifacts', APP_ID, 'users', userId, name);
    const gameweeks = useLiveList<Gameweek>('gameweeks', () =>
        query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'gameweeks'), orderBy('number', 'desc'), limit(MAX_GAMEWEEKS)));
    // Les équipes d'avant saveLineup n'ont pas de gameweek_number : elles sont ignorées
    const lineups = useLiveList<Lineup>(`lineups/${userId}`, () => query(user('lineups'), orderBy('gameweek_number', 'desc'), limit(MAX_LINEUPS)));
    const cards = useLiveList<Card>(`cards/${userId}`, () => query(user('cards')));
    return {
        gameweeks: gameweeks ?? NOTHING, lineups: lineups ?? NOTHING, cards: cards ?? NOTHING,
        loading: !gameweeks || !lineups || !cards,
    };
};
