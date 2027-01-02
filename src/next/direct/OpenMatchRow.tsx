import React from 'react';
import { Link } from 'react-router';
import { TeamLogo } from '../../components/ui/TeamLogo';
import { MatchStatusLabel } from '../../features/match/components/MatchStatusLabel';
import type { Match } from '../../features/match/types';
import { PATHS } from '../../routes/paths';
import { OddsLinks } from './OddsLinks';

/** Match encore ouvert : l'heure, les deux équipes, et ce que rapporte chaque pronostic. */
export const OpenMatchRow: React.FC<{ match: Match; selected?: string }> = ({ match, selected }) => {
    const team = (name: string, logo: string) => (
        <span className="flex items-center gap-2">
            <span className="grid w-6 shrink-0 place-items-center"><TeamLogo src={logo} size="sm" /></span>
            <bdi className="line-clamp-2 min-w-0 flex-1 leading-tight wrap-break-word">{name}</bdi>
        </span>
    );
    return (
        <div className="flex items-center gap-2 py-2 ps-3 pe-2 sm:gap-2.5 sm:ps-4 sm:pe-2.5">
            <Link to={PATHS.match(match.id)} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 hover:underline sm:gap-2.5">
                <span className="w-10 shrink-0 text-sm font-semibold text-muted sm:w-11"><MatchStatusLabel match={match} /></span>
                <span className="flex min-w-0 flex-1 flex-col gap-1 font-semibold">
                    {team(match.home, match.homeLogo)}
                    {team(match.away, match.awayLogo)}
                </span>
            </Link>
            <OddsLinks match={match} selected={selected} />
        </div>
    );
};
