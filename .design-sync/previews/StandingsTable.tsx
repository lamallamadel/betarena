import React from 'react';
import { StandingsTable } from 'funkora';

const row = (rank: number, id: string, name: string, shortName: string, logo: string, w: number, d: number, l: number, gf: number, ga: number, form: ('W' | 'D' | 'L')[], zone: 'CHAMPIONS_LEAGUE' | 'EUROPA' | 'CONFERENCE' | 'RELEGATION' | 'NONE') => ({
  rank, team: { id, name, shortName, logo }, played: w + d + l, won: w, drawn: d, lost: l,
  goalsFor: gf, goalsAgainst: ga, goalsDiff: gf - ga, points: w * 3 + d, form, zone,
});

const BOTOLA = [
  row(1, 'rca', 'Raja Club Athletic', 'Raja', '🟢', 14, 4, 1, 35, 10, ['W', 'W', 'D', 'W', 'W'], 'CHAMPIONS_LEAGUE'),
  row(2, 'far', 'AS FAR Rabat', 'AS FAR', '⚫', 13, 4, 2, 31, 12, ['W', 'D', 'W', 'W', 'L'], 'CHAMPIONS_LEAGUE'),
  row(3, 'wac', 'Wydad Athletic Club', 'Wydad', '🔴', 11, 5, 3, 28, 15, ['D', 'W', 'W', 'D', 'W'], 'EUROPA'),
  row(4, 'rsb', 'RS Berkane', 'Berkane', '🟠', 10, 6, 3, 24, 14, ['W', 'D', 'L', 'W', 'D'], 'EUROPA'),
  row(5, 'fus', 'FUS Rabat', 'FUS', '🔵', 9, 5, 5, 22, 18, ['L', 'W', 'D', 'W', 'W'], 'NONE'),
  row(6, 'mas', 'Maghreb de Fès', 'MAS', '🟡', 7, 7, 5, 19, 19, ['D', 'D', 'W', 'L', 'D'], 'NONE'),
  row(15, 'jss', 'Jeunesse Sportive Soualem', 'JS Soualem', '⚪', 3, 6, 10, 12, 27, ['L', 'D', 'L', 'L', 'D'], 'RELEGATION'),
  row(16, 'cayb', 'CA Youssoufia Berrechid', 'CAYB', '🟣', 2, 5, 12, 9, 31, ['L', 'L', 'L', 'D', 'L'], 'RELEGATION'),
];

export const BotolaPro = () => (
  <div style={{ width: 540 }}><StandingsTable competitionName="Botola Pro" standings={BOTOLA} /></div>
);

export const Ligue1Default = () => (
  <div style={{ width: 540 }}><StandingsTable /></div>
);
