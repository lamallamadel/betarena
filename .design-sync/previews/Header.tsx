import React from 'react';
import { Header } from 'funkora';

// Fixed nav; the transformed frame keeps it in the cell. photoURL is inlined (no network in previews).
const AVATAR = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="20" fill="#334155"/><text x="20" y="27" font-size="20" text-anchor="middle">🦁</text></svg>');
const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ position: 'relative', width: 720, height: 72, transform: 'translateZ(0)' }}>{children}</div>
);

export const SignedIn = () => <Frame><Header user={{ displayName: 'Yassine_RCA', photoURL: AVATAR, level: 7, coins: 2450, xp: 6820 }} onOpenShop={() => {}} /></Frame>;
export const Guest = () => <Frame><Header user={null} onOpenShop={() => {}} /></Frame>;
