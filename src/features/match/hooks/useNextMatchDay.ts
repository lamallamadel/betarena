import { useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { Match } from '../../../types/types';
import { dayKey } from '../../../utils/dates';
import { isMockEnvironment } from '../../../utils/seedMockMatches';

/** Assez pour passer les matchs de test, masqués hors dev mais présents dans la même base. */
const MAX_READS = 100;

/**
 * Premier jour avec des matchs après `day` (YYYY-MM-DD), jamais avant aujourd'hui.
 * `undefined` pendant la recherche, `null` s'il n'y en a aucun. Ne lit rien si `enabled` est faux.
 */
export const useNextMatchDay = (day: string, enabled: boolean): string | null | undefined => {
    const [found, setFound] = useState<{ after: string; day: string | null } | null>(null);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        const from = new Date(`${day}T00:00:00`);
        from.setDate(from.getDate() + 1);
        const today = new Date(`${dayKey(new Date())}T00:00:00`);
        getDocs(query(
            collection(db, 'artifacts', APP_ID, 'public', 'data', 'matches'),
            where('kickoff_at', '>=', from > today ? from : today),
            orderBy('kickoff_at', 'asc'),
            limit(MAX_READS),
        )).then((snapshot) => {
            const next = snapshot.docs.map((d) => d.data() as Match & { is_mock?: boolean }).find((m) => !m.is_mock || isMockEnvironment());
            const kickoff = next?.kickoff_at?.toDate?.();
            if (!cancelled) setFound({ after: day, day: kickoff ? dayKey(kickoff) : null });
        }).catch((error) => {
            console.error('Error finding the next match day:', error);
            if (!cancelled) setFound({ after: day, day: null });
        });
        return () => { cancelled = true; };
    }, [day, enabled]);

    return enabled && found?.after === day ? found.day : undefined;
};
