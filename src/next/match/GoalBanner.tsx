import React from 'react';
import { useTranslation } from 'react-i18next';
import { isInPlay } from '../../features/match/status';
import type { Match, MatchEvent } from '../../features/match/types';

/** « BUT Benali, 64’ · Raja CA » : le dernier but, tant que le match se joue. Un but qui arrive est annoncé aux lecteurs d'écran. */
export const GoalBanner: React.FC<{ match: Match; events: MatchEvent[]; newGoal: MatchEvent | null }> = ({ match, events, newGoal }) => {
    const { t } = useTranslation();
    const goal = isInPlay(match.status) ? events.find((e) => e.type === 'GOAL' && !e.is_cancelled) : undefined;
    return (
        <div role="status" className="empty:hidden">
            {goal && (
                <p key={goal.id} className={`goal-banner ${newGoal?.id === goal.id ? 'animate-slide-up' : ''}`}>
                    <strong>{t('event.GOAL')}</strong>{' '}
                    {goal.player_main && <><bdi>{goal.player_main}</bdi>{', '}</>}<bdi dir="ltr">{goal.minute}’</bdi>{' · '}
                    <bdi>{goal.team === 'home' ? match.home : match.away}</bdi>
                </p>
            )}
        </div>
    );
};
