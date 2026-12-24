import React from 'react';

/** En-tête simple d'une page : titre, phrase d'aide et action à droite. */
export const PageTitle: React.FC<{ title: string; intro?: string; children?: React.ReactNode }> = ({ title, intro, children }) => (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line px-4 pt-8 pb-5 lg:px-6">
        <div>
            <h1 className="text-5xl leading-none font-extrabold">{title}</h1>
            {intro && <p className="max-w-2xl pt-2 text-muted">{intro}</p>}
        </div>
        {children}
    </div>
);
