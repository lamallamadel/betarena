import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, Share2 } from 'lucide-react';
import { FavoriteButton } from '../../../components/ui/FavoriteButton';
import type { Prediction, RichUserProfile } from '../../../types/types';
import type { Choice } from '../status';
import { ChatPanel } from '../../../components/social/ChatPanel';
import type { Match, MatchEvent } from '../types';
import { BetPanel } from './BetPanel';
import { MatchHero } from './MatchHero';
import { PredictionTrends } from './PredictionTrends';
import { SoccerPitch } from './SoccerPitch';
import { TimelineEvent } from './TimelineEvent';

interface MatchCenterViewProps {
    match: Match;
    events: MatchEvent[];
    newGoal: MatchEvent | null;
    user: RichUserProfile;
    predictions: Prediction[];
    initialChoice?: Choice;
    onPlaceBet: (type: '1N2' | 'EXACT_SCORE', selection: string, amount: number) => Promise<void>;
    onBack: () => void;
    /** Absent : partage en pause. */
    onShare?: () => void;
}

const TABS = ['bet', 'summary', 'lineups', 'chat'] as const;
type Tab = typeof TABS[number];

const Section: React.FC<{ title: string; className?: string; children: React.ReactNode }> = ({ title, className = '', children }) => (
    <section className={`border-b border-line ${className}`}>
        <h2 className="flex min-h-14 items-center border-b border-line px-4 text-2xl font-extrabold">{title}</h2>
        {children}
    </section>
);

const Summary: React.FC<{ match: Match; events: MatchEvent[] }> = ({ match, events }) => {
    const { t } = useTranslation();
    if (events.length === 0) return <p className="px-4 py-4 text-muted">{t('match.noEvents')}</p>;

    // Score après chaque but : on compte les buts valables jusqu'à lui (liste du plus récent au plus ancien)
    const scoreAt = (index: number) => {
        const goals = events.slice(index).filter((e) => e.type === 'GOAL' && !e.is_cancelled);
        return `${goals.filter((e) => e.team === 'home').length} - ${goals.filter((e) => e.team === 'away').length}`;
    };
    return (
        <ol className="divide-y divide-line">
            {events.map((event, i) => (
                <li key={event.id}>
                    <TimelineEvent
                        event={event}
                        logo={event.team === 'home' ? match.homeLogo : event.team === 'away' ? match.awayLogo : undefined}
                        score={event.type === 'GOAL' && !event.is_cancelled ? scoreAt(i) : undefined}
                    />
                </li>
            ))}
        </ol>
    );
};

const Lineups: React.FC<{ match: Match }> = ({ match }) => {
    const { t } = useTranslation();
    const [side, setSide] = useState<'home' | 'away'>('home');
    const lineup = match.lineups?.[side];
    if (!match.lineups) return <p className="px-4 py-4 text-muted">{t('match.noLineups')}</p>;

    return (
        <>
            <div role="group" aria-label={t('match.lineups')} className="flex border-b border-line">
                {(['home', 'away'] as const).map((value) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={side === value}
                        onClick={() => setSide(value)}
                        className={`min-h-13 border-e border-line px-5 font-display text-lg font-bold ${side === value ? 'text-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'text-muted hover:text-ink'}`}
                    >
                        <bdi>{match[value]}</bdi>
                    </button>
                ))}
                {lineup?.formation && <span className="ms-auto self-center px-4 font-display text-lg font-bold text-muted"><bdi dir="ltr">{lineup.formation}</bdi></span>}
            </div>
            {!match.lineups.confirmed && <p className="border-b border-line px-4 py-3 text-muted">{t('match.probableLineup')}</p>}
            {lineup?.starters?.length ? <SoccerPitch starters={lineup.starters} isHome={side === 'home'} /> : <p className="px-4 py-4 text-muted">{t('match.noLineups')}</p>}
            {lineup?.bench && lineup.bench.length > 0 && (
                <p className="px-4 py-4"><strong>{t('match.bench')}</strong> <span className="text-muted">{lineup.bench.join(', ')}</span></p>
            )}
        </>
    );
};

/**
 * Page match. Mobile : un onglet à la fois. À partir de 768 px, tout est visible :
 * 2 colonnes, puis 3 à partir de 1280 px (résumé, compositions, pronostic et chat).
 */
export const MatchCenterView: React.FC<MatchCenterViewProps> = ({
    match, events, newGoal, user, predictions, initialChoice, onPlaceBet, onBack, onShare,
}) => {
    const { t } = useTranslation();
    const [tab, setTab] = useState<Tab>('bet');
    const only = (...tabs: Tab[]) => (tabs.includes(tab) ? '' : 'max-md:hidden');
    const heroButton = 'grid size-11 place-items-center text-ink hover:bg-white/15';

    return (
        <div className="flex flex-1 flex-col bg-surface">
            <div className="relative">
                <MatchHero
                    match={match}
                    events={events}
                    newGoal={newGoal}
                    teamAction={(team) => <FavoriteButton entityType="TEAM" entityId={team} />}
                />
                <div data-theme="dark" className="absolute inset-x-0 top-0 flex justify-between p-2">
                    <button type="button" onClick={onBack} aria-label={t('match.back')} className={heroButton}><ChevronLeft size={24} className="rtl:-scale-x-100" /></button>
                    {onShare && <button type="button" onClick={onShare} aria-label={t('share.title')} className={heroButton}><Share2 size={20} /></button>}
                </div>
            </div>

            <div role="group" aria-label={t('match.sections')} className="sticky top-[var(--bar-top)] z-20 grid grid-cols-4 border-b border-line bg-surface md:hidden">
                {TABS.map((value) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={tab === value}
                        onClick={() => setTab(value)}
                        className={`min-h-13 border-e border-line px-1 font-display text-lg font-bold last:border-e-0 ${tab === value ? 'text-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'text-muted'}`}
                    >
                        {t(`match.tab.${value}`)}
                    </button>
                ))}
            </div>

            <div className="flex flex-1 flex-col md:grid md:grid-cols-[1fr_22rem] md:grid-rows-[auto_1fr] xl:grid-cols-[20rem_1fr_22rem] xl:grid-rows-1">
                <div className="flex flex-col">
                    <Section title={t('match.summary')} className={only('bet', 'summary') + ' max-md:order-2'}><Summary match={match} events={events} /></Section>
                    <Section title={t('match.votes')} className={only('bet')}><PredictionTrends match={match} /></Section>
                </div>
                <div className="xl:border-s xl:border-line">
                    <Section title={t('match.lineups')} className={only('lineups')}><Lineups match={match} /></Section>
                </div>
                <div className="max-md:order-first md:col-start-2 md:row-span-2 md:row-start-1 md:border-s md:border-line xl:col-start-3 xl:row-span-1">
                    <Section title={t('bet.title')} className={only('bet')}>
                        <BetPanel match={match} coins={user.coins} predictions={predictions} initialChoice={initialChoice} onPlaceBet={onPlaceBet} />
                    </Section>
                    <Section title={t('match.chat')} className={only('chat')}><ChatPanel roomId={`match-${match.id}`} label={t('match.chat')} user={user} /></Section>
                </div>
            </div>
        </div>
    );
};
