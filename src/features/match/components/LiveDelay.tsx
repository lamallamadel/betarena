import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DataStaleness } from '../../../types/types';
import { isInPlay } from '../status';
import type { Match } from '../types';

/** Prévenir seulement quand un match en direct n'est plus à jour. */
export const LiveDelay: React.FC<{ matches: Match[]; staleness: DataStaleness; className?: string }> = ({ matches, staleness, className = 'border-b border-line bg-surface px-4 py-2.5' }) => {
    const { t } = useTranslation();
    const minutes = Math.round(staleness.minutesSinceUpdate ?? 0);
    if (staleness.isFresh || minutes < 1 || !matches.some((m) => isInPlay(m.status))) return null;
    const delay = minutes < 60 ? t('home.minutes', { value: minutes }) : t('home.hours', { value: Math.floor(minutes / 60) });
    return <p role="status" className={`text-sm text-gold ${className}`}>{t('home.liveDelay', { delay })}</p>;
};
