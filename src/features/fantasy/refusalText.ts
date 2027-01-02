import type { TFunction } from 'i18next';
import { formatPrice } from './prices';
import { MAX_PER_CLUB, SQUAD, type Refusal } from './team';

/** Raison d'un refus, en toutes lettres : « Il te manque 1,5 ». */
export const refusalText = (t: TFunction, refusal: Refusal) => {
    if (refusal.reason === 'position') return t(`fantasy.refusal.${refusal.position}`, { count: SQUAD[refusal.position] });
    if (refusal.reason === 'club') return t('fantasy.refusal.club', { count: MAX_PER_CLUB, club: refusal.club });
    return t('fantasy.refusal.budget', { missing: formatPrice(refusal.missing) });
};
