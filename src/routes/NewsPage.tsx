import React, { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PageHero } from '../components/layout/PageHero';
import { PHOTOS } from '../components/ui/photos';
import { TabStrip } from '../components/ui/TabStrip';
import { ArticleRow, ArticleTile } from '../features/news/components/ArticleLinks';
import { useNews } from '../features/news/hooks/useNews';
import { NEWS_CATEGORIES } from '../features/news/types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const PAGE_SIZE = 15;
/** Une grande photo et deux petites ; avec moins de trois articles, une seule. */
const FEATURED = 3;

export const NewsPage: React.FC = () => {
    const { t } = useTranslation();
    useDocumentTitle(t('nav.news'));
    const [searchParams, setSearchParams] = useSearchParams();
    const category = NEWS_CATEGORIES.find((c) => c === searchParams.get('rubrique')) ?? null;
    const [max, setMax] = useState(PAGE_SIZE);
    const { articles, loading, hasMore } = useNews({ max, category });
    const featured = articles.slice(0, articles.length >= FEATURED ? FEATURED : 1);
    const others = articles.slice(featured.length);

    return (
        <div className="flex flex-1 flex-col bg-surface">
            {(loading || articles.length > 0) && <h1 className="sr-only">{t('nav.news')}</h1>}
            <TabStrip
                label={t('news.categories')}
                tabs={(['all', ...NEWS_CATEGORIES] as const).map((value) => ({ value, label: t(`news.category.${value}`) }))}
                selected={category ?? 'all'}
                onSelect={(value) => { setMax(PAGE_SIZE); setSearchParams(value === 'all' ? {} : { rubrique: value }, { replace: true }); }}
            />
            {loading && <p className="px-4 py-10 text-muted">{t('common.loading')}</p>}
            {!loading && articles.length === 0 && (
                <PageHero title={t('news.emptyTitle')} subtitle={t('news.emptyText')} photo={PHOTOS.duel} />
            )}
            {featured.length > 0 && (
                <div className={`grid gap-0.5 border-b border-line bg-line ${featured.length === FEATURED ? 'grid-cols-2 md:grid-cols-[2.4fr_1fr] md:grid-rows-2' : ''}`}>
                    {featured.map((article, index) => (
                        <div key={article.slug} className={`grid ${index === 0 ? 'min-h-84 max-md:col-span-full md:row-span-full md:min-h-140' : ''}`}>
                            <ArticleTile article={article} large={index === 0} />
                        </div>
                    ))}
                </div>
            )}
            {others.length > 0 && <ul className="divide-y divide-line border-b border-line">{others.map((article) => <li key={article.slug}><ArticleRow article={article} /></li>)}</ul>}
            {hasMore && <button type="button" onClick={() => setMax((n) => n + PAGE_SIZE)} className="min-h-14 border-b border-line px-4 font-semibold text-accent hover:bg-surface-2">{t('news.more')}</button>}
        </div>
    );
};
