import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Eye, EyeOff, X } from 'lucide-react';
import { FavoriteButton } from '../../components/ui/FavoriteButton';
import { useMyPredictions } from '../../features/betting/hooks/useMyPredictions';
import { competitionByName, MAIN_COMPETITION } from '../../features/competition/competitions';
import { useTeamDirectory } from '../../features/competition/hooks/useTeamDirectory';
import { MatchRow, useMatchFeed } from '../../features/match';
import { DayPredictions } from '../../features/match/components/DayPredictions';
import { LiveDelay } from '../../features/match/components/LiveDelay';
import { parseDay, pickFeatured, rowOrder } from '../../features/match/dayFeed';
import { useNextMatchDay } from '../../features/match/hooks/useNextMatchDay';
import { areScoresHidden, NO_SPOILER_KEY } from '../../features/match/spoiler';
import { is1N2Open, isInPlay } from '../../features/match/status';
import { LatestNews } from '../../features/news/components/LatestNews';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useFavorites } from '../../hooks/useFavorites';
import { intlLocale } from '../../i18n';
import { PATHS } from '../../routes/paths';
import type { Match } from '../../types/types';
import { dayKey } from '../../utils/dates';
import { Card } from '../ui/Card';
import { DayStrip } from './DayStrip';
import { FeaturedCard } from './FeaturedCard';
import { FriendsCard } from './FriendsCard';
import { OpenMatchRow } from './OpenMatchRow';
import { StandingsCard } from './StandingsCard';
import { TodoCard } from './TodoCard';

const FILTERS = ['all', 'live', 'favorites'] as const;
type Filter = typeof FILTERS[number];

interface DirectPageProps {
    userId: string;
    lastBonusAt: number;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/**
 * Écran Direct de la nouvelle interface.
 * Téléphone : les jours, le match à l'affiche, ce qu'il reste à faire, puis les matchs avec ce que rapporte chaque pronostic.
 * Ordinateur : trois colonnes, ta journée, les matchs, tes amis. Le classement de la Botola ferme l'écran.
 */
export const DirectPage: React.FC<DirectPageProps> = ({ userId, lastBonusAt, showToast }) => {
    const { t, i18n } = useTranslation();
    useDocumentTitle();
    const locale = intlLocale(i18n.language);
    const { favorites } = useFavorites();
    const predictions = useMyPredictions(userId);
    const directory = useTeamDirectory(favorites.teams.length > 0);

    // Jour et filtres sont dans l'adresse : le retour depuis un match retrouve la même liste.
    const [searchParams, setSearchParams] = useSearchParams();
    const setParam = (name: string, value: string | null) => setSearchParams((params) => {
        const next = new URLSearchParams(params);
        if (value) next.set(name, value); else next.delete(name);
        return next;
    }, { replace: true });

    const [today] = useState(() => new Date());
    const selectedDate = parseDay(searchParams.get('jour')) ?? today;
    const selectedKey = dayKey(selectedDate);
    const filter: Filter = FILTERS.find((f) => f === searchParams.get('filtre')) ?? 'all';
    const league = searchParams.get('ligue');

    const { matches, loading, staleness } = useMatchFeed(selectedKey);
    const isEmptyDay = !loading && matches.length === 0;
    const nextDay = useNextMatchDay(selectedKey, isEmptyDay);
    const featured = pickFeatured(matches);
    const leagues = [...new Set(matches.map((m) => m.competition))]
        .sort((a, b) => Number(b === MAIN_COMPETITION.name) - Number(a === MAIN_COMPETITION.name)
            || Number(favorites.leagues.includes(b)) - Number(favorites.leagues.includes(a)));

    const isFavorite = (m: Match) => favorites.leagues.includes(m.competition) || favorites.teams.includes(m.home)
        || favorites.teams.includes(m.away) || favorites.matches.includes(m.id);
    const visible = matches.filter((m) => (!league || m.competition === league)
        && (filter === 'all' || (filter === 'live' ? isInPlay(m.status) : isFavorite(m))));
    const visibleLeagues = leagues.filter((name) => visible.some((m) => m.competition === name));

    // Scores masqués : le choix est gardé sur l'appareil
    const [hideScores, setHideScores] = useState(areScoresHidden);
    useEffect(() => {
        localStorage.setItem(NO_SPOILER_KEY, String(hideScores));
    }, [hideScores]);
    const dateInputRef = useRef<HTMLInputElement>(null);

    const action = 'mt-4 inline-flex min-h-12 items-center rounded-xs bg-action px-5 font-display text-lg font-bold text-on-action hover:brightness-110';
    const iconButton = 'grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink';
    // Sur ordinateur, chaque bloc reprend sa place dans sa colonne
    const column = 'max-xl:contents xl:flex xl:min-w-0 xl:flex-col xl:gap-4';
    const columnTitle = 'px-1 font-display text-xl font-bold text-ink max-xl:hidden';
    const leagueButton = (name: string | null, label: string, count: number) => (
        <li key={label}>
            <button
                type="button"
                aria-pressed={league === name}
                onClick={() => setParam('ligue', name)}
                className={`flex min-h-11 w-full items-center justify-between gap-3 px-4 text-start hover:bg-surface-2 ${league === name ? 'bg-surface-2 font-bold' : ''}`}
            >
                <bdi className="truncate">{label}</bdi>
                <span className="text-muted tabular-nums">{count}</span>
            </button>
        </li>
    );

    return (
        <div className="flex flex-1 flex-col bg-app text-ink">
            <h1 className="sr-only">{t('home.title')}</h1>
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 py-3 xl:grid xl:max-w-[92rem] xl:grid-cols-[21rem_minmax(0,1fr)_21rem] xl:items-start xl:gap-5 xl:px-5 xl:py-5">
                <div className={column}>
                    <p className={columnTitle}>{t('direct.myDay')}</p>
                    <div className="order-4 xl:order-none"><TodoCard userId={userId} lastBonusAt={lastBonusAt} showToast={showToast} /></div>
                    <div className="order-7 xl:order-none">
                        <Card title={t('home.myPredictions')}><DayPredictions matches={matches} byMatch={predictions} emptyText={t('direct.noPredictions')} /></Card>
                    </div>
                    <Card title={t('home.competitions')} className="max-xl:hidden">
                        <ul className="divide-y divide-line">
                            {leagueButton(null, t('home.allCompetitions'), matches.length)}
                            {leagues.map((name) => leagueButton(name, name, matches.filter((m) => m.competition === name).length))}
                        </ul>
                    </Card>
                    <Card title={t('home.myTeams')} className="max-xl:hidden">
                        {favorites.teams.length === 0
                            ? <p className="px-4 pb-3 text-muted">{t('home.noTeams')}</p>
                            : (
                                <ul className="divide-y divide-line">
                                    {favorites.teams.map((name) => {
                                        const team = directory.teams.find((entry) => entry.name === name);
                                        return (
                                            <li key={name} className="flex items-center justify-between ps-4 hover:bg-surface-2">
                                                {team
                                                    ? <Link to={PATHS.team(team.id)} className="flex min-h-12 min-w-0 flex-1 items-center"><bdi className="truncate">{name}</bdi></Link>
                                                    : <bdi className="truncate">{name}</bdi>}
                                                <FavoriteButton entityType="TEAM" entityId={name} />
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                    </Card>
                </div>

                <div className={column}>
                    <p className={columnTitle}>{t('direct.matches')}</p>
                    <div className="order-1 xl:order-none">
                        <DayStrip today={today} selected={selectedDate} onSelect={(key) => setParam('jour', key)} />
                    </div>
                    {featured && (
                        <div className="order-2 xl:order-none">
                            <FeaturedCard key={featured.id} match={featured} hideScore={hideScores} predictions={predictions[featured.id]} />
                        </div>
                    )}
                    <div className="order-3 empty:hidden xl:order-none">
                        <LiveDelay matches={matches} staleness={staleness} className="rounded-lg bg-surface px-4 py-2.5" />
                    </div>

                    <Card className="order-5 xl:order-none">
                        <div className="flex items-center gap-1 px-2 py-1.5">
                            <div role="group" aria-label={t('home.filters')} className="me-auto flex gap-1">
                                {FILTERS.map((value) => (
                                    <button
                                        key={value}
                                        type="button"
                                        aria-pressed={filter === value}
                                        onClick={() => setParam('filtre', value === 'all' ? null : value)}
                                        className="min-h-11 rounded-xs px-3.5 font-semibold text-muted hover:text-ink aria-pressed:bg-action aria-pressed:text-on-action"
                                    >
                                        {t(`home.filter.${value}`)}
                                    </button>
                                ))}
                            </div>
                            <button type="button" onClick={() => setHideScores((v) => !v)} aria-label={t(hideScores ? 'home.showScores' : 'home.hideScores')} className={iconButton}>
                                {hideScores ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                            <div className="relative">
                                <button type="button" onClick={() => dateInputRef.current?.showPicker()} aria-label={t('home.pickDate')} className={iconButton}><CalendarDays size={20} /></button>
                                <input
                                    ref={dateInputRef}
                                    type="date"
                                    tabIndex={-1}
                                    aria-hidden="true"
                                    value={selectedKey}
                                    onChange={(e) => e.target.value && setParam('jour', e.target.value === dayKey(today) ? null : e.target.value)}
                                    className="pointer-events-none absolute inset-0 size-full opacity-0"
                                />
                            </div>
                        </div>

                        {league && (
                            <button type="button" onClick={() => setParam('ligue', null)} className="flex min-h-12 w-full items-center gap-2 border-t border-line px-4 font-semibold xl:hidden">
                                <X size={18} aria-hidden="true" /> {t('home.onlyCompetition', { name: league })}
                            </button>
                        )}

                        {loading && <p className="border-t border-line px-4 py-8 text-muted">{t('common.loading')}</p>}
                        {!loading && !isEmptyDay && visible.length === 0 && (
                            <div className="border-t border-line px-4 py-8">
                                <h2 className="text-2xl font-extrabold">{t('home.emptyFilterTitle')}</h2>
                                <p className="pt-1 text-muted">{t(filter === 'favorites' ? 'home.emptyFavorites' : 'home.emptyFilterText')}</p>
                            </div>
                        )}
                        {isEmptyDay && (
                            <div className="border-t border-line px-4 py-8">
                                <h2 className="text-2xl font-extrabold">{t('home.emptyTitle')}</h2>
                                {nextDay && (
                                    <button type="button" onClick={() => setParam('jour', nextDay === dayKey(today) ? null : nextDay)} className={action}>
                                        {t('home.nextDay', { date: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${nextDay}T12:00:00`)) })}
                                    </button>
                                )}
                                {nextDay === null && (
                                    <>
                                        <p className="max-w-xl pt-1 text-muted">{t('home.emptyLeagueText')}</p>
                                        <Link to={PATHS.leagues} className={action}>{t('home.emptyLeagueAction')}</Link>
                                    </>
                                )}
                            </div>
                        )}

                        {visibleLeagues.map((name) => {
                            const competition = competitionByName(name);
                            return (
                                <section key={name} className="border-t border-line">
                                    <div className="flex min-h-11 items-center gap-1 bg-surface-2 ps-4 pe-1">
                                        <h2 className="text-lg font-bold">
                                            {competition
                                                ? <Link to={PATHS.competition(competition.id)} className="flex min-h-11 items-center hover:underline"><bdi>{name}</bdi></Link>
                                                : <bdi>{name}</bdi>}
                                        </h2>
                                        <FavoriteButton entityType="LEAGUE" entityId={name} />
                                    </div>
                                    <ul className="divide-y divide-line">
                                        {visible.filter((m) => m.competition === name).sort((a, b) => rowOrder(a) - rowOrder(b)).map((match) => (
                                            <li key={match.id}>
                                                {is1N2Open(match)
                                                    ? <OpenMatchRow match={match} selected={predictions[match.id]?.find((p) => p.type === '1N2')?.selection} />
                                                    : <MatchRow match={match} hideScore={hideScores} predictions={predictions[match.id]} />}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            );
                        })}
                    </Card>
                </div>

                <div className={column}>
                    <p className={columnTitle}>{t('direct.friends')}</p>
                    <div className="order-6 empty:hidden xl:order-none"><FriendsCard userId={userId} /></div>
                    <Card className="order-8 empty:hidden xl:order-none"><LatestNews /></Card>
                    <div className="order-9 xl:order-none"><StandingsCard /></div>
                </div>
            </div>
        </div>
    );
};
