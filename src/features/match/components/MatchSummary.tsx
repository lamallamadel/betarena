import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Match, MatchEvent } from '../types';
import { TimelineEvent } from './TimelineEvent';

/** Fil du match : les faits de jeu, du plus récent au plus ancien, avec le score après chaque but. */
export const MatchSummary: React.FC<{ match: Match; events: MatchEvent[] }> = ({ match, events }) => {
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
