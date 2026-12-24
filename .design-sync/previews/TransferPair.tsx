import React from 'react';
import { TransferPair } from 'funkora';
// Noms et prix inventés
const none = () => {};
const a = { id: 'a', name: 'R. Senhaji', club: 'Wydad AC', position: 'MID', price: 8.5 } as const;
const b = { id: 'b', name: 'T. Alaoui', club: 'FUS Rabat', position: 'MID', price: 7 } as const;
export const Gratuit = () => <TransferPair number={1} transfer={{ out: a, in: b, isGone: false, cost: 0 }} onUndo={none} />;
export const Payant = () => <TransferPair number={2} transfer={{ out: b, in: a, isGone: false, cost: 4 }} onUndo={none} />;
