import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, APP_ID, functions } from '../../../config/firebase';
import type { Prediction, PredictionType } from '../../../types/types';

/** Pronostics du joueur sur un match. Gratuits : règles, récompense et fermeture sont tenues par le serveur. */
export const useBetting = (userId: string | undefined, matchId: string) => {
    const [predictions, setPredictions] = useState<Prediction[]>([]);

    useEffect(() => {
        if (!userId) return;
        return onSnapshot(collection(db, 'artifacts', APP_ID, 'users', userId, 'predictions'), (snapshot) => {
            setPredictions(snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as Prediction).filter((p) => p.matchId === matchId));
        }, (error) => console.error('Error fetching predictions:', error));
    }, [userId, matchId]);

    const placeBet = async (type: PredictionType, selection: string) => {
        await httpsCallable(functions, 'placeBet')({ matchId, type, selection });
    };

    return { predictions, placeBet };
};
