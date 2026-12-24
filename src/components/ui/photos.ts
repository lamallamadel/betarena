import { MAIN_COMPETITION } from '../../features/competition/competitions';

/**
 * Photos du site. Celles du derby sont sous licence CC BY 2.0 : l'auteur doit rester
 * cité (PhotoCredits). Les autres sont libres de droits.
 */
export const PHOTOS = {
    night: { src: '/images/terrain-nuit.webp', position: 'object-bottom' },
    derby: { src: '/images/derby-tribunes.webp', position: 'object-[50%_35%]' },
    duel: { src: '/images/derby-duel.webp', position: 'object-[50%_25%]' },
    ballLine: { src: '/images/ballon-ligne.webp', position: 'object-center' },
    ballPitch: { src: '/images/ballon-terrain.webp', position: 'object-bottom' },
} as const;

export type Photo = typeof PHOTOS[keyof typeof PHOTOS];

/** Le derby de Casablanca pour la Botola, le terrain de nuit ailleurs. */
export const photoOfLeague = (leagueId: number | null | undefined): Photo =>
    leagueId === MAIN_COMPETITION.id ? PHOTOS.derby : PHOTOS.night;
