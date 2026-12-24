import React from 'react';

/** Titre des écrans d'équipe : journée, délai, et formation à côté. */
export const TeamHeading: React.FC<{ title: string; subtitle: string; icon?: React.ReactNode; children?: React.ReactNode }> = ({ title, subtitle, icon, children }) => (
    <div className="flex items-center gap-3 xl:gap-8">
        {icon}
        <div className="min-w-0 flex-1">
            <h1 className="text-xl leading-6 font-extrabold xl:text-2xl">{title}</h1>
            <p className="text-sm text-muted">{subtitle}</p>
        </div>
        {children}
    </div>
);
