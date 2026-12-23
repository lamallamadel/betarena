import React from 'react';
import { ToastNotification } from 'funkora';

// The toast is position:fixed; the transformed frame becomes its containing block so it stays in the cell.
const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950 relative" style={{ width: 420, height: 150, transform: "translateZ(0)" }}>{children}</div>
);

export const Success = () => <Frame><ToastNotification show type="success" message="Pari validé ! -50 coins" /></Frame>;
export const Warning = () => <Frame><ToastNotification show type="warning" message="Le pronostic 1N2 est verrouillé après le coup d'envoi" /></Frame>;
export const Error = () => <Frame><ToastNotification show type="error" message="Solde insuffisant" /></Frame>;
export const Info = () => <Frame><ToastNotification show type="info" message="Nouveau badge débloqué : Pronostiqueur" /></Frame>;
