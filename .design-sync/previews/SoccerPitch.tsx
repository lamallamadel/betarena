import React from 'react';
import { SoccerPitch } from 'funkora';

// Home 4-3-3 and away 4-2-3-1 from the app's mock lineups (x/y are % positions).
const HOME = [
  { name: 'Donnarumma', num: 99, x: 50, y: 90 }, { name: 'Hakimi', num: 2, x: 85, y: 70 }, { name: 'Marquinhos', num: 5, x: 65, y: 75 },
  { name: 'Pacho', num: 51, x: 35, y: 75 }, { name: 'Nuno Mendes', num: 25, x: 15, y: 70 }, { name: 'Vitinha', num: 17, x: 50, y: 55 },
  { name: 'Z-Emery', num: 33, x: 70, y: 50 }, { name: 'Neves', num: 87, x: 30, y: 50 }, { name: 'Dembélé', num: 10, x: 80, y: 25 },
  { name: 'Barcola', num: 29, x: 20, y: 25 }, { name: 'Muani', num: 23, x: 50, y: 20 },
];
const AWAY = [
  { name: 'Rulli', num: 1, x: 50, y: 10 }, { name: 'Balerdi', num: 5, x: 40, y: 25 }, { name: 'Cornelius', num: 3, x: 60, y: 25 },
  { name: 'Murillo', num: 62, x: 80, y: 30 }, { name: 'Merlin', num: 29, x: 20, y: 30 }, { name: 'Hojbjerg', num: 23, x: 40, y: 45 },
  { name: 'Rabiot', num: 25, x: 60, y: 45 }, { name: 'Greenwood', num: 10, x: 20, y: 70 }, { name: 'Henrique', num: 44, x: 80, y: 70 },
  { name: 'Harit', num: 11, x: 50, y: 65 }, { name: 'Wahi', num: 9, x: 50, y: 85 },
];
const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ width: 340, padding: 10 }}>{children}</div>
);

export const HomeLineup = () => <Frame><SoccerPitch starters={HOME} isHome /></Frame>;
export const AwayLineup = () => <Frame><SoccerPitch starters={AWAY} isHome={false} /></Frame>;
