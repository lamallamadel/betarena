import React from 'react';

/** Couleurs des clubs de Botola. Un autre club reçoit toujours la même couleur de la palette. */
const CLUB_COLORS: Record<string, string> = {
    'Raja CA': '#0f9347', 'Wydad AC': '#c8102e', 'AS FAR': '#17191c', 'RS Berkane': '#f47c20',
    'FUS Rabat': '#d9252b', 'MAS Fès': '#f2b705', 'OC Safi': '#1c4fa1', 'HUS Agadir': '#b3202c',
};
const PALETTE = ['#1c4fa1', '#0f7f86', '#6b3fa0', '#a83258', '#3f6b21', '#8a4b1a', '#30465c', '#b3202c'];

const colorOf = (club: string) =>
    CLUB_COLORS[club] ?? PALETTE[[...club].reduce((sum, char) => sum + char.charCodeAt(0), 0) % PALETTE.length];

export const Jersey: React.FC<{ club: string; className?: string }> = ({ club, className = 'size-10' }) => (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={`shrink-0 ${className}`}>
        <path d="M14 4 4 10l4 8 4-2v20h16V16l4 2 4-8-10-6c-1 3-3 4-6 4s-5-1-6-4Z" fill={colorOf(club)} />
        <path d="M20 8c3 0 5-1 6-4l10 6-4 8-4-2v20h-8Z" fill="#fff" fillOpacity=".22" />
        <path d="M14 4 4 10l4 8 4-2v20h16V16l4 2 4-8-10-6c-1 3-3 4-6 4s-5-1-6-4Z" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
);
