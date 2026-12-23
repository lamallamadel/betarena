import React from 'react';
import { ProgressBar } from 'funkora';

const Frame = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ width: 320, padding: 16 }}>
    <div className="text-[10px] font-black text-slate-500 uppercase" style={{ marginBottom: 8 }}>{label}</div>
    {children}
  </div>
);

export const XpProgress = () => <Frame label="Niveau 4 · 640 / 1000 XP"><ProgressBar value={64} /></Frame>;
export const Colors = () => (
  <div className="bg-slate-950" style={{ width: 320, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
    <ProgressBar value={25} />
    <ProgressBar value={55} color="bg-yellow-500" />
    <ProgressBar value={80} color="bg-indigo-500" />
    <ProgressBar value={100} color="bg-red-500" />
  </div>
);
