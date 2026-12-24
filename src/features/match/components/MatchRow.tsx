import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../../../components/ui/TeamLogo';
import { PATHS } from '../../../routes/paths';
import type { Prediction } from '../../../types/types';
import { CHOICES, hasScore, is1N2Open, isExactScoreOpen, isInPlay, votePercents } from '../status';
import type { Match } from '../types';
import { MatchStatusLabel } from './MatchStatusLabel';

interface MatchRowProps {
    match: Match;
    hideScore: boolean;
    /** Pronostics du joueur sur ce match. */
    predictions?: Prediction[];
}

/** Ligne d'un match. Avant le coup d'envoi, 1 / N / 2 ouvrent le match avec ce choix. */
export const MatchRow: React.FC<MatchRowProps> = ({ match, hideScore, predictions = [] }) => {
    const { t } = useTranslation();
    const inPlay = isInPlay(match.status);
    const showScore = hasScore(match.status);
    const percents = votePercents(match.votes);
    const myChoice = predictions.find((p) => p.type === '1N2')?.selection;
    const won = predictions.filter((p) => p.status === 'WON').reduce((sum, p) => sum + (p.gain ?? 0), 0);

    const team = (name: string, logo: string, goals: number) => (
        <span className="flex items-center gap-2.5">
            <span className="grid w-6 shrink-0 place-items-center"><TeamLogo src={logo} size="sm" /></span>
            <bdi className="min-w-0 flex-1 truncate">{name}</bdi>
            {showScore && <span className={`min-w-6 text-center font-display text-2xl leading-none font-extrabold tabular-nums ${inPlay ? 'text-live' : ''}`}>{hideScore ? '?' : goals}</span>}
        </span>
    );

    const note = won > 0 && !hideScore ? <span className="font-semibold text-accent">{t('match.won', { amount: won })}</span>
        : isExactScoreOpen(match.status) ? <span className="font-semibold text-accent">{t('match.exactOpen')}</span>
        : predictions.some((p) => p.status === 'PENDING') ? t('match.predicted')
        : t('match.closed');

    return (
        <div className={`relative grid grid-cols-[3.75rem_1fr_auto] items-center gap-x-3 px-4 py-2.5 hover:bg-surface-2 sm:grid-cols-[5rem_1fr_auto] ${inPlay ? 'bg-highlight' : ''}`}>
            <span className={`text-sm font-semibold ${inPlay ? 'text-live' : 'text-muted'}`}><MatchStatusLabel match={match} /></span>
            <Link to={PATHS.match(match.id)} className="flex min-w-0 flex-col gap-1.5 font-semibold after:absolute after:inset-0">
                {team(match.home, match.homeLogo, match.score?.h ?? 0)}
                {team(match.away, match.awayLogo, match.score?.a ?? 0)}
            </Link>
            {is1N2Open(match.status) ? (
                <div className="relative z-10 flex gap-0.5">
                    {CHOICES.map((choice) => {
                        const isMine = choice === myChoice;
                        const label = choice === 'N' ? t('match.draw') : t('match.teamWins', { team: choice === '1' ? match.home : match.away });
                        return (
                            <Link
                                key={choice}
                                to={`${PATHS.match(match.id)}?choix=${choice}`}
                                aria-label={[label, percents && t('match.votePercent', { value: percents[choice] }), isMine && t('match.myPick')].filter(Boolean).join(', ')}
                                className={`flex h-12 w-11 flex-col items-center justify-center sm:w-16 ${isMine ? 'bg-accent text-on-accent' : 'bg-surface-2 hover:bg-line'}`}
                            >
                                <span className="font-display text-lg leading-tight font-bold">{choice}</span>
                                <span className={`text-xs ${isMine ? '' : 'text-muted'}`}>{percents ? <bdi dir="ltr">{percents[choice]} %</bdi> : '–'}</span>
                            </Link>
                        );
                    })}
                </div>
            ) : (
                <span className="w-24 text-end xl:w-48 text-sm text-muted max-sm:hidden">{note}</span>
            )}
        </div>
    );
};
