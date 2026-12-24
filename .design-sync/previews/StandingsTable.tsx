import React from 'react';
import { MemoryRouter } from 'react-router';
import { StandingsTable } from 'funkora';

type Zone = 'CHAMPIONS_LEAGUE' | 'EUROPA' | 'CONFERENCE' | 'RELEGATION' | 'NONE';
const row = (rank: number, team_id: number, team: string, team_logo: string, w: number, d: number, l: number, gf: number, ga: number, form: string, zone: Zone) => ({
  rank, team, team_id, team_logo, played: w + d + l, won: w, drawn: d, lost: l,
  goals_for: gf, goals_against: ga, goal_diff: gf - ga, points: w * 3 + d, form, zone,
});

const BOTOLA = [
  row(1, 1, 'Raja CA', '🟢', 14, 4, 1, 35, 10, 'WWDWW', 'CHAMPIONS_LEAGUE'),
  row(2, 2, 'AS FAR', '⚫', 13, 4, 2, 31, 12, 'WDWWL', 'CHAMPIONS_LEAGUE'),
  row(3, 3, 'Wydad AC', '🔴', 11, 5, 3, 28, 15, 'DWWDW', 'EUROPA'),
  row(4, 4, 'RS Berkane', '🟠', 10, 6, 3, 24, 14, 'WDLWD', 'NONE'),
  row(5, 5, 'FUS Rabat', '🔵', 9, 5, 5, 22, 18, 'LWDWW', 'NONE'),
  row(6, 6, 'CA Berrechid', '🟣', 2, 5, 12, 9, 31, 'LLLDL', 'RELEGATION'),
];

export const Full = () => (
  <MemoryRouter><div className="bg-surface text-ink" style={{ width: 900 }}><StandingsTable standings={BOTOLA} /></div></MemoryRouter>
);

export const Compact = () => (
  <MemoryRouter><div className="bg-surface text-ink" style={{ width: 340 }}><StandingsTable compact standings={BOTOLA} highlightTeamId={4} /></div></MemoryRouter>
);
