import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { Match } from '../../../types/types';
import { isMockEnvironment } from '../../../utils/seedMockMatches';

type MatchState = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; match: Match };

/** Match lu par son identifiant, pour qu'un lien direct vers /match/:id fonctionne. */
export const useMatchById = (matchId: string): MatchState => {
    const [state, setState] = useState<MatchState>({ status: 'loading' });

    useEffect(() => onSnapshot(
        doc(db, 'artifacts', APP_ID, 'public', 'data', 'matches', matchId),
        (snap) => {
            const data = snap.data();
            // Matchs de test : invisibles hors dev, comme dans useMatchFeed
            setState(data && (!data.is_mock || isMockEnvironment())
                ? { status: 'ready', match: { ...data, id: snap.id } as Match }
                : { status: 'missing' });
        },
        (error) => {
            console.error('Error fetching match:', error);
            setState({ status: 'missing' });
        }
    ), [matchId]);

    return state;
};
