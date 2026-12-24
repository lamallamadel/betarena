import React from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MessagePage } from '../components/layout/MessagePage';
import { PageHero } from '../components/layout/PageHero';
import { StandingsTable } from '../components/standings';
import { FavoriteButton } from '../components/ui/FavoriteButton';
import { SectionTitle } from '../components/ui/SectionTitle';
import { photoOfLeague } from '../components/ui/photos';
import { TeamLogo } from '../components/ui/TeamLogo';
import { competitionById } from '../features/competition/competitions';
import { FixtureBlock } from '../features/competition/components/FixtureBlock';
import { splitFixtures } from '../features/competition/fixtures';
import { useFixtures } from '../features/competition/hooks/useFixtures';
import { useStandings } from '../features/competition/hooks/useStandings';
import { useTeamDirectory } from '../features/competition/hooks/useTeamDirectory';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { PATHS } from './paths';

/** Lignes du classement montrées autour de l'équipe. */
const NEIGHBOURS = 5;

const LoadedTeam: React.FC<{ teamId: number }> = ({ teamId }) => {
    const { t } = useTranslation();
    const { matches, loading } = useFixtures('team', teamId);
    const directory = useTeamDirectory();

    // Le nom vient des classements, sinon d'un de ses matchs (équipe d'une compétition sans classement)
    const lastMatch = matches[matches.length - 1];
    const isHome = lastMatch?.home_id === teamId;
    const team = directory.teams.find((entry) => entry.id === teamId) ?? (lastMatch && {
        name: isHome ? lastMatch.home : lastMatch.away,
        logo: isHome ? lastMatch.homeLogo : lastMatch.awayLogo,
        leagueId: lastMatch.league_id,
    });
    const competition = competitionById(team?.leagueId);
    const { data: standings } = useStandings(competition?.id);
    useDocumentTitle(team?.name);

    if (!team) {
        if (loading || directory.loading) return <p className="p-6 text-muted">{t('common.loading')}</p>;
        return <MessagePage title={t('team.notFoundTitle')} text={t('team.notFoundText')} />;
    }

    const { live, upcoming, results } = splitFixtures(matches);
    const rows = standings?.standings ?? [];
    const index = rows.findIndex((row) => row.team_id === teamId);
    const start = Math.max(0, Math.min(index - Math.floor(NEIGHBOURS / 2), rows.length - NEIGHBOURS));

    return (
        <div className="flex flex-1 flex-col bg-surface">
            <PageHero
                photo={photoOfLeague(competition?.id)}
                title={team.name}
                logo={<TeamLogo src={team.logo} size="xl" />}
                subtitle={competition && (
                    <>
                        <Link to={PATHS.competition(competition.id)} className="font-semibold underline underline-offset-4"><bdi>{competition.name}</bdi></Link>
                        {index >= 0 && <> · {t('team.rank', { rank: rows[index].rank, points: rows[index].points })}</>}
                    </>
                )}
                action={<FavoriteButton entityType="TEAM" entityId={team.name} withLabel />}
            />
            <div className="flex-1 md:grid md:grid-cols-2 xl:grid-cols-[1fr_1fr_24rem]">
                <div className="min-w-0">
                    <FixtureBlock title={t('competition.live')} matches={live} />
                    {!loading && <FixtureBlock title={t('competition.upcoming')} matches={upcoming} empty={t('competition.noUpcoming')} />}
                </div>
                <div className="min-w-0 border-line md:border-s">
                    {!loading && <FixtureBlock title={t('competition.results')} matches={results} empty={t('competition.noResults')} />}
                </div>
                {competition && index >= 0 && (
                    <aside className="border-line max-xl:border-t md:max-xl:col-span-2 xl:border-s">
                        <SectionTitle>{t('home.standings', { name: competition.name })}</SectionTitle>
                        <StandingsTable compact standings={rows.slice(start, start + NEIGHBOURS)} highlightTeamId={teamId} />
                        <Link to={PATHS.competition(competition.id)} className="flex min-h-12 items-center border-y border-line px-4 font-semibold text-accent hover:bg-surface-2">{t('standings.full')}</Link>
                    </aside>
                )}
            </div>
        </div>
    );
};

export const TeamPage: React.FC = () => {
    const { t } = useTranslation();
    const { id = '' } = useParams();
    if (!/^\d+$/.test(id)) return <MessagePage title={t('team.notFoundTitle')} text={t('team.notFoundText')} />;
    return <LoadedTeam key={id} teamId={Number(id)} />;
};
