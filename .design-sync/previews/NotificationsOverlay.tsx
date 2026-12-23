import React from 'react';
import { NotificationsOverlay } from 'funkora';

// Absolutely positioned (top-24 inside the app shell); the frame stands in for the max-w-md shell.
export const Open = () => (
  <div className="bg-slate-950" style={{ position: 'relative', width: 420, height: 620 }}>
    <NotificationsOverlay onClose={() => {}} />
  </div>
);
