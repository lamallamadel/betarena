import React from 'react';
import { PitchField } from '../../../components/ui/PitchField';

interface Player {
    name: string;
    num: number;
    x: number;
    y: number;
    pos?: string;
}

interface SoccerPitchProps {
    starters: Player[];
    /** Les positions de l'équipe extérieure sont enregistrées à l'envers (y de 100 à 0). */
    isHome: boolean;
    /** Buteurs, en jaune. Absent : terrain de l'interface actuelle, où le jaune est au gardien. */
    scorers?: string[];
}

/** Demi-hauteur d'un joueur (maillot et nom) : gardien et attaquants restent entiers, même sur un petit terrain. */
const HALF = '2rem';

/** Terrain vu de dessus, l'équipe attaque vers le haut. */
export const SoccerPitch: React.FC<SoccerPitchProps> = ({ starters, isHome, scorers }) => {
    // y le plus bas du terrain = gardien
    const placed = starters.map((p) => ({ ...p, y: isHome ? p.y : 100 - p.y }));
    const keeperY = Math.max(...placed.map((p) => p.y));

    const shirt = (p: Player) => (scorers?.includes(p.name) ? 'fill-[#ffcb3d]' : p.y !== keeperY ? 'fill-[#0a0f14]' : scorers ? 'fill-[#1d5f8a]' : 'fill-[#e3a008]');

    return (
        <div className="@container">
        <PitchField className="aspect-[4/5] @md:aspect-[5/4]">
            <ul>
                {placed.map((p) => (
                    <li key={`${p.num}-${p.name}`} className="absolute flex w-20 -translate-1/2 flex-col items-center" style={{ left: `${p.x}%`, top: `calc(${HALF} + (100% - 2 * ${HALF}) * ${p.y / 100})` }}>
                        <span className="relative grid size-10 place-items-center">
                            <svg viewBox="0 0 40 40" aria-hidden="true" className={`absolute inset-0 ${shirt(p)}`} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round">
                                <path d="M14 4 4 10l4 8 4-2v20h16V16l4 2 4-8-10-6c-1 3-3 4-6 4s-5-1-6-4Z" />
                            </svg>
                            <span className={`relative pt-1 font-display text-sm font-bold ${scorers?.includes(p.name) ? 'text-[#0a0f14]' : ''}`}>{p.num}</span>
                        </span>
                        <bdi className="max-w-full truncate bg-[#0a0f14]/80 px-1.5 text-sm font-semibold">{p.name}</bdi>
                    </li>
                ))}
            </ul>
        </PitchField>
        </div>
    );
};
