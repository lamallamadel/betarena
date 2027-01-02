import { useEffect, useState } from 'react';
import { and, collection, onSnapshot, or, orderBy, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { Match } from '../../match';
import { isMockEnvironment } from '../../../utils/seedMockMatches';

/** Jours lus avant et après aujourd'hui : une équipe joue bien moins qu'une compétition entière. */
const WINDOW_DAYS = { league: 30, team: 90 } as const;

const NO_MATCHES: Match[] = [];

/** Matchs d'une compétition ou d'une équipe autour d'aujourd'hui, du plus ancien au plus lointain. */
export const useFixtures = (kind: keyof typeof WINDOW_DAYS, id: number | undefined): { matches: Match[]; loading: boolean } => {
    const key = `${kind}_${id}`;
    const [state, setState] = useState<{ key: string; matches: Match[] } | null>(null);

    useEffect(() => {
        if (id === undefined) return;
        const dayFromToday = (days: number) => {
            const date = new Date();
            date.setHours(0, 0, 0, 0);
            date.setDate(date.getDate() + days);
            return date;
        };
        const from = where('kickoff_at', '>=', dayFromToday(-WINDOW_DAYS[kind]));
        const to = where('kickoff_at', '<', dayFromToday(WINDOW_DAYS[kind] + 1));
        const filter = kind === 'league'
            ? and(where('league_id', '==', id), from, to)
            : and(or(where('home_id', '==', id), where('away_id', '==', id)), from, to);

        return onSnapshot(
            query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'matches'), filter, orderBy('kickoff_at', 'asc')),
            (snapshot) => setState({
                key,
                // Matchs de test : invisibles hors dev, comme dans useMatchFeed
                matches: snapshot.docs
                    .filter((d) => !d.data().is_mock || isMockEnvironment())
                    .map((d) => ({ ...d.data(), id: d.id }) as Match),
            }),
            (error) => {
                console.error('Error fetching fixtures:', error);
                setState({ key, matches: [] });
            }
        );
    }, [kind, id, key]);

    const isCurrent = state?.key === key;
    return { matches: isCurrent ? state.matches : NO_MATCHES, loading: id !== undefined && !isCurrent };
};
