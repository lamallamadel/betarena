import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, Share2 } from 'lucide-react';
import { FavoriteButton } from '../../components/ui/FavoriteButton';
import { TeamLogo } from '../../components/ui/TeamLogo';
import { competitionById } from '../../features/competition/competitions';
import { MatchStatusLabel } from '../../features/match/components/MatchStatusLabel';
import { hasScore, isInPlay } from '../../features/match/status';
import type { Match, MatchEvent } from '../../features/match/types';
import { intlLocale } from '../../i18n';
import { PATHS } from '../../routes/paths';

interface MatchHeaderProps {
    match: Match;
    events: MatchEvent[];
    onBack: () => void;
    /** Absent : partage en pause. */
    onShare?: () => void;
}

/** Le match en grand : les deux équipes, le score ou l'heure et les buteurs, posés sur le fond. */
export const MatchHeader: React.FC<MatchHeaderProps> = ({ match, events, onBack, onShare }) => {
    const { t, i18n } = useTranslation();
    const started = hasScore(match.status);
    const inPlay = isInPlay(match.status);
    const goals = events.filter((e) => e.type === 'GOAL' && !e.is_cancelled && e.player_main).reverse();
    const kickoff: Date | undefined = match.kickoff_at?.toDate?.();
    const competition = competitionById(match.league_id);
    const iconButton = 'grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface-2';

    const team = (name: string, logo: string, id: number | undefined, isAway = false) => (
        <div className={`flex min-w-0 flex-col items-center gap-1.5 text-center md:gap-4 ${isAway ? 'md:flex-row-reverse md:text-end' : 'md:flex-row md:text-start'}`}>
            <span className="grid h-14 shrink-0 place-items-center md:h-16"><TeamLogo src={logo} size="xl" /></span>
            <bdi className="line-clamp-2 font-display text-lg leading-tight font-extrabold wrap-break-word md:text-3xl">
                {id ? <Link to={PATHS.team(id)} className="hover:underline">{name}</Link> : name}
            </bdi>
            <span className="mt-auto md:my-auto"><FavoriteButton entityType="TEAM" entityId={name} /></span>
        </div>
    );

    return (
        <div className="pb-1 md:border-b md:border-line md:pb-4">
            <div className="flex items-center gap-1 px-1 pt-1">
                <button type="button" onClick={onBack} aria-label={t('match.back')} className={iconButton}><ChevronLeft size={24} className="rtl:-scale-x-100" /></button>
                <p className="label-caps min-w-0 flex-1 truncate text-center text-sm font-semibold">
                    <bdi>{competition ? <Link to={PATHS.competition(competition.id)} className="hover:underline">{match.competition}</Link> : match.competition}</bdi>
                    {match.league_round && <span className="text-muted"> · <bdi>{match.league_round}</bdi></span>}
                </p>
                {onShare
                    ? <button type="button" onClick={onShare} aria-label={t('share.title')} className={iconButton}><Share2 size={20} /></button>
                    : <span className="size-11 shrink-0" />}
            </div>

            <h1 className="sr-only">{match.home} – {match.away}</h1>
            <div className="grid grid-cols-[1fr_auto_1fr] gap-3 px-1 md:items-center md:gap-8 md:px-4">
                {team(match.home, match.homeLogo, match.home_id)}
                <div className="flex flex-col items-center gap-2 pt-1">
                    {started ? (
                        <p dir={i18n.dir()} className={`flex items-center gap-2 font-display text-6xl leading-none font-extrabold tabular-nums md:gap-4 md:text-8xl`}>
                            <span>{match.score?.h ?? 0}</span>
                            <span aria-hidden="true" className="text-4xl text-muted md:text-6xl">-</span>
                            <span>{match.score?.a ?? 0}</span>
                        </p>
                    ) : (
                        <p className="font-display text-5xl leading-none font-extrabold tabular-nums md:text-7xl"><MatchStatusLabel match={match} /></p>
                    )}
                    {started ? (
                        <p className={`rounded-lg border px-3 py-0.5 text-sm font-bold whitespace-nowrap ${inPlay ? 'border-live text-live' : 'border-line text-muted'}`}><MatchStatusLabel match={match} long /></p>
                    ) : kickoff && (
                        <p className="text-center text-sm text-muted">
                            {new Intl.DateTimeFormat(intlLocale(i18n.language), { weekday: 'long', day: 'numeric', month: 'long' }).format(kickoff)}
                        </p>
                    )}
                </div>
                {team(match.away, match.awayLogo, match.away_id, true)}
            </div>

            {goals.length > 0 && (
                <ul aria-label={t('match.scorers')} className={`flex flex-wrap justify-center gap-x-5 gap-y-0.5 px-4 pt-2 text-sm text-muted ${inPlay ? 'max-md:hidden' : ''}`}>
                    {goals.map((goal) => <li key={goal.id}><bdi>{goal.player_main}</bdi> <bdi dir="ltr">{goal.minute}’</bdi></li>)}
                </ul>
            )}
        </div>
    );
};
