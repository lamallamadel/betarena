import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { Match } from '../../../types/types';

/** Matchs lus une seule fois, par identifiant. null : match supprimé ou illisible. */
export const useMatchesByIds = (ids: string[]) => {
    const [matches, setMatches] = useState<Record<string, Match | null>>({});
    const missing = [...new Set(ids)].filter((id) => !(id in matches)).sort().join('\n');

    useEffect(() => {
        if (!missing) return;
        let active = true;
        Promise.all(missing.split('\n').map(async (id) => {
            try {
                const snap = await getDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'matches', id));
                return [id, snap.exists() ? { ...snap.data(), id } as Match : null] as const;
            } catch (error) {
                console.error('Error fetching match:', error);
                return [id, null] as const;
            }
        })).then((loaded) => {
            if (active) setMatches((current) => ({ ...current, ...Object.fromEntries(loaded) }));
        });
        return () => { active = false; };
    }, [missing]);

    return matches;
};
