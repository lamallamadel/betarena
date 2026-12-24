import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { httpsCallable } from 'firebase/functions';
import { CalendarDays, Eye, EyeOff, RefreshCcw, X } from 'lucide-react';
import { functions } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { competitionByName, MAIN_COMPETITION } from '../../features/competition/competitions';
import { useStandings } from '../../features/competition/hooks/useStandings';
import { useTeamDirectory } from '../../features/competition/hooks/useTeamDirectory';
import { useNextMatchDay } from '../../features/match/hooks/useNextMatchDay';
import { useMyPredictions } from '../../features/betting/hooks/useMyPredictions';
import { useHasGameweek } from '../../features/fantasy/hooks/useHasGameweek';
import { PageHero } from './PageHero';
import { LeagueStrip } from '../../features/leagues/components/LeagueStrip';
import { MatchHero, MatchRow, useMatchEvents, useMatchFeed } from '../../features/match';
import { ChoiceLinks } from '../../features/match/components/ChoiceLinks';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { areScoresHidden, NO_SPOILER_KEY } from '../../features/match/spoiler';
import { hasScore, is1N2Open, isExactScoreOpen, isInPlay } from '../../features/match/status';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useFavorites } from '../../hooks/useFavorites';
import { intlLocale } from '../../i18n';
import { PATHS } from '../../routes/paths';
import type { DataStaleness, Match, Prediction } from '../../types/types';
import { StandingsTable } from '../standings';
import { LatestNews } from '../../features/news/components/LatestNews';
import { dayKey } from '../../utils/dates';
import { FavoriteButton } from '../ui/FavoriteButton';
import { PHOTOS } from '../ui/photos';
import { SectionTitle } from '../ui/SectionTitle';

/** Jours proposés autour du jour central de la bande. */
const DAY_OFFSETS = [-2, -1, 0, 1, 2, 3, 4];
const NEAR_DAYS = { [-1]: 'home.yesterday', 0: 'home.today', 1: 'home.tomorrow' } as const;
const FILTERS = ['all', 'live', 'favorites'] as const;
type Filter = typeof FILTERS[number];
/** Lignes du classement affichées dans la colonne de droite. */
const STANDINGS_ROWS = 6;

const addDays = (date: Date, days: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
};
const parseDay = (value: string | null) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
};

/** Match à la une : en direct d'abord, sinon le prochain ; Botola en priorité. */
const pickFeatured = (matches: Match[]) => {
    const candidates = matches.filter((m) => isInPlay(m.status));
    const pool = candidates.length > 0 ? candidates : matches.filter((m) => is1N2Open(m));
    return pool.find((m) => m.competition === MAIN_COMPETITION.name) ?? pool[0];
};

/** À pronostiquer d'abord, puis en cours, puis fermés ; l'ordre des heures est gardé. */
const rowOrder = (match: Match) => (is1N2Open(match) ? 0 : isInPlay(match.status) ? 1 : 2);

const FeaturedMatch: React.FC<{ match: Match; hideScore: boolean; myChoice?: string }> = ({ match, hideScore, myChoice }) => {
    const { t } = useTranslation();
    const { events, newGoal } = useMatchEvents(match.id);
    const button = 'flex min-h-12 items-center rounded-xs px-5 font-display text-lg font-bold';
    return (
        <MatchHero match={match} events={events} newGoal={newGoal} hideScore={hideScore} as="h2" compact>
            {is1N2Open(match)
                ? <div className="w-full max-w-2xl"><ChoiceLinks match={match} selected={myChoice} /></div>
                : isExactScoreOpen(match) && <Link to={PATHS.match(match.id)} className={`${button} bg-accent text-on-accent hover:brightness-110`}>{t('home.predictScore')}</Link>}
            {hasScore(match.status) && !isExactScoreOpen(match) && <Link to={PATHS.match(match.id)} className={`${button} bg-white text-[#0a0f14] hover:bg-white/85`}>{t('home.openLive')}</Link>}
        </MatchHero>
    );
};

const MyPredictions: React.FC<{ matches: Match[]; byMatch: Record<string, Prediction[]> }> = ({ matches, byMatch }) => {
    const { t } = useTranslation();
    const items = matches.flatMap((match) => (byMatch[match.id] ?? []).map((prediction) => ({ match, prediction })));
    if (items.length === 0) return <p className="px-4 py-4 text-muted">{t('home.noPredictions')}</p>;
    return (
        <ul className="divide-y divide-line">
            {items.map(({ match, prediction: p }) => (
                <li key={p.id}>
                    <Link to={PATHS.match(match.id)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
                        <span className="min-w-0">
                            <span className="block truncate text-sm text-muted"><bdi>{match.home}</bdi> – <bdi>{match.away}</bdi></span>
                            <span className="font-semibold"><PredictionLabel match={match} prediction={p} /></span>
                        </span>
                        <span className={`font-display text-lg font-bold whitespace-nowrap ${p.status === 'WON' ? 'text-accent' : 'text-muted'}`}>
                            {p.status === 'WON' ? t('match.won', { amount: p.gain ?? 0 })
                                : p.status === 'LOST' ? t('bet.lost')
                                : p.status === 'VOID' ? t('bet.refunded')
                                : t('bet.stakeOf', { amount: p.amount })}
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
};

const MainStandings: React.FC = () => {
    const { t } = useTranslation();
    const { data, loading } = useStandings(MAIN_COMPETITION.id);
    return (
        <div className="border-t border-line">
            <SectionTitle>{t('home.standings', { name: MAIN_COMPETITION.name })}</SectionTitle>
            {data
                ? <StandingsTable compact standings={data.standings.slice(0, STANDINGS_ROWS)} />
                : <p className="px-4 py-4 text-muted">{t(loading ? 'common.loading' : 'standings.unavailable')}</p>}
            <Link to={PATHS.standings} className="flex min-h-12 items-center border-y border-line px-4 font-semibold text-accent hover:bg-surface-2">{t('standings.all')}</Link>
        </div>
    );
};

/** Prévenir seulement quand un match en direct n'est plus à jour. */
const LiveDelay: React.FC<{ matches: Match[]; staleness: DataStaleness }> = ({ matches, staleness }) => {
    const { t } = useTranslation();
    const minutes = Math.round(staleness.minutesSinceUpdate ?? 0);
    if (staleness.isFresh || minutes < 1 || !matches.some((m) => isInPlay(m.status))) return null;
    const delay = minutes < 60 ? t('home.minutes', { value: minutes }) : t('home.hours', { value: Math.floor(minutes / 60) });
    return <p role="status" className="border-b border-line bg-surface px-4 py-2.5 text-sm text-gold">{t('home.liveDelay', { delay })}</p>;
};

export const HomeView: React.FC<{ userId: string }> = ({ userId }) => {
    const { t, i18n } = useTranslation();
    useDocumentTitle();
    const locale = intlLocale(i18n.language);
    const { isAdmin } = useAuth();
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
    const nearbyDays = DAY_OFFSETS.map((offset) => addDays(today, offset));
    // Date choisie dans le calendrier, hors de la semaine affichée : la bande se place autour d'elle
    const days = nearbyDays.some((d) => dayKey(d) === selectedKey) ? nearbyDays : [-3, -2, -1, 0, 1, 2, 3].map((offset) => addDays(selectedDate, offset));

    const filter: Filter = FILTERS.find((f) => f === searchParams.get('filtre')) ?? 'all';
    const league = searchParams.get('ligue');

    const { matches, loading, staleness } = useMatchFeed(selectedKey);
    const isEmptyDay = !loading && matches.length === 0;
    const nextDay = useNextMatchDay(selectedKey, isEmptyDay);
    const hasGameweek = useHasGameweek();
    const featured = pickFeatured(matches);
    const myChoice = (match: Match) => predictions[match.id]?.find((p) => p.type === '1N2')?.selection;
    // Mobile : un match en direct occupe la une, le prochain à pronostiquer vient juste dessous
    const nextOpen = featured && !is1N2Open(featured)
        ? matches.filter((m) => is1N2Open(m)).sort((a, b) => Number(Boolean(myChoice(a))) - Number(Boolean(myChoice(b))))[0]
        : undefined;
    const leagues = [...new Set(matches.map((m) => m.competition))]
        .sort((a, b) => Number(b === MAIN_COMPETITION.name) - Number(a === MAIN_COMPETITION.name)
            || Number(favorites.leagues.includes(b)) - Number(favorites.leagues.includes(a)));

    const isFavorite = (m: Match) => favorites.leagues.includes(m.competition) || favorites.teams.includes(m.home)
        || favorites.teams.includes(m.away) || favorites.matches.includes(m.id);
    const visible = matches.filter((m) => (!league || m.competition === league)
        && (filter === 'all' || (filter === 'live' ? isInPlay(m.status) : isFavorite(m))));
    const visibleLeagues = leagues.filter((name) => visible.some((m) => m.competition === name));

    // No Spoiler Mode - persisté dans localStorage
    const [hideScores, setHideScores] = useState(areScoresHidden);
    useEffect(() => {
        localStorage.setItem(NO_SPOILER_KEY, String(hideScores));
    }, [hideScores]);

    // Réservé aux admins : chaque appel consomme le quota API-Football
    const [syncing, setSyncing] = useState(false);
    const handleSync = async () => {
        setSyncing(true);
        try {
            await httpsCallable(functions, 'syncFixtures')({ date: selectedKey });
        } catch (e) {
            console.error('Sync error', e);
        } finally {
            setSyncing(false);
        }
    };

    // Sur mobile la bande des jours défile : amener le jour choisi à l'écran
    const selectedDayRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        selectedDayRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }, [selectedKey]);
    const dateInputRef = useRef<HTMLInputElement>(null);

    const emptyAction = 'mt-5 inline-flex min-h-12 items-center rounded-xs bg-accent px-5 font-display text-lg font-bold text-on-accent hover:brightness-110';
    const iconButton = 'grid size-12 shrink-0 place-items-center text-muted hover:text-ink disabled:opacity-50';
    const leagueButton = (name: string | null, label: string, count: number) => (
        <li key={label}>
            <button
                type="button"
                aria-pressed={league === name}
                onClick={() => setParam('ligue', name)}
                className={`flex min-h-12 w-full items-center justify-between gap-3 px-4 text-start hover:bg-surface-2 ${league === name ? 'bg-surface-2 font-bold' : ''}`}
            >
                <bdi className="truncate">{label}</bdi>
                <span className="text-muted tabular-nums">{count}</span>
            </button>
        </li>
    );

    return (
        <div className="flex flex-1 flex-col bg-surface">
            {isEmptyDay
                ? <PageHero title={t('home.title')} subtitle={t('footer.tagline')} photo={PHOTOS.derby} />
                : <h1 className="sr-only">{t('home.title')}</h1>}
            {featured && <FeaturedMatch key={featured.id} match={featured} hideScore={hideScores} myChoice={myChoice(featured)} />}
            {nextOpen && (
                <section className="border-b border-line md:hidden">
                    <h2 className="px-4 pt-2.5 text-lg leading-tight font-bold">{t('home.nextToPredict')}</h2>
                    <MatchRow match={nextOpen} hideScore={hideScores} predictions={predictions[nextOpen.id]} />
                </section>
            )}
            <LeagueStrip userId={userId} />
            <LiveDelay matches={matches} staleness={staleness} />

            <div role="group" aria-label={t('home.days')} className="sticky top-[var(--bar-top)] z-20 grid auto-cols-[minmax(6rem,1fr)] grid-flow-col gap-px overflow-x-auto border-b border-line bg-line no-scrollbar">
                {days.map((date) => {
                    const key = dayKey(date);
                    const isSelected = key === selectedKey;
                    const offset = DAY_OFFSETS.find((o) => dayKey(addDays(today, o)) === key);
                    const near = NEAR_DAYS[offset as keyof typeof NEAR_DAYS];
                    return (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={isSelected}
                            ref={isSelected ? selectedDayRef : undefined}
                            onClick={() => setParam('jour', offset === 0 ? null : key)}
                            className={`min-h-13 px-2 font-display text-lg font-bold whitespace-nowrap ${isSelected ? 'bg-surface text-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'bg-surface text-muted hover:bg-surface-2 hover:text-ink'}`}
                        >
                            {near ? t(near) : new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric' }).format(date)}
                        </button>
                    );
                })}
            </div>

            <div className="flex-1 md:grid md:grid-cols-[1fr_20rem] xl:grid-cols-[14rem_1fr_21rem]">
                <aside className="hidden border-e border-line xl:block">
                    <SectionTitle>{t('home.competitions')}</SectionTitle>
                    <ul className="divide-y divide-line border-b border-line">
                        {leagueButton(null, t('home.allCompetitions'), matches.length)}
                        {leagues.map((name) => leagueButton(name, name, matches.filter((m) => m.competition === name).length))}
                    </ul>
                    <SectionTitle>{t('home.myTeams')}</SectionTitle>
                    {favorites.teams.length === 0
                        ? <p className="px-4 py-4 text-muted">{t('home.noTeams')}</p>
                        : (
                            <ul className="divide-y divide-line border-b border-line">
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
                </aside>

                <div className="min-w-0">
                    <div className="flex items-center border-b border-line">
                        <div role="group" aria-label={t('home.filters')} className="me-auto flex">
                            {FILTERS.map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={filter === value}
                                    onClick={() => setParam('filtre', value === 'all' ? null : value)}
                                    className={`min-h-12 px-3 font-display text-lg font-bold sm:px-4 ${filter === value ? 'text-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'text-muted hover:text-ink'}`}
                                >
                                    {t(`home.filter.${value}`)}
                                </button>
                            ))}
                        </div>
                        {isAdmin && (
                            <button type="button" onClick={handleSync} disabled={syncing} aria-label={t('home.sync')} className={`${iconButton} max-sm:hidden`}>
                                <RefreshCcw size={20} className={syncing ? 'animate-spin' : ''} />
                            </button>
                        )}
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
                        <button type="button" onClick={() => setParam('ligue', null)} className="flex min-h-12 w-full items-center gap-2 border-b border-line px-4 font-semibold xl:hidden">
                            <X size={18} aria-hidden="true" /> {t('home.onlyCompetition', { name: league })}
                        </button>
                    )}

                    {loading && <p className="px-4 py-10 text-muted">{t('common.loading')}</p>}
                    {!loading && !isEmptyDay && visible.length === 0 && (
                        <div className="px-4 py-14">
                            <h2 className="text-3xl font-extrabold">{t('home.emptyFilterTitle')}</h2>
                            <p className="pt-1 text-muted">{t(filter === 'favorites' ? 'home.emptyFavorites' : 'home.emptyFilterText')}</p>
                        </div>
                    )}
                    {isEmptyDay && (
                        <div className="px-4 py-14">
                            <h2 className="text-3xl font-extrabold">{t('home.emptyTitle')}</h2>
                            {nextDay && (
                                <button type="button" onClick={() => setParam('jour', nextDay === dayKey(today) ? null : nextDay)} className={emptyAction}>
                                    {t('home.nextDay', { date: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${nextDay}T12:00:00`)) })}
                                </button>
                            )}
                            {nextDay === null && (
                                <>
                                    <p className="max-w-xl pt-1 text-muted">{t('home.emptyLeagueText')}</p>
                                    <Link to={PATHS.leagues} className={emptyAction}>{t('home.emptyLeagueAction')}</Link>
                                </>
                            )}
                        </div>
                    )}

                    {visibleLeagues.map((name) => {
                        const competition = competitionByName(name);
                        return (
                        <section key={name} className="border-b border-line">
                            <div className="flex min-h-12 items-center gap-1 bg-surface-2 ps-4 pe-1">
                                <h2 className="text-xl font-bold">
                                    {competition
                                        ? <Link to={PATHS.competition(competition.id)} className="flex min-h-11 items-center hover:underline"><bdi>{name}</bdi></Link>
                                        : <bdi>{name}</bdi>}
                                </h2>
                                <FavoriteButton entityType="LEAGUE" entityId={name} />
                            </div>
                            <ul className="divide-y divide-line">
                                {visible.filter((m) => m.competition === name).sort((a, b) => rowOrder(a) - rowOrder(b)).map((match) => (
                                    <li key={match.id}><MatchRow match={match} hideScore={hideScores} predictions={predictions[match.id]} /></li>
                                ))}
                            </ul>
                        </section>
                        );
                    })}
                </div>

                <aside className="md:border-s md:border-line">
                    <SectionTitle>{t('home.myPredictions')}</SectionTitle>
                    <MyPredictions matches={matches} byMatch={predictions} />
                    <LatestNews />
                    <MainStandings />
                </aside>
            </div>

            {hasGameweek && <section className="grid bg-[#0b5a3c] text-white md:grid-cols-[1fr_1.2fr]">
                <div className="px-4 py-9 md:px-6">
                    <h2 className="text-5xl leading-none font-extrabold">{t('nav.fantasy')}</h2>
                    <p className="max-w-md pt-3 text-lg">{t('home.fantasyText')}</p>
                    <Link to={PATHS.fantasy} className="mt-5 inline-flex min-h-12 items-center rounded-xs bg-white px-5 font-display text-lg font-bold text-[#0b5a3c] hover:bg-white/85">{t('home.fantasyAction')}</Link>
                </div>
                <div aria-hidden="true" className="relative hidden overflow-hidden bg-[repeating-linear-gradient(180deg,#0d6644_0_3.75rem,#0b5a3c_3.75rem_7.5rem)] md:block">
                    <div className="absolute inset-x-[30%] -top-0.5 h-20 border-2 border-white/45" />
                    <div className="absolute -bottom-20 left-1/2 size-40 -translate-x-1/2 rounded-full border-2 border-white/45" />
                </div>
            </section>}
        </div>
    );
};
