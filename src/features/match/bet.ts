import type { Prediction } from '../../types/types';
import type { Match } from './types';

/** Règles de la mise. Mêmes valeurs que functions/src/economy.ts : c'est le serveur qui décide. */
export const QUICK_STAKES = [50, 100, 200, 500];
export const MIN_STAKE = 10;
export const MAX_STAKE = 10000;
export const DEFAULT_STAKE = 100;
/** Le score exact rapporte 3,5 fois la mise (FIXED_GAIN_PER_100 côté serveur). */
export const EXACT_SCORE_MULTIPLIER = 3.5;

export const isValidStake = (stake: number) => Number.isInteger(stake) && stake >= MIN_STAKE && stake <= MAX_STAKE;

/** Ce que le serveur paiera si le pronostic est juste : la mise fois la cote, arrondie à la pièce inférieure. */
export const possibleGain = (stake: number, multiplier: number) => Math.floor(stake * multiplier);

/** Gain promis pour un pronostic déjà enregistré : celui que le serveur a écrit, sinon le même calcul. */
export const promisedGain = ({ potentialGain, amount, odd, type }: Pick<Prediction, 'potentialGain' | 'amount' | 'odd' | 'type'>) =>
    potentialGain ?? possibleGain(amount, odd || (type === 'EXACT_SCORE' ? EXACT_SCORE_MULTIPLIER : 2));

/** Le pronostic est-il juste avec ce score ? Vainqueur : 1, N ou 2 ; score exact : « 2-1 », domicile d'abord. */
export const holdsWith = ({ type, selection }: Pick<Prediction, 'type' | 'selection'>, { h, a }: Match['score']) =>
    type === '1N2' ? selection === (h > a ? '1' : h < a ? '2' : 'N') : selection === `${h}-${a}`;

/** Pièces reçues ou perdues une fois le match joué : le gain versé, la mise perdue, ou rien si elle est remboursée. */
export const coinsChange = ({ status, gain, amount }: Pick<Prediction, 'status' | 'gain' | 'amount'>) =>
    status === 'WON' ? gain ?? 0 : status === 'LOST' ? -amount : 0;
