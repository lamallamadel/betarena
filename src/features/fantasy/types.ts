import type { PlayerPosition } from '../../types/types';

export type Formation = '4-3-3' | '4-4-2' | '3-5-2' | '5-3-2' | '3-4-3' | '4-5-1';

export interface Gameweek {
    id: string;
    number: number;
    deadline_at: number;
    status: 'OPEN' | 'LIVE' | 'FINISHED';
    is_mock?: boolean;
}

export type PointReason = 'presence' | 'goals' | 'assists' | 'cleanSheet' | 'conceded' | 'yellow' | 'red';

/** Joueur d'une équipe enregistrée. Les champs de résultat arrivent à la fin de la journée. */
export interface LineupPlayer {
    card_id: string;
    slot: number;
    player: { id: string; name: string; club: string; position: PlayerPosition };
    state?: 'played' | 'in' | 'out' | 'unused';
    points?: number;
    detail?: Partial<Record<PointReason, number>>;
    entered_slot?: number | null;
}

/** Équipe d'une journée, écrite seulement par le serveur (functions/src/fantasy.ts). */
export interface Lineup {
    gameweek_id: string;
    gameweek_number: number;
    is_mock: boolean;
    formation: Formation;
    captain_id: string | null;
    status: 'SAVED' | 'LOCKED' | 'FINISHED';
    players: LineupPlayer[];
    score_total?: number;
    coins_won?: number;
    xp_won?: number;
}
