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
import { MatchLineups } from './MatchLineups';
import { MatchSummary } from './MatchSummary';
import { PredictionTrends } from './PredictionTrends';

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
                    <Section title={t('match.summary')} className={only('bet', 'summary') + ' max-md:order-2'}><MatchSummary match={match} events={events} /></Section>
                    <Section title={t('match.votes')} className={only('bet')}><PredictionTrends match={match} /></Section>
                </div>
                <div className="xl:border-s xl:border-line">
                    <Section title={t('match.lineups')} className={only('lineups')}><MatchLineups match={match} /></Section>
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
