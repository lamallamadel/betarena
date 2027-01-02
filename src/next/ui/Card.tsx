import React from 'react';

interface CardProps {
    title?: string;
    /** Précision à droite du titre. */
    aside?: React.ReactNode;
    /** featured : la carte mise en avant de l'écran (le match à l'affiche). */
    tone?: 'card' | 'featured';
    className?: string;
    children: React.ReactNode;
}

/**
 * Carte de la nouvelle interface : crème et très arrondie dans le thème jeu, bordée dans les thèmes jour et nuit.
 * data-tone redonne aux couleurs habituelles (text-ink, text-muted, bg-surface-2…) les valeurs lisibles sur la carte.
 */
export const Card: React.FC<CardProps> = ({ title, aside, tone = 'card', className = '', children }) => (
    <section data-tone={tone} className={`overflow-hidden rounded-xl border border-line bg-surface text-ink ${className}`}>
        {title && (
            <header className="flex items-baseline justify-between gap-3 px-4 pt-3 pb-1">
                <h2 className="text-lg leading-tight font-bold">{title}</h2>
                {aside && <span className="shrink-0 text-sm text-muted">{aside}</span>}
            </header>
        )}
        {children}
    </section>
);
