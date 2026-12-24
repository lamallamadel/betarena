export type FormResult = 'W' | 'D' | 'L';
export type StandingZone = 'CHAMPIONS_LEAGUE' | 'EUROPA' | 'CONFERENCE' | 'RELEGATION' | 'NONE';

export interface StandingRecord {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goals_for: number;
    goals_against: number;
}

/** Ligne d'un classement, telle qu'écrite par `syncStandings`. */
export interface TeamStanding extends StandingRecord {
    rank: number;
    team: string;
    team_id: number;
    team_logo: string;
    points: number;
    goal_diff: number;
    /** « WWDLW », le plus récent à gauche (RG-I02). */
    form?: string;
    zone?: StandingZone;
    home?: StandingRecord;
    away?: StandingRecord;
}

/** Document `public/data/standings/{league_<id> | mock_<id>}`. */
export interface LeagueStandings {
    league_id: number;
    league_name: string;
    season: number;
    standings: TeamStanding[];
    updated_at?: { toDate: () => Date } | null;
    is_mock?: boolean;
}
