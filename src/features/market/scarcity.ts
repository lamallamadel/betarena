import type { CardScarcity } from '../../types/types';

/** Couleur de chaque rareté, la même partout où une carte s'affiche. */
export const SCARCITY_COLORS: Record<CardScarcity, string> = {
    COMMON: 'text-muted', RARE: 'text-[#2a7fd4]', EPIC: 'text-[#a35be0]', LEGENDARY: 'text-gold',
};
