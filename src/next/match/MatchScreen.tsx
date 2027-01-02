import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChatPanel } from '../../components/social/ChatPanel';
import { MatchLineups } from '../../features/match/components/MatchLineups';
import { MatchSummary } from '../../features/match/components/MatchSummary';
import type { BetFormInput } from '../../features/match/hooks/useBetForm';
import { is1N2Open, isExactScoreOpen } from '../../features/match/status';
import type { MatchEvent } from '../../features/match/types';
import type { RichUserProfile } from '../../types/types';
import { Card } from '../ui/Card';
import { BetCard } from './BetCard';
import { ImpactCard } from './ImpactCard';
import { MatchHeader } from './MatchHeader';
import { TrendCard } from './TrendCard';

interface MatchScreenProps extends Pick<BetFormInput, 'match' | 'predictions' | 'initialChoice' | 'onPlaceBet'> {
    events: MatchEvent[];
    newGoal: MatchEvent | null;
    user: RichUserProfile;
    onBack: () => void;
    /** Absent : partage en pause. */
    onShare?: () => void;
}

const TABS = ['bet', 'summary', 'lineups', 'chat'] as const;
type Tab = typeof TABS[number];

/**
 * Écran du match de la nouvelle interface.
 * Téléphone : le match, ce qu'il change pour le joueur, puis une rubrique à la fois.
 * À partir de 768 px, tout est visible sans changer de rubrique ; trois colonnes à partir de 1280 px.
 */
export const MatchScreen: React.FC<MatchScreenProps> = ({ match, events, newGoal, user, predictions, initialChoice, onPlaceBet, onBack, onShare }) => {
    const { t } = useTranslation();
    // Tant qu'un pronostic est possible, c'est lui qu'on montre ; ensuite, le fil du match
    const [tab, setTab] = useState<Tab>(() => (is1N2Open(match) || isExactScoreOpen(match) ? 'bet' : 'summary'));
    const only = (...tabs: Tab[]) => (tabs.includes(tab) ? '' : 'max-md:hidden');
    // Sur téléphone, les blocs des colonnes se suivent dans une seule liste
    const column = 'max-md:contents md:flex md:min-w-0 md:flex-col md:gap-4';

    return (
        <div className="flex flex-1 flex-col bg-app text-ink">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 py-3 md:max-w-[92rem] md:gap-4 xl:px-5 xl:py-5">
                <MatchHeader match={match} events={events} newGoal={newGoal} onBack={onBack} onShare={onShare} />

                <div className="flex flex-col gap-3 md:grid md:grid-cols-2 md:items-start md:gap-4 xl:grid-cols-[23rem_minmax(0,1fr)_21rem] xl:gap-5">
                    <div role="group" aria-label={t('match.sections')} className="order-2 grid grid-cols-4 gap-1 md:hidden">
                        {TABS.map((value) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={tab === value}
                                onClick={() => setTab(value)}
                                className="min-h-11 rounded-xs px-1 font-semibold text-muted aria-pressed:bg-action aria-pressed:text-on-action"
                            >
                                {t(`match.tab.${value}`)}
                            </button>
                        ))}
                    </div>

                    <div className={column}>
                        <div className="order-1 empty:hidden md:order-none"><ImpactCard userId={user.uid} events={events} match={match} predictions={predictions} /></div>
                        <div className={`order-3 md:order-none ${only('bet')}`}>
                            <BetCard match={match} coins={user.coins} predictions={predictions} initialChoice={initialChoice} onPlaceBet={onPlaceBet} />
                        </div>
                        <div className={`order-4 md:order-none ${only('bet')}`}><TrendCard match={match} /></div>
                    </div>

                    <div className={`${column} xl:grid xl:grid-cols-2 xl:items-start`}>
                        <Card title={t('match.summary')} className={`order-5 md:order-none ${only('summary')}`}><MatchSummary match={match} events={events} /></Card>
                        <Card title={t('match.lineups')} className={`order-5 md:order-none ${only('lineups')}`}><MatchLineups match={match} /></Card>
                    </div>

                    <div className="order-5 md:order-none md:col-start-2 xl:col-start-3">
                        <Card title={t('match.chat')} className={only('chat')}><ChatPanel roomId={`match-${match.id}`} label={t('match.chat')} user={user} /></Card>
                    </div>
                </div>
            </div>
        </div>
    );
};
