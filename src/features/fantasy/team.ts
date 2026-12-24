import type { Card, PlayerPosition } from '../../types/types';
import type { Formation, Lineup } from './types';

/** Mêmes formations et mêmes places que le serveur (functions/src/fantasyScoring.ts). */
export const FORMATIONS: Record<Formation, Record<PlayerPosition, number>> = {
    '4-3-3': { GK: 1, DEF: 4, MID: 3, FWD: 3 },
    '4-4-2': { GK: 1, DEF: 4, MID: 4, FWD: 2 },
    '3-5-2': { GK: 1, DEF: 3, MID: 5, FWD: 2 },
    '5-3-2': { GK: 1, DEF: 5, MID: 3, FWD: 2 },
    '3-4-3': { GK: 1, DEF: 3, MID: 4, FWD: 3 },
    '4-5-1': { GK: 1, DEF: 4, MID: 5, FWD: 1 },
};
export const POSITIONS = ['GK', 'DEF', 'MID', 'FWD'] as const;

export const STARTERS = 11;
export const BENCH_KEEPER_SLOT = 12;
export const BENCH_SLOTS = [12, 13, 14, 15];

/** Équipe en préparation : place (1 à 15) → identifiant de carte. */
export type Slots = Record<number, string>;
export interface Draft {
    formation: Formation;
    captainId: string | null;
    slots: Slots;
}

export const EMPTY_DRAFT: Draft = { formation: '4-3-3', captainId: null, slots: {} };

const starterPositions = (formation: Formation): PlayerPosition[] =>
    POSITIONS.flatMap((position) => Array<PlayerPosition>(FORMATIONS[formation][position]).fill(position));

/** Poste attendu à une place de titulaire ; null sur le banc des joueurs de champ. */
export const positionOf = (formation: Formation, slot: number): PlayerPosition | null =>
    slot <= STARTERS ? starterPositions(formation)[slot - 1] : slot === BENCH_KEEPER_SLOT ? 'GK' : null;

export const fits = (formation: Formation, slot: number, position: PlayerPosition) =>
    (positionOf(formation, slot) ?? (position === 'GK' ? null : position)) === position;

/** Hauteur de chaque ligne sur le terrain, en %. Les ailes montent un peu en attaque et en défense. */
const LINE_Y: Record<PlayerPosition, number> = { GK: 88, DEF: 68, MID: 44, FWD: 16 };
const LINE_X: Record<number, number[]> = { 1: [50], 2: [34, 66], 3: [20, 50, 80], 4: [14, 38, 62, 86], 5: [11, 30.5, 50, 69.5, 89] };

export const pitchPlaces = (formation: Formation) => POSITIONS.flatMap((position) => {
    const xs = LINE_X[FORMATIONS[formation][position]];
    const curve = position === 'FWD' ? 4 : -3;
    return xs.map((x) => ({ position, x, y: LINE_Y[position] + (xs.length > 2 ? curve * (Math.abs(x - 50) / 36) : 0) }));
}).map((place, index) => ({ ...place, slot: index + 1 }));

const slotOf = (slots: Slots, cardId: string) => {
    const entry = Object.entries(slots).find(([, id]) => id === cardId);
    return entry ? Number(entry[0]) : null;
};

/** Un capitaine doit rester titulaire. */
const withValidCaptain = (draft: Draft): Draft => {
    const slot = draft.captainId === null ? null : slotOf(draft.slots, draft.captainId);
    return slot !== null && slot <= STARTERS ? draft : { ...draft, captainId: null };
};

/** Retire les cartes vendues, mises en vente ou supprimées. */
export const keepAvailable = (draft: Draft, cards: Map<string, Card>): Draft => withValidCaptain({
    ...draft,
    slots: Object.fromEntries(Object.entries(draft.slots).filter(([, id]) => cards.get(id)?.is_locked === false)),
});

/** Place une carte. Si elle était déjà alignée, le joueur remplacé prend sa place quand son poste le permet. */
export const placeCard = (draft: Draft, card: Card, slot: number, cards: Map<string, Card>): Draft => {
    if (!fits(draft.formation, slot, card.player.position)) return draft;
    const slots = { ...draft.slots };
    const from = slotOf(slots, card.id);
    const replaced = cards.get(slots[slot]);
    if (from !== null) delete slots[from];
    slots[slot] = card.id;
    if (from !== null && from !== slot && replaced && fits(draft.formation, from, replaced.player.position)) slots[from] = replaced.id;
    return withValidCaptain({ ...draft, slots });
};

export const removeCard = (draft: Draft, cardId: string): Draft => withValidCaptain({
    ...draft,
    slots: Object.fromEntries(Object.entries(draft.slots).filter(([, id]) => id !== cardId)),
});

/** Première place libre pour ce poste : titulaire, sinon banc. */
export const freeSlotFor = (draft: Draft, position: PlayerPosition) =>
    [...starterPositions(draft.formation).map((_, i) => i + 1), ...BENCH_SLOTS]
        .find((slot) => !draft.slots[slot] && fits(draft.formation, slot, position)) ?? null;

/** Change de formation : chacun garde son poste, les titulaires en trop vont sur le banc s'il reste une place. */
export const changeFormation = (draft: Draft, formation: Formation, cards: Map<string, Card>): Draft => {
    const slots: Slots = Object.fromEntries(Object.entries(draft.slots).filter(([slot]) => Number(slot) > STARTERS));
    const next: Draft = { ...draft, formation, slots };
    for (let slot = 1; slot <= STARTERS; slot++) {
        const card = cards.get(draft.slots[slot]);
        const free = card ? freeSlotFor(next, card.player.position) : null;
        if (card && free !== null) slots[free] = card.id;
    }
    return withValidCaptain(next);
};

export const starterCount = (draft: Draft) => Object.keys(draft.slots).filter((slot) => Number(slot) <= STARTERS).length;

export const missingPositions = (draft: Draft) => POSITIONS
    .map((position) => ({
        position,
        count: starterPositions(draft.formation).filter((p, i) => p === position && !draft.slots[i + 1]).length,
    }))
    .filter(({ count }) => count > 0);

export const draftFromLineup = (lineup: Lineup): Draft => ({
    formation: lineup.formation,
    captainId: lineup.captain_id,
    slots: Object.fromEntries(lineup.players.map((p) => [p.slot, p.card_id])),
});

export const isSameDraft = (a: Draft, b: Draft) =>
    a.formation === b.formation && a.captainId === b.captainId &&
    [...Array(BENCH_SLOTS[BENCH_SLOTS.length - 1]).keys()].every((i) => a.slots[i + 1] === b.slots[i + 1]);
