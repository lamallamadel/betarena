import React from 'react';

/** Titre d'un bloc de page : pleine largeur, souligné d'une ligne. */
export const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <h2 className="flex min-h-14 items-center border-b border-line px-4 text-2xl font-extrabold">{children}</h2>
);
