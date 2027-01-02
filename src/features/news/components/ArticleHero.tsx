import React from 'react';
import type { NewsCategory } from '../types';
import { ArticleImage } from './ArticleImage';

interface ArticleHeroProps {
    image: string;
    category: NewsCategory;
    /** Nom affiché de la rubrique. */
    label: string;
    title: string;
    lang: string;
    dir: 'ltr' | 'rtl';
    meta: React.ReactNode;
}

/** Grande photo et titre d'un article. Reste sombre dans les deux thèmes. */
export const ArticleHero: React.FC<ArticleHeroProps> = ({ image, category, label, title, lang, dir, meta }) => (
    <header data-theme="dark" className="relative isolate flex min-h-80 items-end overflow-hidden border-b border-line bg-app text-ink md:min-h-[32rem]">
        <ArticleImage eager src={image} category={category} className="absolute inset-0 -z-20 size-full" />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-app/10 via-app/40 to-app/95" />
        <div className="w-full px-4 py-6 lg:px-6">
            <CategoryTag>{label}</CategoryTag>
            <h1 lang={lang} dir={dir} className="max-w-5xl pt-3 text-5xl leading-none font-extrabold text-balance md:text-7xl rtl:text-right ltr:text-left">{title}</h1>
            <p className="pt-3">{meta}</p>
        </div>
    </header>
);

export const CategoryTag: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span className="inline-block bg-app px-2.5 py-1 text-sm font-semibold text-ink">{children}</span>
);
