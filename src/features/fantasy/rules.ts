import type { PlayerPosition } from '../../types/types';

/**
 * Barème affiché sur la page des règles. Le serveur (functions/src/fantasyScoring.ts) fait foi :
 * functions/test/unit/fantasyRules.test.ts compare chaque valeur à ce qu'il calcule vraiment.
 */
export const SCORING = {
    /** A joué, mais moins que `fullMatchMinutes`. */
    shortPresence: 1,
    fullPresence: 2,
    fullMatchMinutes: 60,
    goal: { FWD: 4, MID: 5, DEF: 6, GK: 6 } satisfies Record<PlayerPosition, number>,
    assist: 3,
    /** Défenseur ou gardien, `fullMatchMinutes` jouées, aucun but encaissé. */
    cleanSheet: 4,
    /** Défenseur ou gardien : `concededPenalty` tous les `concededEvery` buts encaissés. */
    concededEvery: 2,
    concededPenalty: -1,
    yellow: -1,
    red: -3,
    captainFactor: 2,
} as const;

/** Pièces et XP gagnés pour chaque point de l'équipe, à la fin de la journée. */
export const COINS_PER_POINT = 10;
export const XP_PER_POINT = 5;
