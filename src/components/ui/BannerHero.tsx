import React from 'react';

interface BannerHeroProps {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    children?: React.ReactNode;
}

/** Bandeau vert des jeux (Fantazia, Blitz) ; reste sombre dans les deux thèmes. */
export const BannerHero: React.FC<BannerHeroProps> = ({ title, subtitle, children }) => (
    <section data-theme="dark" className="flex min-h-42 flex-wrap items-end justify-between gap-x-8 gap-y-4 bg-[#0b5a3c] px-4 py-6 text-white lg:px-6">
        <div>
            <h1 className="text-5xl leading-none font-extrabold md:text-7xl">{title}</h1>
            {subtitle && <div className="pt-2 md:text-lg">{subtitle}</div>}
        </div>
        {children}
    </section>
);
