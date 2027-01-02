import { isSameName } from '../../features/fantasy/statsPrefill';
type Player = { slot: number; player: { id: string; name: string; club: string; position: 'GK'|'DEF'|'MID'|'FWD' } };
export type Squad = { players: Player[]; captain_id: string };
export type Incident = { id: string; type: string; team: string; player_main?: string; is_cancelled?: boolean; detail?: string };
const goal = { GK: 6, DEF: 6, MID: 5, FWD: 4 };

/** Recalcul sur le dernier instantané, sans cumul incrémental ni écriture au classement. */
export function estimate(squad: Squad, match: { home: string; away: string }, events: Incident[]) {
    const sentOff = new Set<string>();
    const scores = new Map<string, number>();
    for (const event of new Map(events.map(e => [e.id,e])).values()) {
        if (event.is_cancelled || !event.player_main || /own goal|missed penalty|shootout/i.test(event.detail ?? '')) continue;
        const club = event.team === 'home' ? match.home : event.team === 'away' ? match.away : null;
        const players = squad.players.filter(p => p.player.club === club && isSameName(p.player.name,event.player_main));
        if (players.length !== 1 || players[0].slot > 11) continue;
        const { id, position } = players[0].player;
        const red = event.type === 'CARD_RED' || (event.type === 'CARD_YELLOW' && event.detail === 'Second Yellow card');
        if (red && sentOff.has(id)) continue;
        if (red) sentOff.add(id);
        const points = event.type === 'GOAL' ? goal[position] : red ? -3 : event.type === 'CARD_YELLOW' ? -1 : 0;
        if (points) scores.set(id,(scores.get(id) ?? 0) + points * (id === squad.captain_id ? 2 : 1));
    }
    return { scores, total: [...scores.values()].reduce((n,p) => n+p,0) };
}
