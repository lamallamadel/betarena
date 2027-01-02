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
import { Card } from '../ui/Card';

interface MatchHeaderProps {
    match: Match;
    events: MatchEvent[];
    /** But qui vient d'être marqué, annoncé quelques secondes. */
    newGoal: MatchEvent | null;
    onBack: () => void;
    /** Absent : partage en pause. */
    onShare?: () => void;
}

/** Le match en grand : les deux équipes, le score ou l'heure, les buteurs, et l'annonce d'un but. */
export const MatchHeader: React.FC<MatchHeaderProps> = ({ match, events, newGoal, onBack, onShare }) => {
    const { t, i18n } = useTranslation();
    const started = hasScore(match.status);
    const inPlay = isInPlay(match.status);
    const goals = events.filter((e) => e.type === 'GOAL' && !e.is_cancelled && e.player_main).reverse();
    const kickoff: Date | undefined = match.kickoff_at?.toDate?.();
    const competition = competitionById(match.league_id);
    const iconButton = 'grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface-2';

    const team = (name: string, logo: string, id?: number) => (
        <div className="flex h-full min-w-0 flex-col items-center gap-1.5 text-center">
            <span className="grid h-14 place-items-center md:h-20 md:scale-125"><TeamLogo src={logo} size="xl" /></span>
            <bdi className="line-clamp-2 font-display text-xl leading-tight font-extrabold wrap-break-word md:text-3xl">
                {id ? <Link to={PATHS.team(id)} className="hover:underline">{name}</Link> : name}
            </bdi>
            <span className="mt-auto"><FavoriteButton entityType="TEAM" entityId={name} /></span>
        </div>
    );

    return (
        <Card tone="featured" className="pb-3">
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
            <div className="mx-auto grid max-w-3xl grid-cols-[1fr_auto_1fr] gap-3 px-3 md:gap-8 md:pt-1">
                {team(match.home, match.homeLogo, match.home_id)}
                <div className="flex flex-col items-center gap-2 pt-2 md:pt-4">
                    {started ? (
                        <p dir={i18n.dir()} className={`flex items-center gap-2 font-display text-6xl leading-none font-extrabold tabular-nums md:gap-4 md:text-8xl ${inPlay ? 'text-live' : ''}`}>
                            <span>{match.score?.h ?? 0}</span>
                            <span aria-hidden="true" className="text-4xl text-muted md:text-6xl">-</span>
                            <span>{match.score?.a ?? 0}</span>
                        </p>
                    ) : (
                        <p className="font-display text-5xl leading-none font-extrabold tabular-nums md:text-7xl"><MatchStatusLabel match={match} /></p>
                    )}
                    {started ? (
                        <p className={`rounded-xs bg-surface-2 px-3 py-1 text-sm font-bold whitespace-nowrap ${inPlay ? 'text-live' : ''}`}><MatchStatusLabel match={match} long /></p>
                    ) : kickoff && (
                        <p className="text-center text-sm text-muted">
                            {new Intl.DateTimeFormat(intlLocale(i18n.language), { weekday: 'long', day: 'numeric', month: 'long' }).format(kickoff)}
                        </p>
                    )}
                </div>
                {team(match.away, match.awayLogo, match.away_id)}
            </div>

            {goals.length > 0 && (
                <ul aria-label={t('match.scorers')} className="flex flex-wrap justify-center gap-x-5 gap-y-0.5 px-4 pt-2 text-sm">
                    {goals.map((goal) => <li key={goal.id}><bdi>{goal.player_main}</bdi> <bdi dir="ltr">{goal.minute}’</bdi></li>)}
                </ul>
            )}

            <div role="status">
                {newGoal && (
                    <p className="animate-slide-up mx-3 mt-3 rounded-lg bg-action px-4 py-2.5 text-center font-display text-xl font-extrabold text-on-action">
                        {t('match.goalFor', { team: newGoal.team === 'home' ? match.home : match.away })}
                        {newGoal.player_main && <> · <bdi>{newGoal.player_main}</bdi></>}
                    </p>
                )}
            </div>
        </Card>
    );
};
