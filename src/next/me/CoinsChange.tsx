import React from 'react';
import { useTranslation } from 'react-i18next';
import { coinsChange } from '../../features/match/bet';
import { intlLocale } from '../../i18n';
import type { Prediction } from '../../types/types';

/** Pièces gagnées ou perdues par un pronostic résolu : « +175 », « −100 », ou « Remboursé ». */
export const CoinsChange: React.FC<{ prediction: Prediction }> = ({ prediction }) => {
    const { t, i18n } = useTranslation();
    if (prediction.status === 'VOID') return <span className="text-sm text-muted">{t('bet.refunded')}</span>;
    const change = coinsChange(prediction);
    return (
        <bdi dir="ltr" className={`shrink-0 font-display text-lg font-bold tabular-nums ${change < 0 ? 'text-live' : 'text-accent'}`}>
            {change < 0 ? '−' : '+'}{new Intl.NumberFormat(intlLocale(i18n.language)).format(Math.abs(change))}
        </bdi>
    );
};
