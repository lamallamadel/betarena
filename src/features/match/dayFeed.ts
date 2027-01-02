import { MAIN_COMPETITION } from '../competition/competitions';
import { is1N2Open, isInPlay } from './status';
import type { Match } from './types';

export const addDays = (date: Date, days: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
};

/** Jour de l'adresse (`?jour=2026-05-17`), ou null s'il est absent ou mal écrit. */
export const parseDay = (value: string | null) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
};

/** Match à la une : en direct d'abord, sinon le prochain ; Botola en priorité. */
export const pickFeatured = (matches: Match[]) => {
    const candidates = matches.filter((m) => isInPlay(m.status));
    const pool = candidates.length > 0 ? candidates : matches.filter((m) => is1N2Open(m));
    return pool.find((m) => m.competition === MAIN_COMPETITION.name) ?? pool[0];
};

/** À pronostiquer d'abord, puis en cours, puis fermés ; l'ordre des heures est gardé. */
export const rowOrder = (match: Match) => (is1N2Open(match) ? 0 : isInPlay(match.status) ? 1 : 2);
