import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../../../components/ui/TeamLogo';
import { MatchStatusLabel } from '../../match/components/MatchStatusLabel';
import { areScoresHidden } from '../../match/spoiler';
import { hasScore, isInPlay } from '../../match/status';
import type { Match } from '../../match';
import { intlLocale } from '../../../i18n';
import { PATHS } from '../../../routes/paths';

/** Match sur une ligne étroite, avec sa date : colonnes latérales et page équipe. */
export const FixtureLine: React.FC<{ match: Match }> = ({ match }) => {
    const { i18n } = useTranslation();
    const inPlay = isInPlay(match.status);
    const kickoff: Date | undefined = match.kickoff_at?.toDate?.();
    const showDate = kickoff && !inPlay && kickoff.toDateString() !== new Date().toDateString();
    const showTime = !showDate || match.status !== 'FINISHED';

    const team = (name: string, logo: string, goals: number) => (
        <span className="flex items-center gap-2.5">
            <span className="grid w-6 shrink-0 place-items-center"><TeamLogo src={logo} size="sm" /></span>
            <bdi className="min-w-0 flex-1 truncate">{name}</bdi>
            {hasScore(match.status) && (
                <span className={`min-w-6 text-center font-display text-2xl leading-none font-extrabold tabular-nums ${inPlay ? 'text-live' : ''}`}>{areScoresHidden() ? '?' : goals}</span>
            )}
        </span>
    );

    return (
        <Link to={PATHS.match(match.id)} className={`grid grid-cols-[4.75rem_1fr] items-center gap-3 px-4 py-2.5 hover:bg-surface-2 ${inPlay ? 'bg-highlight' : ''}`}>
            <span className={`flex flex-col text-sm font-semibold ${inPlay ? 'text-live' : 'text-muted'}`}>
                {showDate && <span>{new Intl.DateTimeFormat(intlLocale(i18n.language), { weekday: 'short', day: 'numeric', month: 'short' }).format(kickoff)}</span>}
                {showTime && <span><MatchStatusLabel match={match} /></span>}
            </span>
            <span className="flex min-w-0 flex-col gap-1.5 font-semibold">
                {team(match.home, match.homeLogo, match.score?.h ?? 0)}
                {team(match.away, match.awayLogo, match.score?.a ?? 0)}
            </span>
        </Link>
    );
};
