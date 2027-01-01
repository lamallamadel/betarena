import { createContext, useContext } from 'react';
import { usesEmulators } from '../config/firebase';
import type { Environment, FeatureFlagsConfig } from '../types/types';

/** Où tourne l'app, d'après son adresse. Décide de l'affichage des données de test. */
export const getEnvironment = (): Environment => {
    const hostname = window.location.hostname;

    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'dev';
    }

    if (hostname.includes('staging') || hostname.includes('preview')) {
        return 'staging';
    }

    return 'prod';
};

/**
 * Réglages lus par cette app, les mêmes que le serveur auquel elle parle (functions/src/flags.ts) :
 * « dev » sur les émulateurs, « prod » en local sur le projet partagé.
 */
export const flagsEnvironment = (): Environment => {
    if (usesEmulators) return 'dev';
    return getEnvironment() === 'staging' ? 'staging' : 'prod';
};

export interface FeatureFlagsValue {
    flags: FeatureFlagsConfig;
    /** Réglages pas encore reçus : ne pas montrer un module qui est peut-être en pause. */
    loading: boolean;
}

export const FeatureFlagsContext = createContext<FeatureFlagsValue | null>(null);

/** Interrupteurs en direct. À lire avec les fonctions de src/utils/flagRules.ts. */
export const useFeatureFlags = () => {
    const value = useContext(FeatureFlagsContext);
    if (!value) throw new Error('useFeatureFlags doit être utilisé dans <FeatureFlagsProvider>');
    return value;
};
