import React from 'react';

interface BlockProps {
    title: string;
    /** Précision ou action à droite du titre. */
    aside?: React.ReactNode;
    className?: string;
    children: React.ReactNode;
}

/** Titre posé sur le fond de l'app, au-dessus de ses cartes. */
export const Block: React.FC<BlockProps> = ({ title, aside, className = '', children }) => (
    <section className={`min-w-0 ${className}`}>
        <header className="flex items-baseline justify-between gap-3 px-1 pb-2">
            <h2 className="text-lg leading-tight font-bold">{title}</h2>
            {aside && <span className="text-end text-sm text-muted">{aside}</span>}
        </header>
        {children}
    </section>
);
