import type { Match, MatchStatus } from './types';

const LIVE: MatchStatus[] = ['LIVE', 'LIVE_1ST_HALF', 'LIVE_2ND_HALF'];
const NOT_PLAYED: MatchStatus[] = ['SCHEDULED', 'PRE_MATCH', 'POSTPONED', 'CANCELLED'];

export const isLive = (status: MatchStatus) => LIVE.includes(status);
/** En cours, mi-temps comprise. */
export const isInPlay = (status: MatchStatus) => isLive(status) || status === 'HALF_TIME';
export const hasScore = (status: MatchStatus) => !NOT_PLAYED.includes(status);
type Timing = Pick<Match, 'status' | 'kickoff_at'>;
/** La 2e mi-temps commence au plus tôt 60 minutes après le coup d'envoi. Même délai dans functions/src/economy.ts. */
const SECOND_HALF_AFTER_MS = 60 * 60 * 1000;
/** Le statut arrive avec quelques minutes de retard : l'heure du match compte aussi. */
const hasPassed = (match: Timing, delay = 0) => {
    const kickoff: number | undefined = match.kickoff_at?.toMillis?.();
    return kickoff !== undefined && Date.now() >= kickoff + delay;
};
/** RG-A01 : 1N2 ouvert jusqu'au coup d'envoi (SCHEDULED = PRE_MATCH venu de la synchro). */
export const is1N2Open = (match: Timing) => (match.status === 'PRE_MATCH' || match.status === 'SCHEDULED') && !hasPassed(match);
/** RG-A02 : score exact modifiable jusqu'au début de la 2e mi-temps. */
export const isExactScoreOpen = (match: Timing) =>
    !['LIVE_2ND_HALF', 'FINISHED', 'CANCELLED', 'POSTPONED'].includes(match.status) && !hasPassed(match, SECOND_HALF_AFTER_MS);

export type Choice = '1' | 'N' | '2';
export const CHOICES: Choice[] = ['1', 'N', '2'];
/** Choix 1N2 → clé des cotes et des votes du match. */
export const CHOICE_KEY = { '1': 'h', N: 'n', '2': 'a' } as const;

/** Sans cote sur le match, le bon vainqueur double la mise. Même valeur que FIXED_GAIN_PER_100 dans functions/src/economy.ts. */
const DEFAULT_1N2_MULTIPLIER = 2;
/** Ce que rapporte le bon vainqueur, en multiple de la mise. */
export const multiplierOf = (match: Pick<Match, 'odds'>, choice: Choice) => match.odds?.[CHOICE_KEY[choice]] ?? DEFAULT_1N2_MULTIPLIER;

/** Votes de la communauté en %, ou null si personne n'a encore voté. */
export const votePercents = (votes: Match['votes']): Record<Choice, number> | null => {
    const count = { '1': votes?.h ?? 0, N: votes?.n ?? 0, '2': votes?.a ?? 0 };
    const total = count['1'] + count.N + count['2'];
    if (total <= 0) return null;
    const home = Math.round((count['1'] / total) * 100);
    const away = Math.round((count['2'] / total) * 100);
    // Le nul prend le reste, pour que le total fasse toujours 100
    return { '1': home, N: Math.max(0, 100 - home - away), '2': away };
};
