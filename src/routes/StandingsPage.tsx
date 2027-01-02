import { Screen } from '../next/ui/Screen';
import React from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PlayerRanking, StandingsTable } from '../components/standings';
import { TabStrip } from '../components/ui/TabStrip';
import { COMPETITIONS, competitionById, MAIN_COMPETITION } from '../features/competition/competitions';
import { useStandings } from '../features/competition/hooks/useStandings';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usesNextInterface } from '../next/interfaceChoice';
import { PATHS } from './paths';

const TeamStandings: React.FC<{ competitionId: number }> = ({ competitionId }) => {
    const { t } = useTranslation();
    const { data, loading } = useStandings(competitionId);
    if (!data) return <p className="px-4 py-10 text-muted">{t(loading ? 'common.loading' : 'standings.unavailable')}</p>;
    return (
        <>
            <StandingsTable standings={data.standings} />
            <Link to={PATHS.competition(competitionId)} className="flex min-h-12 items-center border-y border-line px-4 font-semibold text-accent hover:bg-surface-2">
                {t('standings.competitionPage', { name: data.league_name })}
            </Link>
        </>
    );
};

/** Classements : équipes (par compétition) et joueurs. L'onglet est dans l'adresse. */
export const StandingsPage: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    const [searchParams, setSearchParams] = useSearchParams();
    const view = searchParams.get('vue') === 'joueurs' ? 'joueurs' : 'equipes';
    const competition = competitionById(searchParams.get('ligue')) ?? MAIN_COMPETITION;
    // Nouvelle interface : équipes et joueurs sont deux rubriques du menu, et le classement par solde dit son nom
    const isNext = usesNextInterface();
    const title = t(isNext && view === 'joueurs' ? 'menu.richest' : 'nav.standings');
    useDocumentTitle(title);

    return (
        <Screen>
            <h1 className="px-4 pt-8 pb-5 text-5xl leading-none font-extrabold lg:px-6">{title}</h1>
            <div className="border-t border-line">
                {!isNext && (
                    <TabStrip
                        label={t('standings.kind')}
                        tabs={[{ value: 'equipes', label: t('standings.teams') }, { value: 'joueurs', label: t('standings.players') }]}
                        selected={view}
                        onSelect={(value) => setSearchParams(value === 'joueurs' ? { vue: value } : {}, { replace: true })}
                    />
                )}
            </div>
            {view === 'joueurs' ? <PlayerRanking userId={userId} /> : (
                <div className="flex-1 xl:grid xl:grid-cols-[16rem_1fr]">
                    <ul aria-label={t('home.competitions')} className="flex overflow-x-auto border-b border-line no-scrollbar xl:block xl:divide-y xl:divide-line xl:border-e">
                        {COMPETITIONS.map((entry) => (
                            <li key={entry.id} className="shrink-0">
                                <button
                                    type="button"
                                    aria-pressed={entry.id === competition.id}
                                    onClick={() => setSearchParams(entry.id === MAIN_COMPETITION.id ? {} : { ligue: String(entry.id) }, { replace: true })}
                                    className={`min-h-12 w-full px-4 text-start font-semibold whitespace-nowrap hover:bg-surface-2 ${entry.id === competition.id ? 'bg-surface-2 text-ink' : 'text-muted'}`}
                                >
                                    <bdi>{entry.name}</bdi>
                                </button>
                            </li>
                        ))}
                    </ul>
                    <div className="min-w-0"><TeamStandings key={competition.id} competitionId={competition.id} /></div>
                </div>
            )}
        </Screen>
    );
};
