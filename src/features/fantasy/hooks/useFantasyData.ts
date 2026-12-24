import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, type Query } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { Card } from '../../../types/types';
import { isMockEnvironment } from '../../../utils/seedMockMatches';
import type { Gameweek, Lineup } from '../types';

/** Journées lues : assez pour trouver celle en cours et la suivante, même avec des journées de test. */
const MAX_GAMEWEEKS = 30;
const MAX_LINEUPS = 20;

const NOTHING: never[] = [];

/** Écoute une liste ; les données de test sont masquées hors dev. null tant que rien n'est arrivé. */
const useList = <T,>(key: string, build: () => Query): T[] | null => {
    const [state, setState] = useState<{ key: string; items: T[] } | null>(null);
    useEffect(() => onSnapshot(
        build(),
        (snapshot) => setState({
            key,
            items: snapshot.docs.filter((d) => !d.data().is_mock || isMockEnvironment()).map((d) => ({ ...d.data(), id: d.id }) as T),
        }),
        (error) => {
            console.error(`Error fetching ${key}:`, error);
            setState({ key, items: [] });
        }
        // `key` décrit entièrement la requête
        // eslint-disable-next-line react-hooks/exhaustive-deps
    ), [key]);
    return state?.key === key ? state.items : null;
};

/** Journées, équipes (de la plus récente à la plus ancienne) et cartes du joueur, en temps réel. */
export const useFantasyData = (userId: string) => {
    const user = (name: string) => collection(db, 'artifacts', APP_ID, 'users', userId, name);
    const gameweeks = useList<Gameweek>('gameweeks', () =>
        query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'gameweeks'), orderBy('number', 'desc'), limit(MAX_GAMEWEEKS)));
    // Les équipes d'avant saveLineup n'ont pas de gameweek_number : elles sont ignorées
    const lineups = useList<Lineup>(`lineups/${userId}`, () => query(user('lineups'), orderBy('gameweek_number', 'desc'), limit(MAX_LINEUPS)));
    const cards = useList<Card>(`cards/${userId}`, () => query(user('cards')));
    return {
        gameweeks: gameweeks ?? NOTHING, lineups: lineups ?? NOTHING, cards: cards ?? NOTHING,
        loading: !gameweeks || !lineups || !cards,
    };
};
