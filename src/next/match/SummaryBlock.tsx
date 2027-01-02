import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Match, MatchEvent } from '../../features/match/types';
import { Block } from '../ui/Block';

const CARD: Record<string, string> = { CARD_YELLOW: 'bg-[#ffd21f]', CARD_RED: 'bg-[#d4001a]' };

/** Fil du match posé sur le fond : minute, fait de jeu, équipe, et le score après chaque but. Du plus récent au plus ancien. */
export const SummaryBlock: React.FC<{ match: Match; events: MatchEvent[] }> = ({ match, events }) => {
    const { t } = useTranslation();
    const isGoal = (event: MatchEvent) => event.type === 'GOAL' && !event.is_cancelled;
    const scoreAt = (index: number) => {
        const goals = events.slice(index).filter(isGoal);
        return `${goals.filter((e) => e.team === 'home').length} - ${goals.filter((e) => e.team === 'away').length}`;
    };
    return (
        <Block title={t('match.summary')}>
            {events.length === 0 && <p className="px-1 text-muted">{t('match.noEvents')}</p>}
            <ol className="divide-y divide-line">
                {events.map((event, index) => {
                    const label = event.team === 'system' && event.text ? event.text : t(`event.${event.type}`);
                    const assist = event.player_assist && (event.type === 'GOAL' ? t('event.assist', { player: event.player_assist }) : event.player_assist);
                    return (
                        <li key={event.id} className="grid grid-cols-[2.75rem_1fr] px-1 py-2.5">
                            <bdi dir="ltr" className={`font-semibold tabular-nums rtl:text-end ${isGoal(event) ? 'text-live' : 'text-muted'}`}>{event.minute}’</bdi>
                            <span className="min-w-0">
                                <span className={`block font-semibold ${event.is_cancelled ? 'text-muted line-through' : isGoal(event) ? 'text-live' : ''}`}>
                                    {CARD[event.type] && <span aria-hidden="true" className={`me-1.5 inline-block h-3.5 w-2.5 rounded-[2px] align-[-1px] ${CARD[event.type]}`} />}
                                    {label}{event.player_main && <> · <bdi>{event.player_main}</bdi></>}
                                </span>
                                <span className="block text-sm text-muted">
                                    {event.is_cancelled ? t('event.cancelled') : <>
                                        {event.team !== 'system' && <bdi>{match[event.team]}</bdi>}
                                        {isGoal(event) && <> · {scoreAt(index)}</>}
                                        {assist && <> · {assist}</>}
                                    </>}
                                </span>
                            </span>
                        </li>
                    );
                })}
            </ol>
        </Block>
    );
};
