import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import { isMockEnvironment } from '../../../utils/seedMockMatches';
import type { Match } from '../../match';

/** Une journée se joue du jour limite aux jours suivants (du vendredi au lundi). */
const GAMEWEEK_DAYS = 4;

/** Matchs des clubs donnés pendant une journée Fantazia. */
export const useClubMatches = (deadline: number, clubs: string[]): Match[] => {
    const [matches, setMatches] = useState<Match[]>([]);

    useEffect(() => {
        const start = new Date(deadline);
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + GAMEWEEK_DAYS);
        return onSnapshot(
            query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'matches'), where('kickoff_at', '>=', start), where('kickoff_at', '<', end), orderBy('kickoff_at', 'asc')),
            (snapshot) => setMatches(snapshot.docs
                .filter((d) => !d.data().is_mock || isMockEnvironment())
                .map((d) => ({ ...d.data(), id: d.id }) as Match)),
            (error) => console.error('Error fetching gameweek matches:', error)
        );
    }, [deadline]);

    return matches.filter((m) => clubs.includes(m.home) || clubs.includes(m.away));
};
