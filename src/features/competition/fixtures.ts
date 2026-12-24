import type { Match } from '../match';
import { isInPlay } from '../match/status';

/** Au-delà, un match ni terminé ni reporté n'a pas été resynchronisé : on ne l'annonce plus. */
const STALE_AFTER_MS = 12 * 60 * 60 * 1000;

const isStale = (match: Match) => {
    const kickoff: number | undefined = match.kickoff_at?.toMillis?.();
    return kickoff !== undefined && Date.now() - kickoff > STALE_AFTER_MS;
};

/** Sépare des matchs triés par date : en direct, à venir (le plus proche d'abord), passés (le plus récent d'abord). */
export const splitFixtures = (matches: Match[]) => {
    const current = matches.filter((m) => m.status !== 'FINISHED' && m.status !== 'CANCELLED' && !isStale(m));
    return {
        live: current.filter((m) => isInPlay(m.status)),
        upcoming: current.filter((m) => !isInPlay(m.status)),
        results: matches.filter((m) => m.status === 'FINISHED').reverse(),
    };
};
