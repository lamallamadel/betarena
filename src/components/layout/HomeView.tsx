import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { httpsCallable } from 'firebase/functions';
import { Eye, EyeOff, RefreshCcw } from 'lucide-react';
import { functions } from '../../config/firebase';
import { MOCK_LEAGUES } from '../../data/mockData';
import { MatchRow } from '../../features/match';
import { useMatchFeed } from '../../features/match/hooks/useMatchFeed';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useSyncQueue } from '../../hooks/useSyncQueue';
import { intlLocale } from '../../i18n';
import type { Match } from '../../types/types';
import { GuestWallModal } from '../auth/GuestWallModal';
import { FavoriteButton } from '../ui/FavoriteButton';
import { OfflineBanner } from '../ui/OfflineBanner';

/** Jours proposés autour d'aujourd'hui. */
const DAY_OFFSETS = [-2, -1, 0, 1, 2, 3, 4];
const NEAR_DAYS = { [-1]: 'home.yesterday', 0: 'home.today', 1: 'home.tomorrow' } as const;

/** Jour local YYYY-MM-DD (pas toISOString : UTC décale le jour). */
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const buildDays = () => DAY_OFFSETS.map((offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return { offset, date, key: dayKey(date) };
});

interface HomeViewProps {
    showToast?: (message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ showToast }) => {
    const { t, i18n } = useTranslation();
    useDocumentTitle();
    const locale = intlLocale(i18n.language);

    // Le jour est dans l'adresse (?jour=) : le retour depuis un match revient au même jour.
    const [searchParams, setSearchParams] = useSearchParams();
    const [days] = useState(buildDays);
    const today = days.find((d) => d.offset === 0)!;
    const selected = days.find((d) => d.key === searchParams.get('jour')) ?? today;

    const { matches, loading, staleness } = useMatchFeed(selected.key);
    const { apiHealth, queueJob, processQueue } = useSyncQueue(showToast);
    const [syncing, setSyncing] = useState(false);
    const [showGuestWall, setShowGuestWall] = useState(false);

    // No Spoiler Mode - persisté dans localStorage
    const [hideScores, setHideScores] = useState(() => localStorage.getItem('betarena_no_spoiler') === 'true');
    useEffect(() => {
        localStorage.setItem('betarena_no_spoiler', String(hideScores));
    }, [hideScores]);

    const handleSync = async () => {
        setSyncing(true);
        try {
            await httpsCallable(functions, 'syncFixtures')({ date: selected.key });
        } catch (e) {
            console.error('Sync error', e);
            // Queue the job for retry if it failed
            await queueJob('FIXTURES', { date: selected.key });
        } finally {
            setSyncing(false);
        }
    };

    // Sur mobile la bande des jours défile : amener le jour choisi à l'écran
    const selectedDayRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        selectedDayRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }, [selected.key]);

    const matchesByLeague = matches.reduce<Record<string, Match[]>>((acc, match) => {
        (acc[match.competition] ??= []).push(match);
        return acc;
    }, {});

    const iconButton = 'grid size-11 place-items-center text-muted hover:text-ink disabled:opacity-50';

    return (
        <div className="mx-auto w-full max-w-5xl flex-1 bg-surface lg:border-x lg:border-line">
            <OfflineBanner apiHealth={apiHealth} staleness={staleness} onRetry={() => processQueue()} />

            <div className="flex items-center ps-4 pe-1.5 pt-3 pb-2">
                <div className="flex-1">
                    <h1 className="text-4xl leading-none font-extrabold">{t('home.title')}</h1>
                    <p className="pt-1 text-muted">
                        {new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(selected.date)}
                    </p>
                </div>
                <button type="button" onClick={() => setHideScores((v) => !v)} aria-label={t(hideScores ? 'home.showScores' : 'home.hideScores')} className={iconButton}>
                    {hideScores ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
                <button type="button" onClick={handleSync} disabled={syncing} aria-label={t('home.sync')} className={iconButton}>
                    <RefreshCcw size={20} className={syncing ? 'animate-spin' : ''} />
                </button>
            </div>

            <div role="group" aria-label={t('home.days')} className="sticky top-[var(--bar-top)] z-20 grid auto-cols-[minmax(5.5rem,1fr)] grid-flow-col gap-px overflow-x-auto border-y border-line bg-line no-scrollbar">
                {days.map((day) => {
                    const isSelected = day.key === selected.key;
                    const near = NEAR_DAYS[day.offset as keyof typeof NEAR_DAYS];
                    return (
                        <button
                            key={day.key}
                            type="button"
                            aria-pressed={isSelected}
                            ref={isSelected ? selectedDayRef : undefined}
                            onClick={() => setSearchParams(day.offset === 0 ? {} : { jour: day.key }, { replace: true })}
                            className={`flex min-h-14 flex-col items-center justify-center ${isSelected ? 'bg-accent text-on-accent' : 'bg-surface text-muted hover:bg-surface-2 hover:text-ink'}`}
                        >
                            <span className="text-sm">{near ? t(near) : new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(day.date)}</span>
                            <span className="font-display text-xl leading-tight font-bold">{day.date.getDate()}</span>
                        </button>
                    );
                })}
            </div>

            {loading && <p className="px-4 py-10 text-muted">{t('common.loading')}</p>}

            {!loading && matches.length === 0 && (
                <div className="px-4 py-14">
                    <h2 className="text-3xl font-extrabold">{t('home.emptyTitle')}</h2>
                    <p className="pt-1 text-muted">{t('home.emptyText')}</p>
                </div>
            )}

            {Object.entries(matchesByLeague).map(([league, leagueMatches]) => (
                <section key={league}>
                    <div className="flex min-h-12 items-center gap-3 bg-surface-2 ps-4 pe-1.5">
                        <span aria-hidden="true">{(MOCK_LEAGUES as Record<string, { country: string }>)[league]?.country ?? '🌍'}</span>
                        <h2 className="flex-1 text-xl font-bold"><bdi>{league}</bdi></h2>
                        <FavoriteButton entityType="LEAGUE" entityId={league} onGuestBlock={() => setShowGuestWall(true)} />
                    </div>
                    <ul className="divide-y divide-line">
                        {leagueMatches.map((match) => <li key={match.id}><MatchRow match={match} hideScore={hideScores} /></li>)}
                    </ul>
                </section>
            ))}

            <GuestWallModal
                isOpen={showGuestWall}
                onClose={() => setShowGuestWall(false)}
                onLogin={() => setShowGuestWall(false)}
                onSignup={() => setShowGuestWall(false)}
            />
        </div>
    );
};
