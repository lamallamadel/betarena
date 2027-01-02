/** Module M : barème et remplacements Fantazia. Calcul pur, sans accès à la base. */

export type Position = "GK" | "DEF" | "MID" | "FWD";

export const FORMATIONS: Record<string, Record<Position, number>> = {
    "4-4-2": { GK: 1, DEF: 4, MID: 4, FWD: 2 },
    "4-3-3": { GK: 1, DEF: 4, MID: 3, FWD: 3 },
    "3-5-2": { GK: 1, DEF: 3, MID: 5, FWD: 2 },
    "5-3-2": { GK: 1, DEF: 5, MID: 3, FWD: 2 },
    "3-4-3": { GK: 1, DEF: 3, MID: 4, FWD: 3 },
    "4-5-1": { GK: 1, DEF: 4, MID: 5, FWD: 1 },
};

/** L'effectif : 15 joueurs, un budget de 100 (sans rapport avec les pièces), 3 joueurs par club au plus. */
export const SQUAD: Record<Position, number> = { GK: 2, DEF: 5, MID: 5, FWD: 3 };
export const BUDGET = 100;
export const MAX_PER_CLUB = 3;

/** Ce que rapporte chaque point de l'équipe à la fin de la journée. */
export const COINS_PER_POINT = 10;
export const XP_PER_POINT = 5;

export const STARTERS = 11;
/** 12 : gardien remplaçant. 13 à 15 : joueurs de champ, par ordre de priorité. */
export const BENCH_KEEPER_SLOT = 12;
export const LAST_SLOT = 15;

/** Poste de chaque titulaire, du gardien (1) à l'attaque (11). */
export const starterPositions = (formation: string): Position[] =>
    (["GK", "DEF", "MID", "FWD"] as const).flatMap((position) => Array<Position>(FORMATIONS[formation][position]).fill(position));

/** Statistiques d'un joueur sur la journée. */
export interface PlayerStats {
    minutes: number;
    goals: number;
    assists: number;
    yellow: number;
    red: number;
    /** Buts encaissés par son équipe. */
    conceded: number;
}

/** Points par motif ; seuls les motifs non nuls sont présents. */
export type Points = Partial<Record<"presence" | "goals" | "assists" | "cleanSheet" | "conceded" | "yellow" | "red", number>>;

export interface LineupPlayer {
    slot: number;
    player: { id: string; name: string; club: string; position: Position };
}

export interface ScoredPlayer extends LineupPlayer {
    /** played : compte dans l'équipe. in : remplaçant entré. out : titulaire absent. unused : resté sur le banc. */
    state: "played" | "in" | "out" | "unused";
    /** Total, capitaine doublé. 0 si le joueur ne compte pas. */
    points: number;
    detail: Points;
    /** Place de titulaire prise par un remplaçant entré. */
    entered_slot: number | null;
}

const FULL_MATCH_MINUTES = 60;
const GOAL: Record<Position, number> = { GK: 6, DEF: 6, MID: 5, FWD: 4 };

// RG-M01
export const pointsFor = (position: Position, stats: PlayerStats): Points => {
    const isDefensive = position === "GK" || position === "DEF";
    const isLong = stats.minutes >= FULL_MATCH_MINUTES;
    const points: Required<Points> = {
        presence: isLong ? 2 : stats.minutes > 0 ? 1 : 0,
        goals: stats.goals * GOAL[position],
        assists: stats.assists * 3,
        cleanSheet: isDefensive && isLong && stats.conceded === 0 ? 4 : 0,
        conceded: isDefensive ? -Math.floor(stats.conceded / 2) : 0,
        yellow: -stats.yellow,
        red: stats.red * -3,
    };
    return Object.fromEntries(Object.entries(points).filter(([, value]) => value));
};

export const sumPoints = (points: Points) => Object.values(points).reduce((total, value) => total + value, 0);

/**
 * Note une équipe. Un titulaire à 0 minute laisse sa place
 * au premier remplaçant du même poste qui a joué (RG-M03). Le capitaine compte double s'il a joué.
 */
export const scoreLineup = (
    formation: string,
    captainId: string | null,
    players: LineupPlayer[],
    stats: Map<string, PlayerStats>
): { total: number; players: ScoredPlayer[] } => {
    const played = (p: LineupPlayer | undefined) => (p && (stats.get(p.player.id)?.minutes ?? 0) > 0 ? p : undefined);
    const bench = players.filter((p) => p.slot > STARTERS).sort((a, b) => a.slot - b.slot);
    // Remplaçant entré → place de titulaire qu'il prend
    const entered = new Map<string, number>();

    starterPositions(formation).forEach((position, index) => {
        if (played(players.find((p) => p.slot === index + 1))) return;
        const substitute = bench.find((p) => p.player.position === position && !entered.has(p.player.id) && played(p));
        if (substitute) entered.set(substitute.player.id, index + 1);
    });

    const scored = players.map((p): ScoredPlayer => {
        const isStarter = p.slot <= STARTERS;
        const state = isStarter ? (played(p) ? "played" : "out") : entered.has(p.player.id) ? "in" : "unused";
        const detail = state === "played" || state === "in" ? pointsFor(p.player.position, stats.get(p.player.id)!) : {};
        const sum = sumPoints(detail);
        return {
            ...p, state, detail,
            points: p.player.id === captainId ? sum * 2 : sum,
            entered_slot: entered.get(p.player.id) ?? null,
        };
    });
    return { total: scored.reduce((sum, p) => sum + p.points, 0), players: scored };
};
