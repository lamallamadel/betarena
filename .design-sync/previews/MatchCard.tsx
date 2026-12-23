import React from 'react';
import { MatchCard } from 'funkora';

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950 p-3" style={{ width: 360 }}>{children}</div>
);

const base = { competition: 'Botola Pro', home: 'Raja CA', away: 'Wydad AC', homeLogo: '🟢', awayLogo: '🔴', odds: { h: 2.4, n: 3.1, a: 2.9 } };

export const Scheduled = () => (
  <Frame><MatchCard match={{ ...base, id: 1, time: '20:00', status: 'SCHEDULED', score: { h: 0, a: 0 } }} onClick={() => {}} /></Frame>
);

export const Live = () => (
  <Frame><MatchCard match={{ ...base, id: 2, home: 'AS FAR', away: 'RS Berkane', homeLogo: '⚫', awayLogo: '🟠', status: 'LIVE_2ND_HALF', minute: 67, score: { h: 2, a: 1 } }} onClick={() => {}} /></Frame>
);

export const Finished = () => (
  <Frame><MatchCard match={{ ...base, id: 3, home: 'FUS Rabat', away: 'MAS Fès', homeLogo: '🔵', awayLogo: '🟡', status: 'FINISHED', score: { h: 0, a: 0 } }} onClick={() => {}} /></Frame>
);

export const NoSpoiler = () => (
  <Frame><MatchCard noSpoiler match={{ ...base, id: 4, status: 'LIVE_1ST_HALF', minute: 23, score: { h: 1, a: 0 } }} onClick={() => {}} /></Frame>
);

export const MatchList = () => (
  <Frame>
    <MatchCard match={{ ...base, id: 5, status: 'LIVE_1ST_HALF', minute: 38, score: { h: 1, a: 1 } }} onClick={() => {}} />
    <MatchCard match={{ ...base, id: 6, home: 'Hassania Agadir', away: 'Olympic Safi', homeLogo: '🔴', awayLogo: '🔵', time: '18:00', status: 'SCHEDULED', score: { h: 0, a: 0 } }} onClick={() => {}} />
    <MatchCard match={{ ...base, id: 7, home: 'IR Tanger', away: 'Difaâ El Jadida', homeLogo: '🔵', awayLogo: '🟢', status: 'FINISHED', score: { h: 3, a: 2 } }} onClick={() => {}} />
  </Frame>
);
