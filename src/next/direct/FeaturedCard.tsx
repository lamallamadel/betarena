import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../../components/ui/TeamLogo';
import { promisedGain } from '../../features/match/bet';
import { MatchStatusLabel } from '../../features/match/components/MatchStatusLabel';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { hasScore, is1N2Open, isExactScoreOpen, isInPlay } from '../../features/match/status';
import type { Match } from '../../features/match/types';
import { useCoins } from '../../hooks/useCoins';
import { PATHS } from '../../routes/paths';
import type { Prediction } from '../../types/types';
import { Card } from '../ui/Card';
import { OddsLinks } from './OddsLinks';

interface FeaturedCardProps {
    match: Match;
    hideScore: boolean;
    /** Pronostics du joueur sur ce match. */
    predictions?: Prediction[];
}

/** Le match à l'affiche : où il en est, ce que le joueur a pronostiqué, et ce qu'il peut encore faire. */
export const FeaturedCard: React.FC<FeaturedCardProps> = ({ match, hideScore, predictions = [] }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const inPlay = isInPlay(match.status);
    const started = hasScore(match.status);
    const mine = predictions.find((p) => p.type === '1N2');
    const button = 'flex min-h-12 items-center justify-center rounded-xs bg-button px-5 font-display text-lg font-bold text-on-button hover:brightness-110';

    const team = (name: string, logo: string) => (
        <span className="flex min-w-0 flex-col items-center gap-1.5 text-center">
            <span className="grid h-10 place-items-center"><TeamLogo src={logo} size="lg" /></span>
            <bdi className="line-clamp-2 font-display text-lg leading-tight font-bold wrap-break-word">{name}</bdi>
        </span>
    );

    return (
        <Card tone="featured" className="px-4 pt-3 pb-4">
            <div className="flex items-baseline justify-between gap-3 text-sm font-semibold">
                <h2 className="min-w-0 truncate font-sans text-sm font-semibold">
                    <span className="text-accent">{t('direct.featured')}</span>
                    <span className="text-muted"> · <bdi>{match.competition}</bdi></span>
                </h2>
                <span className={`shrink-0 ${inPlay ? 'text-live' : 'text-muted'}`}><MatchStatusLabel match={match} long /></span>
            </div>

            <Link to={PATHS.match(match.id)} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-3 hover:brightness-110">
                {team(match.home, match.homeLogo)}
                {started ? (
                    <span className={`flex items-center gap-2 font-display text-5xl leading-none font-extrabold tabular-nums ${inPlay ? 'text-live' : ''}`}>
                        <span>{hideScore ? '?' : match.score?.h ?? 0}</span>
                        <span aria-hidden="true" className="text-3xl text-muted">-</span>
                        <span>{hideScore ? '?' : match.score?.a ?? 0}</span>
                    </span>
                ) : (
                    <span className="font-display text-3xl leading-none font-extrabold tabular-nums"><MatchStatusLabel match={match} /></span>
                )}
                {team(match.away, match.awayLogo)}
            </Link>

            {mine && (
                <p className="pb-3 text-center leading-snug">
                    <span className="font-semibold">{t('direct.myPick')} <PredictionLabel match={match} prediction={mine} /></span>
                    <span className="block text-sm text-muted">
                        {mine.status === 'WON' ? (hideScore ? t('match.predicted') : t('match.won', { amount: mine.gain ?? 0 }))
                            : mine.status === 'LOST' ? (hideScore ? t('match.predicted') : t('bet.lost'))
                            : mine.status === 'VOID' ? t('bet.refunded')
                            : t('direct.stakeGain', { stake: coins(mine.amount), gain: coins(promisedGain(mine)) })}
                    </span>
                </p>
            )}

            {is1N2Open(match)
                ? <OddsLinks wide match={match} selected={mine?.selection} />
                : isExactScoreOpen(match)
                    ? <Link to={PATHS.match(match.id)} className={button}>{t('home.predictScore')}</Link>
                    : started && <Link to={PATHS.match(match.id)} className={button}>{t('home.openLive')}</Link>}
        </Card>
    );
};
