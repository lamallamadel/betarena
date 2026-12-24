import React from 'react';
import { PackRow } from 'funkora';
// Joueurs et prix inventés : 2 gardiens, 5 défenseurs, 5 milieux, 3 attaquants
const squad = (key: string, prices: Record<'GK' | 'DEF' | 'MID' | 'FWD', number[]>) =>
    Object.entries(prices).flatMap(([position, list]) => list.map((price, i) => ({ id: `${key}-${position}-${i}`, name: '', club: '', position, price })));
const verrou = squad('v', { GK: [7, 5], DEF: [8.5, 8, 7.5, 7, 5], MID: [7, 6.5, 5.5, 4.5, 4.5], FWD: [8, 8, 6] });
const tiki = squad('t', { GK: [5, 4], DEF: [6, 5.5, 4.5, 4, 4], MID: [10.5, 10, 9.5, 7, 5], FWD: [9.5, 8.5, 6] });
const players: any = new Map([...verrou, ...tiki].map((p) => [p.id, p]));
const pack = (id: string, name: string, style: string, formation: any, list: { id: string }[]) => ({ id, name, style, formation, ids: list.map((p) => p.id), options: [], published: true });
export const Liste = () => <ul>
    <PackRow pack={pack('verrou', 'Le Verrou', 'Défendre d’abord', '5-3-2', verrou)} players={players} />
    <PackRow pack={pack('tiki', 'Tiki-taka', 'Le jeu au milieu', '4-3-3', tiki)} players={players} />
</ul>;
