import type { TFunction } from 'i18next';

const MINUTE = 60_000;
const DAY_MINUTES = 24 * 60;

/** Temps restant : jours et heures, puis heures et minutes le dernier jour. */
export const countdown = (t: TFunction, ms: number) => {
    const minutes = Math.max(0, Math.ceil(ms / MINUTE));
    return minutes >= DAY_MINUTES
        ? t('fantasy.days', { d: Math.floor(minutes / DAY_MINUTES), h: Math.floor((minutes % DAY_MINUTES) / 60) })
        : t('fantasy.hours', { h: Math.floor(minutes / 60), m: minutes % 60 });
};
