import React from 'react';

interface PageHeroProps {
    title: string;
    logo?: React.ReactNode;
    subtitle?: React.ReactNode;
    action?: React.ReactNode;
}

/** Grand titre sur la photo du stade (compétition, équipe). Reste sombre dans les deux thèmes. */
export const PageHero: React.FC<PageHeroProps> = ({ title, logo, subtitle, action }) => (
    <section data-theme="dark" className="relative isolate flex min-h-48 items-end overflow-hidden border-b border-line bg-app text-ink md:min-h-64">
        <img src="/images/terrain-nuit.webp" alt="" className="absolute inset-0 -z-20 size-full object-cover object-bottom" />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-app/50 via-app/35 to-app/85" />
        <div className="flex w-full flex-wrap items-end justify-between gap-x-6 gap-y-4 px-4 py-6 lg:px-6">
            <div className="flex min-w-0 items-center gap-4">
                {logo && <span className="shrink-0">{logo}</span>}
                <div className="min-w-0">
                    <h1 className="text-5xl leading-none font-extrabold text-balance md:text-7xl"><bdi>{title}</bdi></h1>
                    {subtitle && <p className="pt-2 md:text-lg">{subtitle}</p>}
                </div>
            </div>
            {action}
        </div>
    </section>
);
