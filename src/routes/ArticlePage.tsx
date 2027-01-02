import React from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MessagePage } from '../components/layout/MessagePage';
import { StandingsTable } from '../components/standings';
import { SectionTitle } from '../components/ui/SectionTitle';
import { useMyPredictions } from '../features/betting/hooks/useMyPredictions';
import { competitionById } from '../features/competition/competitions';
import { splitFixtures } from '../features/competition/fixtures';
import { useFixtures } from '../features/competition/hooks/useFixtures';
import { useStandings } from '../features/competition/hooks/useStandings';
import { MatchRow } from '../features/match';
import { is1N2Open } from '../features/match/status';
import { ArticleBody } from '../features/news/components/ArticleBody';
import { ArticleHero } from '../features/news/components/ArticleHero';
import { ArticleTeasers } from '../features/news/components/ArticleLinks';
import { useArticle } from '../features/news/hooks/useArticle';
import { useNews } from '../features/news/hooks/useNews';
import { localizedText, readingMinutes } from '../features/news/news';
import type { Article } from '../features/news/types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { intlLocale } from '../i18n';
import { PATHS } from './paths';

const ALSO_READ = 3;
const NEXT_MATCHES = 2;
const STANDINGS_ROWS = 5;

/** Prochains matchs de l'équipe liée à l'article, sinon de sa compétition. */
const RelatedMatches: React.FC<{ article: Article; userId: string }> = ({ article, userId }) => {
    const { t } = useTranslation();
    const { matches } = useFixtures(article.team_id ? 'team' : 'league', article.team_id ?? article.league_id ?? undefined);
    const predictions = useMyPredictions(userId);
    const upcoming = splitFixtures(matches).upcoming.filter((m) => is1N2Open(m)).slice(0, NEXT_MATCHES);
    if (upcoming.length === 0) return null;
    return (
        <section className="border-t border-line">
            <SectionTitle>{t('news.predict')}</SectionTitle>
            <ul className="divide-y divide-line border-b border-line">
                {upcoming.map((match) => <li key={match.id}><MatchRow match={match} hideScore={false} predictions={predictions[match.id]} /></li>)}
            </ul>
        </section>
    );
};

const LoadedArticle: React.FC<{ article: Article; userId: string }> = ({ article, userId }) => {
    const { t, i18n } = useTranslation();
    const { text, lang, dir } = localizedText(article, i18n.language);
    useDocumentTitle(text.title);
    const others = useNews({ max: ALSO_READ + 1 }).articles.filter((a) => a.slug !== article.slug).slice(0, ALSO_READ);
    const competition = competitionById(article.league_id);
    const { data: standings } = useStandings(competition?.id);
    const date = article.published_at && new Intl.DateTimeFormat(intlLocale(i18n.language), { dateStyle: 'long' }).format(article.published_at.toDate());

    return (
        <div className="flex flex-1 flex-col bg-surface">
            {article.status === 'draft' && <p role="status" className="border-b border-line px-4 py-3 font-semibold text-gold">{t('news.draft')}</p>}
            <ArticleHero
                image={article.image_url}
                category={article.category}
                label={t([`news.category.${article.category}`, 'nav.newsShort'])}
                title={text.title}
                lang={lang}
                dir={dir}
                meta={[date, t('news.minutes', { value: readingMinutes(text.body) })].filter(Boolean).join(' · ')}
            />
            <div className="flex-1 md:grid md:grid-cols-[1fr_20rem] xl:grid-cols-[1fr_24rem]">
                <div className="min-w-0">
                    <article lang={lang} dir={dir} className="mx-auto max-w-3xl px-4 py-8 md:px-8 md:py-12">
                        <p className="pb-6 text-xl font-semibold md:text-2xl">{text.summary}</p>
                        <ArticleBody body={text.body} />
                    </article>
                    {article.image_credit && <p className="mx-auto max-w-3xl px-4 pb-8 text-sm text-muted md:px-8">{t('news.photo')} <bdi>{article.image_credit}</bdi></p>}
                    <RelatedMatches article={article} userId={userId} />
                </div>
                <aside className="border-line max-md:border-t md:border-s">
                    <ArticleTeasers showAll title={t('news.alsoRead')} articles={others} />
                    {competition && standings && (
                        <section className="border-line not-first:border-t">
                            <SectionTitle>{t('home.standings', { name: competition.name })}</SectionTitle>
                            <StandingsTable compact standings={standings.standings.slice(0, STANDINGS_ROWS)} />
                            <Link to={PATHS.competition(competition.id)} className="flex min-h-12 items-center border-y border-line px-4 font-semibold text-accent hover:bg-surface-2">{t('standings.full')}</Link>
                        </section>
                    )}
                </aside>
            </div>
        </div>
    );
};

const ArticleBySlug: React.FC<{ slug: string; userId: string }> = ({ slug, userId }) => {
    const { t } = useTranslation();
    const state = useArticle(slug);
    if (state.status === 'loading') return <p className="p-6 text-muted">{t('common.loading')}</p>;
    if (state.status === 'missing') return <MessagePage title={t('news.notFoundTitle')} text={t('news.notFoundText')} />;
    return <LoadedArticle article={state.article} userId={userId} />;
};

export const ArticlePage: React.FC<{ userId: string }> = ({ userId }) => {
    const { slug = '' } = useParams();
    return <ArticleBySlug key={slug} slug={slug} userId={userId} />;
};
