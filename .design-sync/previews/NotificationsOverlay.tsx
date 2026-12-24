import React from 'react';
import { NotificationsOverlay } from 'funkora';

// Absolutely positioned (top-24 inside the app shell); the frame stands in for the max-w-md shell.
export const Open = () => (
  <div className="bg-slate-950" style={{ position: 'relative', width: 420, height: 620 }}>
    <NotificationsOverlay onClose={() => {}} items={[
      { id: '1', title: 'Gagné : +210', text: 'Raja CA – Wydad AC · Raja CA', time: '12 déc.', isGood: true },
      { id: '2', title: 'Perdu', text: 'AS FAR – RS Berkane · Nul', time: '11 déc.' },
    ]} />
  </div>
);
