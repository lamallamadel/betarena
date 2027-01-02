import type { Timestamp } from 'firebase/firestore';
import type { PlayerPosition } from '../../types/types';

export type Formation = '4-3-3' | '4-4-2' | '3-5-2' | '5-3-2' | '3-4-3' | '4-5-1';

export interface Gameweek {
    id: string;
    number: number;
    deadline_at: number;
    /** Verrouillage par l'admin avant l'heure limite. */
    locked_at?: Timestamp | number;
    status: 'OPEN' | 'LIVE' | 'FINISHED';
    is_mock?: boolean;
    /** Trêve : tout le monde a 5 transferts gratuits pour cette journée. */
    refill?: boolean;
}

/** Joueur du marché. `price` : son prix, ou celui que tu as payé s'il est dans ton équipe. */
export interface FantasyPlayer {
    id: string;
    name: string;
    club: string;
    position: PlayerPosition;
    price: number;
}

export type PointReason = 'presence' | 'goals' | 'assists' | 'cleanSheet' | 'conceded' | 'yellow' | 'red';

/** Pack de départ : une équipe toute prête, composée par l'admin. Les prix viennent toujours du marché. */
export interface StarterPack {
    id: string;
    name: string;
    style: string;
    /** Arabe facultatif : le français s'affiche s'il manque. */
    name_ar?: string;
    style_ar?: string;
    formation: Formation;
    /** 15 joueurs, dans l'ordre de `Draft.ids`. */
    ids: string[];
    /** Autres choix pour quelques joueurs clés, pour que deux équipes du même pack diffèrent. */
    options: { id: string; alternatives: string[] }[];
    published: boolean;
    created_at: number;
}

/** Joueur d'une équipe enregistrée. Les champs de résultat arrivent à la fin de la journée. */
export interface LineupPlayer {
    slot: number;
    price?: number;
    player: { id: string; name: string; club: string; position: PlayerPosition };
    state?: 'played' | 'in' | 'out' | 'unused';
    points?: number;
    detail?: Partial<Record<PointReason, number>>;
    entered_slot?: number | null;
}

/** Équipe gardée d'une journée à l'autre, écrite seulement par le serveur (functions/src/fantasy.ts). */
export interface FantasyTeam {
    formation: Formation;
    captain_id: string;
    players: (LineupPlayer & { price: number })[];
    budget_left: number;
    updated_at: number;
    joker?: { week: string; price: number };
    jokerUsed?: boolean;
    /** Équipe du dernier verrouillage et transferts gratuits. Absent avant la première journée de l'utilisateur. */
    transfers?: { gameweek_id: string; free: number; base: (LineupPlayer & { price: number })[] };
}

/** Copie de l'équipe pour une journée, faite par le serveur au verrouillage. */
export interface Lineup {
    gameweek_id: string;
    gameweek_number: number;
    is_mock: boolean;
    formation: Formation;
    captain_id: string;
    status: 'LOCKED' | 'FINISHED';
    players: LineupPlayer[];
    /** Points retirés pour les transferts en plus, déjà déduits de `score_total`. */
    transfer_cost?: number;
    joker_applied?: boolean;
    joker_price?: number;
    score_total?: number;
    coins_won?: number;
    xp_won?: number;
}

/** Points d'un joueur sur une journée, pour sa fiche. */
export interface GameweekScore {
    number: number;
    points: number;
    minutes: number;
    goals: number;
    assists: number;
    opponent: string | null;
}

/** Actions sur le terrain et le banc d'une équipe modifiable. */
export interface PitchHandlers {
    onOpen: (playerId: string) => void;
    /** Place libre : chercher un joueur à ce poste. */
    onAdd: (position: PlayerPosition) => void;
}
