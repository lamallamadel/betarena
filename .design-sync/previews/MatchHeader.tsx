import React from 'react';
import { MatchHeader } from 'funkora';

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ width: 400, padding: '4px 0 12px' }}>{children}</div>
);
const base = { id: 'm1', home: 'Raja', away: 'Wydad', homeLogo: '🟢', awayLogo: '🔴', league: 'Botola Pro', competition: 'Botola Pro' } as any;

export const PreMatch = () => <Frame><MatchHeader match={{ ...base, status: 'PRE_MATCH', minute: 0, score: { h: 0, a: 0 } }} goalAnimation={null} /></Frame>;
export const Live = () => <Frame><MatchHeader match={{ ...base, status: 'LIVE_2ND_HALF', minute: 72, score: { h: 1, a: 1 } }} goalAnimation={null} /></Frame>;
export const GoalHome = () => <Frame><MatchHeader match={{ ...base, status: 'LIVE_2ND_HALF', minute: 81, score: { h: 2, a: 1 } }} goalAnimation="HOME" /></Frame>;
export const Finished = () => <Frame><MatchHeader match={{ ...base, status: 'FINISHED', minute: 90, score: { h: 2, a: 1 } }} goalAnimation={null} /></Frame>;
