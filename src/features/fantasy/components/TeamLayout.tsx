import React from 'react';

interface TeamLayoutProps {
    pitch: React.ReactNode;
    /** Sous le terrain sur mobile, à sa gauche ensuite. */
    side: React.ReactNode;
    /** Colonne de droite à partir de 1280 px, sous le reste avant. */
    panel?: React.ReactNode;
    /** Hauteur des barres collées en haut sur grand écran, sous lesquelles la colonne de droite s'arrête. */
    stripHeight?: string;
}

/** Banc, terrain et panneau côte à côte sur grand écran ; le terrain d'abord sur mobile. */
export const TeamLayout: React.FC<TeamLayoutProps> = ({ pitch, side, panel, stripHeight = '0px' }) => (
    <div className="flex flex-col md:grid md:grid-cols-[18rem_1fr] xl:grid-cols-[22.5rem_35rem_1fr]" style={{ '--strip-top': `calc(var(--bar-top) + ${stripHeight})` } as React.CSSProperties}>
        <div className="min-w-0 border-line md:col-start-2 md:row-start-1 md:border-s xl:border-e">{pitch}</div>
        <div className="md:col-start-1 md:row-start-1">{side}</div>
        {panel && <aside className="min-w-0 border-line max-xl:border-t md:max-xl:col-span-full xl:col-start-3 xl:row-start-1">
            <div className="xl:sticky xl:top-(--strip-top) xl:h-[calc(100dvh-var(--strip-top))] xl:overflow-y-auto">{panel}</div>
        </aside>}
    </div>
);
