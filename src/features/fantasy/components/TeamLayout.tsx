import React from 'react';

interface TeamLayoutProps {
    /** Au-dessus du terrain sur mobile, en haut de la colonne de gauche ensuite. */
    top?: React.ReactNode;
    pitch: React.ReactNode;
    /** Sous le terrain sur mobile, dans la colonne de gauche ensuite. */
    side: React.ReactNode;
    /** Colonne de droite à partir de 1280 px, sous le reste avant. */
    panel?: React.ReactNode;
}

export const TeamLayout: React.FC<TeamLayoutProps> = ({ top, pitch, side, panel }) => (
    <div className="flex flex-1 flex-col md:grid md:grid-cols-[18rem_1fr] md:grid-rows-[auto_auto_1fr] xl:grid-cols-[18rem_1fr_22rem] xl:grid-rows-[auto_1fr]">
        <div className="md:col-start-1 md:row-start-1">{top}</div>
        <div className="min-w-0 border-line md:col-start-2 md:row-span-2 md:row-start-1 md:border-s xl:border-e">{pitch}</div>
        <div className="md:col-start-1 md:row-start-2">{side}</div>
        {panel && <aside className="border-line max-xl:border-t md:max-xl:col-span-full xl:col-start-3 xl:row-span-2 xl:row-start-1">
            {/* Reste à l'écran avec son propre défilement : on peut toujours glisser une carte vers le terrain */}
            <div className="xl:sticky xl:top-[var(--bar-top)] xl:max-h-[calc(100dvh-var(--bar-top))] xl:overflow-y-auto">{panel}</div>
        </aside>}
    </div>
);
