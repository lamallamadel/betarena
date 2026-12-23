import React from 'react';
import { Leaderboard } from 'funkora';

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ width: 400, display: 'flex', flexDirection: 'column' }}>{children}</div>
);
const me = { uid: 'u1', pseudo: 'Yassine_RCA', coins: 1950, level: 5, xp: 4200, dailyShareCount: 1, lastShareDate: '2026-12-10' };

export const WithCurrentUser = () => <Frame><Leaderboard profile={me} /></Frame>;
export const Guest = () => <Frame><Leaderboard profile={null} /></Frame>;
