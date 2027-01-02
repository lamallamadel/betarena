import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Prediction } from '../../../types/types';
import type { Match } from '../types';

/** Choix du joueur en clair : équipe, nul, ou score dans le sens de lecture (domicile d'abord). */
export const PredictionLabel: React.FC<{ match: Pick<Match, 'home' | 'away'>; prediction: Prediction }> = ({ match, prediction }) => {
    const { t } = useTranslation();
    switch (prediction.selection) {
        case '1': return <bdi>{match.home}</bdi>;
        case '2': return <bdi>{match.away}</bdi>;
        case 'N': return <>{t('match.draw')}</>;
        // Les espaces laissent l'arabe inverser le score, comme dans le grand score
        default: return <>{prediction.selection.replace('-', ' - ')}</>;
    }
};
