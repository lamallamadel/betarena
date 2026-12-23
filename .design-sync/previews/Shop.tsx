import React from 'react';
import { Shop } from 'funkora';

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ width: 400, display: 'flex', flexDirection: 'column' }}>{children}</div>
);
const noop = async () => {};
const profile = (coins: number, inventory: string[] = []) => ({ uid: 'u1', pseudo: 'Yassine_RCA', coins, level: 5, xp: 4200, dailyShareCount: 0, lastShareDate: '', inventory } as any);

export const BonusAvailable = () => <Frame><Shop profile={profile(1450, ['badge_ultra'])} onBuy={noop} onClaimBonus={noop} isBonusAvailable /></Frame>;
export const BonusClaimed = () => <Frame><Shop profile={profile(320)} onBuy={noop} onClaimBonus={noop} isBonusAvailable={false} /></Frame>;
