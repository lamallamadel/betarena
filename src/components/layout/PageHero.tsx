import React from 'react';
import { PHOTOS, type Photo } from '../ui/photos';

interface PageHeroProps {
    title: string;
    logo?: React.ReactNode;
    subtitle?: React.ReactNode;
    action?: React.ReactNode;
    photo?: Photo;
}

/** Grand titre sur la photo du stade (compétition, équipe). Reste sombre dans les deux thèmes. */
export const PageHero: React.FC<PageHeroProps> = ({ title, logo, subtitle, action, photo = PHOTOS.night }) => (
    <section data-theme="dark" className="relative isolate flex min-h-48 items-end overflow-hidden border-b border-line bg-app text-ink md:min-h-64">
        <img src={photo.src} alt="" className={`absolute inset-0 -z-20 size-full object-cover ${photo.position}`} />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-app/45 via-app/65 to-app/90" />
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
