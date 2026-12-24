import { useEffect, useState } from 'react';
import { onSnapshot, query, where } from 'firebase/firestore';
import { isCurrentSeason, readStandings, standingsRef } from '../standingsSource';
import type { LeagueStandings } from '../types';

/** Classement d'une compétition, en temps réel. `null` : pas encore disponible. */
export const useStandings = (leagueId: number | undefined): { data: LeagueStandings | null; loading: boolean } => {
    const [state, setState] = useState<{ leagueId: number; data: LeagueStandings | null } | null>(null);

    useEffect(() => {
        if (leagueId === undefined) return;
        return onSnapshot(
            query(standingsRef(), where('league_id', '==', leagueId)),
            (snapshot) => setState({ leagueId, data: readStandings(snapshot).find(isCurrentSeason) ?? null }),
            (error) => {
                console.error('Error fetching standings:', error);
                setState({ leagueId, data: null });
            }
        );
    }, [leagueId]);

    const isCurrent = state !== null && state.leagueId === leagueId;
    return { data: isCurrent ? state.data : null, loading: leagueId !== undefined && !isCurrent };
};
