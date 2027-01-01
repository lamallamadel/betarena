/**
 * Répartition des appels API-Football sur la journée (calculs purs, sans accès réseau).
 * L'offre gratuite donne 100 appels par jour, remis à zéro à minuit UTC ; l'offre Pro, 7 500.
 */

const MINUTE = 60_000;
/** Durée suivie après le coup d'envoi : deux mi-temps, pause et temps additionnel. */
const MATCH_MINUTES = 125;
export const FREE_LIMIT = 100;
/** Délai le plus court entre deux relevés. Offre payante : chaque minute, le rythme du planificateur. */
export const FREE_POLL_MINUTES = 5;
export const PAID_POLL_MINUTES = 1;
/** Offre payante : un appel `fixtures?ids=` donne le score et le détail de 20 matchs au plus. */
export const MATCHES_PER_CALL = 20;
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
    isPaid: boolean;
}

/** Délai entre deux relevés de scores, et place ou non pour le détail des matchs en cours. */
export const planLiveSync = ({ now, callsLeft, kickoffs, liveCount, isPaid }: PlanInput) => {
    // Un appel de détail est réservé par match, pour ses buts et compositions à la fin
    const available = callsLeft - SAFETY_CALLS - kickoffs.length;
    if (available <= 0) return null;
    const fastest = isPaid ? PAID_POLL_MINUTES : FREE_POLL_MINUTES;
    const minutes = Math.max(remainingLiveMinutes(kickoffs, now), fastest);
    if (isPaid) {
        const calls = Math.max(1, Math.ceil(liveCount / MATCHES_PER_CALL));
        return { intervalMinutes: Math.max(fastest, Math.ceil(minutes * calls / available)), withLiveDetails: true };
    }
    const fastestPolls = Math.ceil(minutes / fastest);
    return {
        intervalMinutes: Math.max(fastest, Math.ceil(minutes / available)),
        withLiveDetails: available >= fastestPolls * (1 + liveCount),
    };
};
