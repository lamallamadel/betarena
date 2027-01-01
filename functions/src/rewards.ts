/**
 * Récompenses en pièces. Jouer est gratuit : rien n'est misé, rien n'est perdu.
 * Fichier identique dans functions/src et src/utils (vérifié par les tests).
 */
export const PREDICTION_REWARD = { '1N2': 50, EXACT_SCORE: 200, PENALTY_MISS: 100 } as const;

/** Blitz : pièces du premier, du deuxième et du troisième. */
export const BLITZ_REWARDS: readonly number[] = [500, 250, 100];
