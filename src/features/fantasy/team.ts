import type { PlayerPosition } from '../../types/types';
import type { FantasyPlayer, FantasyTeam, Formation } from './types';

/** Mêmes formations, places et limites que le serveur (functions/src/fantasyScoring.ts). */
export const FORMATIONS: Record<Formation, Record<PlayerPosition, number>> = {
    '4-3-3': { GK: 1, DEF: 4, MID: 3, FWD: 3 },
    '4-4-2': { GK: 1, DEF: 4, MID: 4, FWD: 2 },
    '3-5-2': { GK: 1, DEF: 3, MID: 5, FWD: 2 },
    '5-3-2': { GK: 1, DEF: 5, MID: 3, FWD: 2 },
    '3-4-3': { GK: 1, DEF: 3, MID: 4, FWD: 3 },
    '4-5-1': { GK: 1, DEF: 4, MID: 5, FWD: 1 },
};
export const POSITIONS = ['GK', 'DEF', 'MID', 'FWD'] as const;
export const SQUAD: Record<PlayerPosition, number> = { GK: 2, DEF: 5, MID: 5, FWD: 3 };
export const SQUAD_SIZE = 15;
export const BUDGET = 100;
export const MAX_PER_CLUB = 3;

export const STARTERS = 11;
export const BENCH_KEEPER_SLOT = 12;
export const BENCH_SLOTS = [12, 13, 14, 15];

/**
 * Équipe en préparation. L'ordre des joueurs suffit à les placer : à chaque poste, les premiers sont
 * titulaires, les suivants vont sur le banc dans l'ordre de priorité.
 */
export interface Draft {
    formation: Formation;
    captainId: string | null;
    ids: string[];
}
export type Players = ReadonlyMap<string, FantasyPlayer>;

export const EMPTY_DRAFT: Draft = { formation: '4-4-2', captainId: null, ids: [] };

const starterPositions = (formation: Formation): PlayerPosition[] =>
    POSITIONS.flatMap((position) => Array<PlayerPosition>(FORMATIONS[formation][position]).fill(position));

/** Hauteur de chaque ligne sur le terrain, en %. Les ailes montent un peu en attaque et en défense. */
const LINE_Y: Record<PlayerPosition, number> = { GK: 88, DEF: 68, MID: 44, FWD: 16 };
const LINE_X: Record<number, number[]> = { 1: [50], 2: [34, 66], 3: [20, 50, 80], 4: [14, 38, 62, 86], 5: [10.5, 30.25, 50, 69.75, 89.5] };

export const pitchPlaces = (formation: Formation) => POSITIONS.flatMap((position) => {
    const xs = LINE_X[FORMATIONS[formation][position]];
    const curve = position === 'FWD' ? 4 : -3;
    return xs.map((x) => ({ position, x, y: LINE_Y[position] + (xs.length > 2 ? curve * (Math.abs(x - 50) / 36) : 0) }));
}).map((place, index) => ({ ...place, slot: index + 1 }));

const positionIn = (players: Players, id: string) => players.get(id)?.position;
export const idsAt = (draft: Draft, players: Players, position: PlayerPosition) => draft.ids.filter((id) => positionIn(players, id) === position);

/** Place (1 à 15) → joueur, et poste attendu à chaque place libre. */
export const arrange = (draft: Draft, players: Players) => {
    const slots = new Map<number, string>();
    const holes = new Map<number, PlayerPosition>();
    const waiting = new Map(POSITIONS.map((position) => [position, idsAt(draft, players, position)]));
    starterPositions(draft.formation).forEach((position, index) => {
        const id = waiting.get(position)!.shift();
        if (id === undefined) holes.set(index + 1, position);
        else slots.set(index + 1, id);
    });
    const [keeper] = waiting.get('GK')!;
    if (keeper === undefined) holes.set(BENCH_KEEPER_SLOT, 'GK');
    else slots.set(BENCH_KEEPER_SLOT, keeper);

    const isWaiting = new Set(POSITIONS.filter((p) => p !== 'GK').flatMap((position) => waiting.get(position)!));
    const bench = draft.ids.filter((id) => isWaiting.has(id));
    const missing = POSITIONS.filter((p) => p !== 'GK').flatMap((position) =>
        Array<PlayerPosition>(SQUAD[position] - Math.max(FORMATIONS[draft.formation][position], idsAt(draft, players, position).length)).fill(position));
    BENCH_SLOTS.slice(1).forEach((slot, index) => {
        if (bench[index] !== undefined) slots.set(slot, bench[index]);
        else if (missing[index - bench.length] !== undefined) holes.set(slot, missing[index - bench.length]);
    });
    return { slots, holes };
};

/** Un capitaine doit rester titulaire. */
const withValidCaptain = (draft: Draft, players: Players): Draft => {
    const isStarter = [...arrange(draft, players).slots].some(([slot, id]) => slot <= STARTERS && id === draft.captainId);
    return isStarter || draft.captainId === null ? draft : { ...draft, captainId: null };
};

export const changeFormation = (draft: Draft, formation: Formation, players: Players) => withValidCaptain({ ...draft, formation }, players);
export const addPlayer = (draft: Draft, id: string): Draft => ({ ...draft, ids: [...draft.ids, id] });
export const removePlayer = (draft: Draft, id: string, players: Players) => withValidCaptain({ ...draft, ids: draft.ids.filter((other) => other !== id) }, players);
/** Retire les joueurs qui ne sont plus au marché. */
export const keepAvailable = (draft: Draft, players: Players) =>
    (draft.ids.every((id) => players.has(id)) ? draft : withValidCaptain({ ...draft, ids: draft.ids.filter((id) => players.has(id)) }, players));

/** Échange deux joueurs. Le brassard passe au joueur qui entre à la place du capitaine. */
export const swapPlayers = (draft: Draft, a: string, b: string, players: Players): Draft => {
    const swapped = { ...draft, ids: draft.ids.map((id) => (id === a ? b : id === b ? a : id)) };
    const checked = withValidCaptain(swapped, players);
    return checked.captainId === null && draft.captainId !== null ? { ...checked, captainId: draft.captainId === a ? b : a } : checked;
};

/** Nom court, sans l'initiale ni le prénom : sous un maillot ou à plusieurs sur une ligne. */
export const surname = (name: string) => name.replace(/^\S+\s+/, '');
export const spent = (draft: Draft, players: Players) => draft.ids.reduce((sum, id) => sum + (players.get(id)?.price ?? 0), 0);

export type Refusal = { reason: 'position'; position: PlayerPosition } | { reason: 'club'; club: string } | { reason: 'budget'; missing: number };

/** Pourquoi ce joueur ne peut pas entrer dans l'équipe : poste complet, puis club, puis budget. */
export const refusalOf = (draft: Draft, player: FantasyPlayer, players: Players): Refusal | null => {
    if (idsAt(draft, players, player.position).length >= SQUAD[player.position]) return { reason: 'position', position: player.position };
    if (draft.ids.filter((id) => players.get(id)?.club === player.club).length >= MAX_PER_CLUB) return { reason: 'club', club: player.club };
    const missing = player.price - (BUDGET - spent(draft, players));
    return missing > 0 ? { reason: 'budget', missing } : null;
};

export const draftFromTeam = (team: FantasyTeam): Draft => ({
    formation: team.formation,
    captainId: team.captain_id,
    ids: [...team.players].sort((a, b) => a.slot - b.slot).map((p) => p.player.id),
});

export const isSameDraft = (a: Draft, b: Draft, players: Players) => {
    const other = arrange(b, players).slots;
    return a.formation === b.formation && a.captainId === b.captainId && a.ids.length === b.ids.length &&
        [...arrange(a, players).slots].every(([slot, id]) => other.get(slot) === id);
};
