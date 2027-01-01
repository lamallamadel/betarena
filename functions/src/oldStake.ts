/** Plafond des mises d'avant la gratuité : au-delà, le montant n'est pas crédible. */
const MAX_OLD_STAKE = 10000;

/** Mise à rendre au joueur. 0 pour les pronostics actuels, qui sont gratuits. */
export const oldStakeOf = (prediction?: { amount?: unknown } | null) =>
    Math.min(Math.max(Number(prediction?.amount) || 0, 0), MAX_OLD_STAKE);
