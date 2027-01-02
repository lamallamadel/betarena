/**
 * « À faire aujourd'hui » : ce que l'app sait déjà du joueur, sans rien inventer.
 * Calcul pur, pour être testé sans base de données.
 */
export interface TodoInput {
    now: number;
    /** Dernier bonus du jour pris, et délai avant le suivant. */
    lastBonusAt: number;
    bonusCooldownMs: number;
    /** Prochaine journée Fantazia encore ouverte, si Fantazia est ouvert. */
    gameweek?: { number: number; deadline_at: number };
    /** Le joueur a une équipe enregistrée : elle jouera la journée. */
    hasTeam: boolean;
    /** Prochain tournoi Blitz aux inscriptions ouvertes, si Blitz est ouvert. */
    blitz?: { id: string; name: string; start_time: number; entry_fee: number };
    hasBlitzEntry: boolean;
}

export type TodoItem =
    | { id: 'bonus'; done: boolean; /** Temps avant le prochain bonus ; 0 s'il est disponible. */ waitMs: number }
    | { id: 'team'; done: boolean; number: number; leftMs: number }
    | { id: 'blitz'; done: boolean; tournamentId: string; name: string; fee: number; leftMs: number };

export const todoItems = ({ now, lastBonusAt, bonusCooldownMs, gameweek, hasTeam, blitz, hasBlitzEntry }: TodoInput): TodoItem[] => {
    const waitMs = Math.max(0, lastBonusAt + bonusCooldownMs - now);
    const items: TodoItem[] = [{ id: 'bonus', done: waitMs > 0, waitMs }];
    if (gameweek && gameweek.deadline_at > now) items.push({ id: 'team', done: hasTeam, number: gameweek.number, leftMs: gameweek.deadline_at - now });
    if (blitz && blitz.start_time > now) items.push({ id: 'blitz', done: hasBlitzEntry, tournamentId: blitz.id, name: blitz.name, fee: blitz.entry_fee, leftMs: blitz.start_time - now });
    return items;
};
