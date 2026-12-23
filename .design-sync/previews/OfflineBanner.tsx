import React from 'react';
import { OfflineBanner } from 'funkora';

// position:fixed banner; the transformed frame keeps it inside the cell.
const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ position: 'relative', width: 448, height: 140, transform: 'translateZ(0)' }}>{children}</div>
);
const online = { isOnline: true, consecutiveFailures: 0 };

export const Warning = () => <Frame><OfflineBanner apiHealth={online} staleness={{ isFresh: false, minutesSinceUpdate: 12, severity: 'warning' }} onRetry={() => {}} /></Frame>;
export const Stale = () => <Frame><OfflineBanner apiHealth={online} staleness={{ isFresh: false, minutesSinceUpdate: 135, severity: 'stale', message: 'Les scores en direct peuvent être retardés' }} onRetry={() => {}} /></Frame>;
export const Offline = () => (
  <Frame>
    <OfflineBanner
      apiHealth={{ isOnline: false, consecutiveFailures: 4, estimatedRecoveryTime: Date.now() + 5 * 60000 }}
      staleness={{ isFresh: false, minutesSinceUpdate: 45, severity: 'critical' }}
      onRetry={() => {}}
    />
  </Frame>
);
