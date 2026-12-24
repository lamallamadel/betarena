/**
 * Répartition des appels API-Football sur la journée (calculs purs, sans accès réseau).
 * L'offre gratuite donne 100 appels par jour, remis à zéro à minuit UTC.
 */

const MINUTE = 60_000;
/** Durée suivie après le coup d'envoi : deux mi-temps, pause et temps additionnel. */
const MATCH_MINUTES = 125;
/** Le planificateur passe toutes les 5 minutes : inutile de viser plus court. */
export const MIN_POLL_MINUTES = 5;
/** Appels gardés de côté pour la synchro du matin et les actions d'un admin. */
export const SAFETY_CALLS = 8;

export const utcDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Minutes, d'ici minuit UTC, pendant lesquelles au moins un match se joue. */
export const remainingLiveMinutes = (kickoffs: number[], now: number): number => {
    const midnight = Date.parse(`${utcDay(now)}T00:00:00Z`) + 24 * 60 * MINUTE;
    let covered = now;
    let total = 0;
    for (const kickoff of [...kickoffs].sort((a, b) => a - b)) {
        const start = Math.max(kickoff, covered);
        const end = Math.min(kickoff + MATCH_MINUTES * MINUTE, midnight);
        if (end <= start) continue;
        total += end - start;
        covered = end;
    }
    return Math.ceil(total / MINUTE);
};

interface PlanInput {
    now: number;
    /** Appels encore disponibles aujourd'hui. */
    callsLeft: number;
    /** Coups d'envoi des matchs du jour pas encore terminés, commencés ou non. */
    kickoffs: number[];
    /** Nombre de matchs en cours. */
    liveCount: number;
}

/** Délai entre deux relevés de scores, et place ou non pour le détail des matchs en cours. */
export const planLiveSync = ({ now, callsLeft, kickoffs, liveCount }: PlanInput) => {
    // Un appel de détail est réservé par match, pour ses buts et compositions à la fin
    const available = callsLeft - SAFETY_CALLS - kickoffs.length;
    if (available <= 0) return null;
    const minutes = Math.max(remainingLiveMinutes(kickoffs, now), MIN_POLL_MINUTES);
    const fastestPolls = Math.ceil(minutes / MIN_POLL_MINUTES);
    return {
        intervalMinutes: Math.max(MIN_POLL_MINUTES, Math.ceil(minutes / available)),
        withLiveDetails: available >= fastestPolls * (1 + liveCount),
    };
};
