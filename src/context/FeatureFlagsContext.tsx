import React, { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { APP_ID, db } from '../config/firebase';
import { FeatureFlagsContext, flagsEnvironment } from '../hooks/useFeatureFlags';
import { DEFAULT_FLAGS, resolveFlags } from '../utils/flagRules';
import { useAuth } from './AuthContext';

/** Un seul abonnement aux interrupteurs pour toute l'app. */
export const FeatureFlagsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [flags, setFlags] = useState(DEFAULT_FLAGS);
    const [loading, setLoading] = useState(true);
    // Lecture réservée aux connectés : avant la connexion elle serait refusée, sans nouvel essai
    const uid = useAuth().user?.uid;

    useEffect(() => {
        if (!uid) return;
        return onSnapshot(
            doc(db, 'artifacts', APP_ID, 'config', 'feature_flags', 'environments', flagsEnvironment()),
            (snapshot) => {
                setFlags(resolveFlags(snapshot.data()?.flags));
                setLoading(false);
            },
            (error) => {
                // Réglages illisibles : l'app reste ouverte, le serveur refuse lui-même les modules en pause
                console.error('[FeatureFlags] Error fetching flags:', error);
                setLoading(false);
            }
        );
    }, [uid]);

    const value = useMemo(() => ({ flags, loading }), [flags, loading]);
    return <FeatureFlagsContext.Provider value={value}>{children}</FeatureFlagsContext.Provider>;
};
