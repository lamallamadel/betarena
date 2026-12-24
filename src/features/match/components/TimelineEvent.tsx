import React from 'react';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../../../components/ui/TeamLogo';
import type { MatchEvent } from '../types';

interface TimelineEventProps {
    event: MatchEvent;
    /** Écusson de l'équipe concernée. */
    logo?: string;
    /** Score après un but, « 1 - 0 ». */
    score?: string;
}

/** Une ligne du résumé : minute, équipe, fait de jeu, score. */
export const TimelineEvent: React.FC<TimelineEventProps> = ({ event, logo, score }) => {
    const { t } = useTranslation();
    const label = event.team === 'system' && event.text ? event.text : t(`event.${event.type}`);
    const card = event.type === 'CARD_YELLOW' ? 'bg-[#ffd21f]' : event.type === 'CARD_RED' ? 'bg-[#d4001a]' : null;

    return (
        <div className={`grid grid-cols-[2.5rem_1.5rem_1fr_auto] items-center gap-3 px-4 py-3 ${event.is_cancelled ? 'text-muted' : ''}`}>
            <bdi dir="ltr" className="font-display text-xl font-bold text-muted rtl:text-end">{event.minute}’</bdi>
            <span className="grid place-items-center">{logo && <TeamLogo src={logo} size="sm" />}</span>
            <span className="min-w-0">
                <span className={`flex items-center gap-2 font-semibold ${event.is_cancelled ? 'line-through' : ''}`}>
                    {card && <span aria-hidden="true" className={`h-4 w-3 ${card}`} />}
                    {label}
                </span>
                {event.player_main && (
                    <span className="block text-sm text-muted">
                        <bdi>{event.player_main}</bdi>
                        {event.player_assist && <> · {event.type === 'GOAL' ? t('event.assist', { player: event.player_assist }) : event.player_assist}</>}
                    </span>
                )}
                {event.is_cancelled && <span className="block text-sm">{t('event.cancelled')}</span>}
            </span>
            {score && <span className="font-display text-2xl font-extrabold tabular-nums">{score}</span>}
        </div>
    );
};
