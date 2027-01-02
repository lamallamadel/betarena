import type { Card, CardScarcity, PlayerPosition } from '../../types/types';

export const SCARCITIES: CardScarcity[] = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];

export interface CardFilter {
    position: PlayerPosition | '';
    scarcity: CardScarcity | '';
}
export const ALL_CARDS: CardFilter = { position: '', scarcity: '' };

export const matchesFilter = (card: Card, { position, scarcity }: CardFilter) =>
    (!position || card.player.position === position) && (!scarcity || card.scarcity === scarcity);
