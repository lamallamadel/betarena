import { holdsWith } from '../../features/match/bet';
import type { Match } from '../../features/match/types';
import { rankMembers } from '../../features/leagues/ranking';
import type { League, RankedMember } from '../../features/leagues/types';
import type { Prediction } from '../../types/types';
import { estimate, type Incident, type Squad } from '../team/estimate';

/** Ce que le match change pour mon équipe, à partir des seuls buts et cartons de mes titulaires (provisoire). */
export type TeamImpact =
    | { kind: 'captain' | 'scorer'; name: string; points: number }
    | { kind: 'points'; names: string[]; points: number }
    | { kind: 'none' };

/** `events` : du plus récent au plus ancien. */
export const teamImpact = (squad: Squad, match: { home: string; away: string }, events: Incident[]): TeamImpact => {
    const nameOf = (id: string) => squad.players.find(({ player }) => player.id === id)?.player.name ?? '';
    const lastGoal = events.find((event) => event.type === 'GOAL' && !event.is_cancelled);
    const scorer = lastGoal && [...estimate(squad, match, [lastGoal]).scores][0];
    if (scorer) return { kind: scorer[0] === squad.captain_id ? 'captain' : 'scorer', name: nameOf(scorer[0]), points: scorer[1] };
    const { scores, total } = estimate(squad, match, events);
    return scores.size ? { kind: 'points', names: [...scores.keys()].map(nameOf), points: total } : { kind: 'none' };
};

/** Mêmes points que LEAGUE_POINTS (functions/src/leagues.ts). */
const LEAGUE_POINTS = { '1N2': { points: 1, exact: 0, winners: 1 }, EXACT_SCORE: { points: 3, exact: 1, winners: 0 } } as const;

export interface LeagueImpact { league: League; rank: number; next: number; members: RankedMember[] }

/**
 * Ma place dans mes ligues si le score tient, avec mes seuls pronostics : ceux des amis ne sont pas lisibles.
 * La ligue où je gagne le plus de places, sinon la plus peuplée. Seules comptent celles rejointes avant le coup d'envoi.
 */
export const leagueImpact = (leagues: League[], userId: string, predictions: Prediction[], match: Pick<Match, 'score'>, kickoff: number | null): LeagueImpact | null => {
    if (kickoff === null) return null;
    const won = predictions.flatMap((p) => (p.status === 'PENDING' && (p.type === '1N2' || p.type === 'EXACT_SCORE') && holdsWith(p, match.score) ? [LEAGUE_POINTS[p.type]] : []));
    const rankIn = (members: RankedMember[]) => members.find(({ uid }) => uid === userId)?.rank ?? 0;
    return leagues
        .filter(({ members, memberIds }) => memberIds.length > 1 && members[userId]?.joinedAt < kickoff)
        .map((league) => {
            const me = { ...league.members[userId] };
            for (const gain of won) { me.points += gain.points; me.exact += gain.exact; me.winners += gain.winners; }
            const members = rankMembers({ ...league, members: { ...league.members, [userId]: me } });
            return { league, rank: rankIn(rankMembers(league)), next: rankIn(members), members };
        })
        .sort((a, b) => (b.rank - b.next) - (a.rank - a.next) || b.league.memberIds.length - a.league.memberIds.length)[0] ?? null;
};
