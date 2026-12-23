import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { MatchEvent } from '../types';

const GOAL_DISPLAY_MS = 6000;

/** Événements du match, du plus récent au plus ancien, et le but qui vient d'être marqué. */
export const useMatchEvents = (matchId: string) => {
    const [events, setEvents] = useState<MatchEvent[]>([]);
    const [newGoal, setNewGoal] = useState<MatchEvent | null>(null);

    useEffect(() => {
        let isFirstLoad = true;
        let timer: number | undefined;

        const unsubscribe = onSnapshot(
            query(collection(db, 'artifacts', APP_ID, 'public', 'data', 'match_events'), where('match_id', '==', matchId)),
            (snapshot) => {
                setEvents(snapshot.docs
                    .map((d) => ({ ...d.data(), id: d.id }) as MatchEvent)
                    .sort((a, b) => b.minute - a.minute || (b.timestamp ?? 0) - (a.timestamp ?? 0)));

                // Au premier chargement, les buts sont déjà connus : pas d'annonce
                const goal = isFirstLoad ? undefined : snapshot.docChanges()
                    .filter((change) => change.type === 'added')
                    .map((change) => ({ ...change.doc.data(), id: change.doc.id }) as MatchEvent)
                    .find((event) => event.type === 'GOAL' && !event.is_cancelled);
                isFirstLoad = false;
                if (goal) {
                    setNewGoal(goal);
                    window.clearTimeout(timer);
                    timer = window.setTimeout(() => setNewGoal(null), GOAL_DISPLAY_MS);
                }
            },
            (error) => console.error('Error listening to match events:', error)
        );

        return () => { unsubscribe(); window.clearTimeout(timer); };
    }, [matchId]);

    return { events, newGoal };
};
