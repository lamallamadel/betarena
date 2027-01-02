import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import { PATHS } from '../../../routes/paths';
import { localizedText } from '../news';
import type { Article } from '../types';
import { CategoryTag } from './ArticleHero';
import { ArticleImage } from './ArticleImage';

const useText = (article: Article) => localizedText(article, useTranslation().i18n.language);

/** Grande vignette : le titre est posé sur la photo. */
export const ArticleTile: React.FC<{ article: Article; large?: boolean }> = ({ article, large = false }) => {
    const { t } = useTranslation();
    const { text, lang, dir } = useText(article);
    return (
        <Link to={PATHS.article(article.slug)} data-theme="dark" className="group relative isolate flex min-h-52 items-end overflow-hidden bg-app text-ink focus-visible:-outline-offset-4">
            <ArticleImage eager src={article.image_url} category={article.category} className="absolute inset-0 -z-20 size-full" />
            <div className="absolute inset-0 -z-10 bg-linear-to-b from-app/5 via-app/30 to-app/95" />
            <div className="w-full p-4 lg:p-5">
                <CategoryTag>{t([`news.category.${article.category}`, 'nav.newsShort'])}</CategoryTag>
                <h2 lang={lang} className={`pt-2.5 leading-none font-extrabold text-balance group-hover:underline ${large ? 'text-4xl md:text-6xl' : 'text-2xl md:text-3xl'}`}><bdi dir={dir}>{text.title}</bdi></h2>
            </div>
        </Link>
    );
};

/** Ligne de la liste : photo, rubrique, titre et résumé. */
export const ArticleRow: React.FC<{ article: Article }> = ({ article }) => {
    const { t } = useTranslation();
    const { text, lang, dir } = useText(article);
    return (
        <Link to={PATHS.article(article.slug)} className="group flex gap-4 p-4 hover:bg-surface-2 md:gap-6 md:p-5">
            <ArticleImage src={article.image_url} category={article.category} className="h-21 w-28 shrink-0 md:h-38 md:w-65" />
            <span className="min-w-0">
                <span className="block text-sm font-semibold text-accent">{t([`news.category.${article.category}`, 'nav.newsShort'])}</span>
                <span lang={lang} className="block pt-1 font-display text-xl leading-tight font-bold group-hover:underline md:text-3xl"><bdi dir={dir}>{text.title}</bdi></span>
                <span lang={lang} className="pt-2 text-muted max-md:hidden md:block"><bdi dir={dir}>{text.summary}</bdi></span>
            </span>
        </Link>
    );
};

/** Bloc de colonne latérale. Rien à lire : le bloc disparaît. */
export const ArticleTeasers: React.FC<{ title: string; articles: Article[]; showAll?: boolean }> = ({ title, articles, showAll = false }) => {
    const { t, i18n } = useTranslation();
    if (articles.length === 0) return null;
    return (
        <section className="border-line not-first:border-t">
            <SectionTitle>{title}</SectionTitle>
            <ul className="divide-y divide-line">
                {articles.map((article) => {
                    const { text, lang, dir } = localizedText(article, i18n.language);
                    return (
                        <li key={article.slug}>
                            <Link to={PATHS.article(article.slug)} className="group flex gap-3.5 px-4 py-3.5 hover:bg-surface-2">
                                <ArticleImage src={article.image_url} category={article.category} className="h-19 w-28 shrink-0" />
                                <span lang={lang} className="min-w-0 font-display text-xl leading-tight font-bold group-hover:underline"><bdi dir={dir}>{text.title}</bdi></span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
            {showAll && <Link to={PATHS.news} className="flex min-h-12 items-center border-t border-line px-4 font-semibold text-accent hover:bg-surface-2">{t('news.all')}</Link>}
        </section>
    );
};
