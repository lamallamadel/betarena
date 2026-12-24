import React from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MessagePage } from '../components/layout/MessagePage';
import { PageHero } from '../components/layout/PageHero';
import { StandingsTable } from '../components/standings';
import { FavoriteButton } from '../components/ui/FavoriteButton';
import { photoOfLeague } from '../components/ui/photos';
import { TabStrip } from '../components/ui/TabStrip';
import { useMyPredictions } from '../features/betting/hooks/useMyPredictions';
import { competitionById, type Competition } from '../features/competition/competitions';
import { FixtureBlock } from '../features/competition/components/FixtureBlock';
import { FixtureDays } from '../features/competition/components/FixtureDays';
import { splitFixtures } from '../features/competition/fixtures';
import { useFixtures } from '../features/competition/hooks/useFixtures';
import { useStandings } from '../features/competition/hooks/useStandings';
import { LatestNews } from '../features/news/components/LatestNews';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const TABS = ['classement', 'calendrier', 'resultats'] as const;

const LoadedCompetition: React.FC<{ competition: Competition; userId: string }> = ({ competition, userId }) => {
    const { t } = useTranslation();
    useDocumentTitle(competition.name);
    const [searchParams, setSearchParams] = useSearchParams();
    const tab = TABS.find((value) => value === searchParams.get('onglet')) ?? 'classement';
    const { data: standings, loading } = useStandings(competition.id);
    const fixtures = useFixtures('league', competition.id);
    const { live, upcoming, results } = splitFixtures(fixtures.matches);
    const predictions = useMyPredictions(userId);

    return (
        <div className="flex flex-1 flex-col bg-surface">
            <PageHero
                photo={photoOfLeague(competition.id)}
                title={competition.name}
                subtitle={[
                    t(`competition.country.${competition.country}`),
                    standings && t('competition.season', { from: standings.season, to: standings.season + 1 }),
                ].filter(Boolean).join(' · ')}
                action={<FavoriteButton entityType="LEAGUE" entityId={competition.name} withLabel />}
            />
            <TabStrip
                label={t('competition.sections')}
                tabs={TABS.map((value) => ({ value, label: t(`competition.tab.${value}`) }))}
                selected={tab}
                onSelect={(value) => setSearchParams(value === 'classement' ? {} : { onglet: value }, { replace: true })}
            />
            <div className="flex-1 md:grid md:grid-cols-[1fr_20rem] xl:grid-cols-[1fr_24rem]">
                <div className="min-w-0">
                    {tab === 'classement' && (standings
                        ? <StandingsTable standings={standings.standings} />
                        : <p className="px-4 py-10 text-muted">{t(loading ? 'common.loading' : 'standings.unavailable')}</p>)}
                    {tab !== 'classement' && (fixtures.loading
                        ? <p className="px-4 py-10 text-muted">{t('common.loading')}</p>
                        : (
                            <FixtureDays
                                matches={tab === 'calendrier' ? [...live, ...upcoming] : results}
                                predictions={predictions}
                                empty={t(tab === 'calendrier' ? 'competition.noUpcoming' : 'competition.noResults')}
                            />
                        ))}
                </div>
                {/* Sur mobile, les onglets Calendrier et Résultats montrent déjà ces matchs */}
                <aside className={`border-line max-md:border-t md:border-s ${tab === 'classement' ? '' : 'max-md:hidden'}`}>
                    <FixtureBlock title={t('competition.live')} matches={live} />
                    {tab !== 'calendrier' && !fixtures.loading && <FixtureBlock title={t('competition.upcoming')} matches={upcoming.slice(0, 5)} empty={t('competition.noUpcoming')} />}
                    {tab !== 'resultats' && !fixtures.loading && <FixtureBlock title={t('competition.results')} matches={results.slice(0, 5)} empty={t('competition.noResults')} />}
                    <LatestNews leagueId={competition.id} />
                </aside>
            </div>
        </div>
    );
};

export const CompetitionPage: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    const competition = competitionById(useParams().id);
    if (!competition) return <MessagePage title={t('competition.notFoundTitle')} text={t('competition.notFoundText')} />;
    return <LoadedCompetition key={competition.id} competition={competition} userId={userId} />;
};
