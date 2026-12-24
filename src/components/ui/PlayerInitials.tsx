import React from 'react';

interface PlayerInitialsProps {
    name: string;
    avatar?: string | null;
}

/** Avatar du joueur, ou ses initiales s'il n'en a pas. Décoratif : le nom est écrit à côté. */
export const PlayerInitials: React.FC<PlayerInitialsProps> = ({ name, avatar }) => (
    <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center leading-none ${avatar ? 'text-2xl' : 'rounded-full bg-surface-2 text-sm font-bold text-ink'}`}>
        {avatar || [...name.trim()].slice(0, 2).join('').toUpperCase()}
    </span>
);
