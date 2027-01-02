/**
 * Écran « Mon équipe » de la nouvelle interface : ce qu'il choisit d'afficher, sans rien inventer.
 * Calculs purs, pour être testés sans base de données.
 */
export interface HubTournament { id: string; name: string; start_time: number; entry_fee: number; prize_pool: number; status: 'OPEN' | 'LIVE' | 'COMPLETED' }
export interface HubEntry { tournament_id: string; selected_lineup: unknown[] }

/** join : pas inscrit ; compose : inscrit sans équipe ; ready : équipe enregistrée ; live : le tournoi a commencé. */
export type BlitzStep = 'join' | 'compose' | 'ready' | 'live';

/**
 * Le tournoi à montrer : le prochain à commencer parmi ceux aux inscriptions ouvertes ;
 * sinon un tournoi en cours où le joueur est inscrit. Un tournoi terminé n'est jamais montré ici.
 */
export const pickBlitz = <T extends HubTournament>(tournaments: T[], entries: HubEntry[], now: number): { tournament: T; step: BlitzStep } | null => {
    const entryOf = (id: string) => entries.find((entry) => entry.tournament_id === id);
    const open = tournaments.filter((t) => t.status === 'OPEN' && t.start_time > now).sort((a, b) => a.start_time - b.start_time)[0];
    if (open) {
        const entry = entryOf(open.id);
        return { tournament: open, step: !entry ? 'join' : entry.selected_lineup.length === 0 ? 'compose' : 'ready' };
    }
    const live = tournaments.filter((t) => t.status !== 'COMPLETED' && entryOf(t.id)).sort((a, b) => b.start_time - a.start_time)[0];
    return live ? { tournament: live, step: 'live' } : null;
};

export interface HubLineup { gameweek_number: number; status: 'LOCKED' | 'FINISHED'; score_total?: number; coins_won?: number }

/**
 * Points affichés en tête : ceux de la dernière journée terminée, tels que le serveur les a comptés.
 * Une journée en cours n'a pas encore de points : elle n'est jamais affichée ici.
 */
export const lastCounted = <T extends HubLineup>(lineups: T[]): T | undefined =>
    lineups.filter((lineup) => lineup.status === 'FINISHED').sort((a, b) => b.gameweek_number - a.gameweek_number)[0];

/** Joueurs de l'équipe concernés par un match, dans l'ordre de l'équipe. */
export const playersIn = (match: { home: string; away: string }, players: { name: string; club: string }[]) =>
    players.filter(({ club }) => club === match.home || club === match.away).map(({ name }) => name);

/** « Benali, Ouazzani et 2 autres » : les premiers noms, puis le nombre de ceux qui restent. */
export const shortList = (names: string[], shown = 3) => ({ names: names.slice(0, shown), others: Math.max(0, names.length - shown) });
