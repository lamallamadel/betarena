import type { PlayerReference } from '../../types/types';
import type { Match, MatchEvent } from '../match/types';

/** Statistiques d'un joueur sur une journée, lues par functions/src/fantasyScoring.ts. */
export interface PlayerStats {
    minutes: number;
    goals: number;
    assists: number;
    yellow: number;
    red: number;
    conceded: number;
}

/** Champs écrits par la synchro (mapEvent), en plus de ceux affichés par l'app. */
type SyncedEvent = MatchEvent & { match_id: string; detail?: string; extra_minute?: number | null };

const FULL_TIME = 90;
export const NO_STATS: PlayerStats = { minutes: 0, goals: 0, assists: 0, yellow: 0, red: 0, conceded: 0 };

const words = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ');

/** « Fouad El Kaaba » et « F. El Kaaba » sont le même joueur : l'API écrit les deux formes. */
export const isSameName = (a: string | null | undefined, b: string | null | undefined) => {
    if (!a || !b) return false;
    const [first, ...rest] = words(a);
    const [otherFirst, ...otherRest] = words(b);
    if (rest.join(' ') !== otherRest.join(' ')) return false;
    return first === otherFirst || (rest.length > 0 && first[0] === otherFirst[0] && (first.length === 1 || otherFirst.length === 1));
};

/** Un joueur sur un match, ou null s'il n'y apparaît pas. */
const statsInMatch = (player: PlayerReference, match: Match, events: SyncedEvent[]): PlayerStats | null => {
    const side = match.home === player.club ? 'home' : match.away === player.club ? 'away' : null;
    if (!side) return null;
    const isMe = (name?: string | null) => isSameName(name, player.name);
    const mine = events.filter((e) => e.team === side && !e.is_cancelled);
    const at = (e?: SyncedEvent) => (e ? Math.min(FULL_TIME, e.minute - (e.extra_minute ?? 0)) : undefined);

    // Remplacement : player_main sort, player_assist entre
    const out = at(mine.find((e) => e.type === 'SUBSTITUTION' && isMe(e.player_main)));
    const entered = at(mine.find((e) => e.type === 'SUBSTITUTION' && isMe(e.player_assist)));
    const isRed = (e: SyncedEvent) => e.type === 'CARD_RED' || (e.type === 'CARD_YELLOW' && e.detail === 'Second Yellow card');
    const cards = mine.filter((e) => isMe(e.player_main) && (e.type === 'CARD_YELLOW' || e.type === 'CARD_RED'));
    const red = cards.find(isRed);
    const goals = mine.filter((e) => e.type === 'GOAL' && e.detail !== 'Own Goal');
    const scored = goals.filter((e) => isMe(e.player_main)).length;
    const assists = goals.filter((e) => isMe(e.player_assist)).length;

    const lineup = match.lineups?.confirmed ? match.lineups[side] : undefined;
    const started = lineup
        ? lineup.starters.some((p) => isMe(p.name))
        // Sans composition, un joueur cité et jamais entré en jeu était titulaire
        : entered === undefined && (out !== undefined || scored + assists + cards.length > 0);
    if (!started && entered === undefined) return null;

    return {
        // Une minute au moins : entré à la 90e, il a joué
        minutes: Math.max(1, (out ?? at(red) ?? FULL_TIME) - (entered ?? 0)),
        goals: scored,
        assists,
        yellow: cards.filter((e) => !isRed(e)).length,
        red: red ? 1 : 0,
        conceded: side === 'home' ? match.score.a : match.score.h,
    };
};

/** Statistiques tirées des matchs terminés. Seuls les joueurs retrouvés y figurent. */
export const prefillStats = (players: PlayerReference[], matches: Match[], events: SyncedEvent[]): Map<string, PlayerStats> => {
    const finished = matches.filter((m) => m.status === 'FINISHED')
        .map((match) => ({ match, events: events.filter((e) => e.match_id === match.id) }));
    const result = new Map<string, PlayerStats>();
    players.forEach((player) => finished.forEach(({ match, events: own }) => {
        const stats = statsInMatch(player, match, own);
        if (!stats) return;
        const before = result.get(player.id) ?? NO_STATS;
        result.set(player.id, Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, value + before[key as keyof PlayerStats]])) as unknown as PlayerStats);
    }));
    return result;
};

export type { SyncedEvent };
