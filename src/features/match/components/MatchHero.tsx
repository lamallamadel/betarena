import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { photoOfLeague } from '../../../components/ui/photos';
import { TeamLogo } from '../../../components/ui/TeamLogo';
import { intlLocale } from '../../../i18n';
import { PATHS } from '../../../routes/paths';
import { competitionById } from '../../competition/competitions';
import { hasScore, isInPlay } from '../status';
import type { Match, MatchEvent } from '../types';
import { MatchStatusLabel } from './MatchStatusLabel';

interface MatchHeroProps {
    match: Match;
    events: MatchEvent[];
    newGoal?: MatchEvent | null;
    hideScore?: boolean;
    /** Sous le nom de chaque équipe (étoile favori). */
    teamAction?: (team: string) => React.ReactNode;
    /** Balise du titre : h1 sur la page match, h2 sur l'accueil. */
    as?: 'h1' | 'h2';
    /** Accueil : moins haut sur mobile, pour laisser voir les matchs. */
    compact?: boolean;
    children?: React.ReactNode;
}

/** Grand score sur la photo du stade. Reste sombre dans les deux thèmes. */
export const MatchHero: React.FC<MatchHeroProps> = ({ match, events, newGoal, hideScore = false, teamAction, as: Heading = 'h1', compact = false, children }) => {
    const { t, i18n } = useTranslation();
    const started = hasScore(match.status);
    const goals = hideScore ? [] : events.filter((e) => e.type === 'GOAL' && !e.is_cancelled && e.player_main).reverse();
    const kickoff: Date | undefined = match.kickoff_at?.toDate?.();

    const competition = competitionById(match.league_id);
    const photo = photoOfLeague(match.league_id);

    const team = (name: string, logo: string, id?: number) => (
        <div className="flex min-w-0 flex-col items-center gap-2 text-center md:gap-3">
            <span className="grid h-14 place-items-center md:h-24 md:scale-150"><TeamLogo src={logo} size="xl" /></span>
            <bdi className="font-display text-2xl leading-none font-extrabold text-balance md:text-4xl lg:text-5xl">{id ? <Link to={PATHS.team(id)} className="hover:underline">{name}</Link> : name}</bdi>
            {teamAction?.(name)}
        </div>
    );

    return (
        <section data-theme="dark" className="relative isolate overflow-hidden border-b border-line bg-app text-ink">
            <img src={photo.src} alt="" className={`absolute inset-0 -z-20 size-full object-cover ${photo.position}`} />
            <div className="absolute inset-0 -z-10 bg-linear-to-b from-app/80 via-app/60 to-app/80" />

            <div className={`mx-auto max-w-5xl px-4 ${compact ? 'py-4' : 'py-7'} md:py-10`}>
                <Heading className="sr-only">{match.home} – {match.away}</Heading>
                <p className="text-center font-semibold">
                    <bdi>{competition ? <Link to={PATHS.competition(competition.id)} className="hover:underline">{match.competition}</Link> : match.competition}</bdi>
                    {match.league_round && <span className="text-muted"> · <bdi>{match.league_round}</bdi></span>}
                </p>

                <div className={`grid grid-cols-[1fr_auto_1fr] items-start gap-3 md:gap-8 ${compact ? 'pt-2 md:pt-5' : 'pt-5'}`}>
                    {team(match.home, match.homeLogo, match.home_id)}
                    <div className="flex flex-col items-center gap-3">
                        {started ? (
                            <p dir={i18n.dir()} className="flex items-center gap-2 font-display text-7xl leading-[0.85] font-extrabold tabular-nums md:gap-4 md:text-[9rem]">
                                <span>{hideScore ? '?' : match.score?.h ?? 0}</span>
                                <span aria-hidden="true" className="h-2 w-5 bg-current md:h-5 md:w-12" />
                                <span>{hideScore ? '?' : match.score?.a ?? 0}</span>
                            </p>
                        ) : (
                            <p className="font-display text-5xl leading-none font-extrabold tabular-nums md:text-8xl"><MatchStatusLabel match={match} /></p>
                        )}
                        {started ? (
                            <p className={`px-3 py-1 font-display text-lg font-bold whitespace-nowrap ${isInPlay(match.status) ? 'bg-[#d4001a] text-white' : 'bg-surface-2'}`}>
                                <MatchStatusLabel match={match} long />
                            </p>
                        ) : kickoff && (
                            <p className="text-center text-muted">
                                {new Intl.DateTimeFormat(intlLocale(i18n.language), { weekday: 'long', day: 'numeric', month: 'long' }).format(kickoff)}
                            </p>
                        )}
                    </div>
                    {team(match.away, match.awayLogo, match.away_id)}
                </div>

                {goals.length > 0 && (
                    <ul aria-label={t('match.scorers')} className="flex flex-wrap justify-center gap-x-6 gap-y-1 pt-5">
                        {goals.map((goal) => <li key={goal.id}><bdi>{goal.player_main}</bdi> <bdi dir="ltr">{goal.minute}’</bdi></li>)}
                    </ul>
                )}

                {children && <div className={`flex flex-wrap justify-center gap-2.5 ${compact ? 'pt-4 md:pt-6' : 'pt-6'}`}>{children}</div>}
            </div>

            <div role="status">
                {newGoal && !hideScore && (
                    <p className="animate-slide-up bg-accent px-4 py-3 text-center font-display text-2xl font-extrabold text-on-accent">
                        {t('match.goalFor', { team: newGoal.team === 'home' ? match.home : match.away })}
                        {newGoal.player_main && <> · <bdi>{newGoal.player_main}</bdi></>}
                    </p>
                )}
            </div>
        </section>
    );
};
