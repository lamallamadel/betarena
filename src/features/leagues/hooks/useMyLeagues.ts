import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { League } from '../types';

/** Ligues privées du joueur, membres et points compris, en temps réel. */
export const useMyLeagues = (userId: string): { leagues: League[]; loading: boolean } => {
    const [leagues, setLeagues] = useState<League[] | null>(null);

    useEffect(() => onSnapshot(
        query(collection(db, 'artifacts', APP_ID, 'private_leagues'), where('memberIds', 'array-contains', userId)),
        (snapshot) => setLeagues(snapshot.docs
            .map((d) => ({ ...d.data(), id: d.id }) as League)
            .sort((a, b) => a.name.localeCompare(b.name))),
        (error) => {
            console.error('Error fetching leagues:', error);
            setLeagues([]);
        }
    ), [userId]);

    return { leagues: leagues ?? [], loading: leagues === null };
};
