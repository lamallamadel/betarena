import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { Prediction } from '../../../types/types';

/** Pronostics du joueur, groupés par match. */
export const useMyPredictions = (userId: string) => {
    const [byMatch, setByMatch] = useState<Record<string, Prediction[]>>({});

    useEffect(() => onSnapshot(
        collection(db, 'artifacts', APP_ID, 'users', userId, 'predictions'),
        (snapshot) => {
            const next: Record<string, Prediction[]> = {};
            snapshot.forEach((d) => {
                const prediction = { ...d.data(), id: d.id } as Prediction;
                (next[prediction.matchId] ??= []).push(prediction);
            });
            setByMatch(next);
        },
        (error) => console.error('Error listening to predictions:', error)
    ), [userId]);

    return byMatch;
};
