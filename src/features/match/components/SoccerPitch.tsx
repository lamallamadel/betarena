import React from 'react';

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
}

/** Terrain vu de dessus, l'équipe attaque vers le haut. */
export const SoccerPitch: React.FC<SoccerPitchProps> = ({ starters, isHome }) => {
    // y le plus bas du terrain = gardien
    const placed = starters.map((p) => ({ ...p, y: isHome ? p.y : 100 - p.y }));
    const keeperY = Math.max(...placed.map((p) => p.y));

    return (
        <div dir="ltr" className="relative aspect-[4/5] w-full overflow-hidden bg-[repeating-linear-gradient(180deg,#0d6644_0_12.5%,#0b5a3c_12.5%_25%)] text-white sm:aspect-[5/4]">
            <div aria-hidden="true" className="absolute inset-[3%] border-2 border-white/45">
                <div className="absolute inset-x-0 top-1/2 border-t-2 border-white/45" />
                <div className="absolute top-1/2 left-1/2 aspect-square w-[28%] -translate-1/2 rounded-full border-2 border-white/45" />
                <div className="absolute inset-x-[27%] -top-0.5 h-[15%] border-2 border-white/45" />
                <div className="absolute inset-x-[27%] -bottom-0.5 h-[15%] border-2 border-white/45" />
            </div>
            <ul>
                {placed.map((p) => (
                    <li key={`${p.num}-${p.name}`} className="absolute flex w-20 -translate-1/2 flex-col items-center" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                        <span className="relative grid size-10 place-items-center">
                            <svg viewBox="0 0 40 40" aria-hidden="true" className={`absolute inset-0 ${p.y === keeperY ? 'fill-[#e3a008]' : 'fill-[#0a0f14]'}`} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round">
                                <path d="M14 4 4 10l4 8 4-2v20h16V16l4 2 4-8-10-6c-1 3-3 4-6 4s-5-1-6-4Z" />
                            </svg>
                            <span className="relative pt-1 font-display text-sm font-bold">{p.num}</span>
                        </span>
                        <bdi className="max-w-full truncate bg-[#0a0f14]/80 px-1.5 text-sm font-semibold">{p.name}</bdi>
                    </li>
                ))}
            </ul>
        </div>
    );
};
