import type { PlayerPosition, PlayerReference } from '../../types/types';
import type { Match } from '../match';
import { isSameName } from './statsPrefill';

/** Prix Fantazia : un budget à part, sans rapport avec les pièces. */

export const MIN_PRICE = 4;
export const MAX_PRICE = 12;
export const PRICE_STEP = 0.5;

/** 11.5 → « 11,5 ». Sans unité : ce ne sont pas des pièces. Au dixième : une somme de prix peut donner 5,500000000000028. */
export const formatPrice = (price: number) => String(Math.round(price * 10) / 10).replace('.', ',');

const BASE: Record<PlayerPosition, number> = { GK: 4, DEF: 4, MID: 4.5, FWD: 5 };

/** Selon le classement 2024-2025, le dernier que donne l'offre gratuite d'API-Football. Les autres clubs : 0. */
const CLUB_BONUS: Record<string, number> = {
    'Renaissance Berkane': 2, 'FAR Rabat': 2, 'Wydad AC': 2, 'FUS Rabat': 2, 'Raja Casablanca': 2,
    'CR Khemis Zemamra': 1, 'Maghreb Fès': 1, 'Difaa EL Jadida': 1, 'Ittihad Tanger': 1, 'CODM Meknès': 1, 'UTS Rabat': 1,
};

/** Meilleurs buteurs 2024-2025 encore en Botola, avec leur club de 2026-2027. */
const PAST_SCORERS: { name: string; club: string; goals: number }[] = [
    { name: 'A. El Mahraoui', club: 'Maghreb Fès', goals: 10 },
    { name: 'Y. Elfahli', club: 'FAR Rabat', goals: 10 },
    { name: 'O. Lamlaoui', club: 'Renaissance Berkane', goals: 9 },
    { name: 'M. Sahd', club: 'Hassania Agadir', goals: 8 },
    { name: 'A. Souane', club: 'FUS Rabat', goals: 8 },
    { name: 'M. Dahak', club: 'UTS Rabat', goals: 8 },
    { name: 'H. Elowasti', club: 'CODM Meknès', goals: 7 },
    { name: 'H. Hannouri', club: 'Wydad AC', goals: 7 },
    { name: 'K. Baba', club: 'Maghreb Fès', goals: 7 },
    { name: 'I. Dayo', club: 'Wydad AC', goals: 7 },
    { name: 'A. Ennaffati', club: 'Raja Casablanca', goals: 7 },
];
const GOAL_BONUS = 0.4;
const STARTER_BONUS = 1;

type Player = Pick<PlayerReference, 'name' | 'club' | 'position'>;

/** Part des matchs de son club où il était titulaire ; 0 si aucune composition n'est connue. */
export const starterShare = ({ name, club }: Player, matches: Match[]) => {
    const lineups = matches.flatMap((m) => (['home', 'away'] as const).filter((side) => m[side] === club).map((side) => m.lineups![side].starters));
    return lineups.length ? lineups.filter((starters) => starters.some((s) => isSameName(s.name, name))).length / lineups.length : 0;
};

/** Première proposition, à corriger par l'admin : poste, club, buts passés et titularisations récentes. */
export const suggestPrice = (player: Player, share: number) => {
    const goals = PAST_SCORERS.find((s) => s.club === player.club && isSameName(s.name, player.name))?.goals ?? 0;
    const price = BASE[player.position] + (CLUB_BONUS[player.club] ?? 0) + goals * GOAL_BONUS + (share >= 0.5 ? STARTER_BONUS : 0);
    return Math.min(MAX_PRICE, Math.max(MIN_PRICE, Math.round(price / PRICE_STEP) * PRICE_STEP));
};
