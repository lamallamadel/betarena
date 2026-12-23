import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../../../components/ui/TeamLogo';
import { PATHS } from '../../../routes/paths';
import { intlLocale } from '../../../i18n';
import type { Match } from '../types';

const LIVE = ['LIVE', 'LIVE_1ST_HALF', 'LIVE_2ND_HALF'];
const NOT_STARTED = ['SCHEDULED', 'PRE_MATCH', 'POSTPONED', 'CANCELLED'];

/** Ligne d'un match : équipes l'une sous l'autre sur mobile, face à face sur écran large. */
export const MatchRow: React.FC<{ match: Match; hideScore: boolean }> = ({ match, hideScore }) => {
    const { t, i18n } = useTranslation();
    const isLive = LIVE.includes(match.status);
    const isHalfTime = match.status === 'HALF_TIME';
    const hasScore = !NOT_STARTED.includes(match.status);

    const kickoff: Date | undefined = match.kickoff_at?.toDate?.();
    const time = kickoff
        ? new Intl.DateTimeFormat(intlLocale(i18n.language), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(kickoff)
        : match.time;

    const status = isLive ? <><span className="sr-only">{t('match.live')} </span><bdi dir="ltr">{match.minute}’</bdi></>
        : isHalfTime ? t('match.halfTime')
        : match.status === 'FINISHED' ? t('match.finished')
        : match.status === 'POSTPONED' ? t('match.postponed')
        : match.status === 'CANCELLED' ? t('match.cancelled')
        : <bdi dir="ltr">{time}</bdi>;

    const score = (value: number) => (hasScore ? (hideScore ? '?' : value) : '');
    const scoreClass = `min-w-6 text-center font-display text-2xl leading-none font-extrabold tabular-nums ${isLive ? 'text-live' : ''}`;

    return (
        <Link to={PATHS.match(match.id)} className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3 px-4 py-2.5 hover:bg-surface-2 sm:py-3">
            <span className={`text-sm font-semibold ${isLive || isHalfTime ? 'text-live' : 'text-muted'}`}>{status}</span>
            <span className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[1fr_auto_auto_1fr]">
                <span className="flex items-center gap-2.5 font-semibold sm:flex-row-reverse">
                    <TeamLogo src={match.homeLogo} size="sm" /><bdi>{match.home}</bdi>
                </span>
                <span className={scoreClass}>{score(match.score?.h ?? 0)}</span>
                <span className="flex items-center gap-2.5 font-semibold sm:order-last">
                    <TeamLogo src={match.awayLogo} size="sm" /><bdi>{match.away}</bdi>
                </span>
                <span className={scoreClass}>{score(match.score?.a ?? 0)}</span>
            </span>
        </Link>
    );
};
