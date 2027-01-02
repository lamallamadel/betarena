import { useEffect, useState } from 'react';
import { onSnapshot, type Query } from 'firebase/firestore';
import { isMockEnvironment } from '../utils/seedMockMatches';

/**
 * Écoute une liste ; les données de test sont masquées hors dev. null tant que rien n'est arrivé.
 * `key` doit décrire entièrement la requête construite par `build`.
 */
export const useLiveList = <T,>(key: string, build: () => Query): T[] | null => {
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    ), [key]);
    return state?.key === key ? state.items : null;
};
