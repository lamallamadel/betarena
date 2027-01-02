import React from 'react';

/** Message d'une page ou d'un bloc sans contenu. */
export const Notice: React.FC<{ title: string; text: string; children?: React.ReactNode }> = ({ title, text, children }) => (
    <div className="px-4 py-14 lg:px-6">
        <h2 className="text-3xl font-extrabold">{title}</h2>
        <p className="max-w-2xl pt-1 text-muted">{text}</p>
        {children}
    </div>
);
