import { SocialImpact } from '../team/LivePoints';
import type { MatchEvent } from '../../features/match/types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { coinsChange, holdsWith, promisedGain } from '../../features/match/bet';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { hasScore } from '../../features/match/status';
import type { Match } from '../../features/match/types';
import { useCoins, useSignedCoins } from '../../hooks/useCoins';
import type { Prediction } from '../../types/types';
import { Card } from '../ui/Card';

interface ImpactCardProps {
    userId: string;
    events: MatchEvent[];
    match: Match;
    /** Pronostics du joueur sur ce match. */
    predictions: Prediction[];
}

/**
 * Pendant le match : « Ce que ce but change pour toi », avec la ligne du pronostic (gain promis si le score tient).
 * Après : le résultat, en pièces reçues ou perdues.
 */
export const ImpactCard: React.FC<ImpactCardProps> = ({ match, predictions, userId, events }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const signed = useSignedCoins();
    if (!hasScore(match.status)) return null;

    const isOver = match.status === 'FINISHED';
    const hasGoal = (match.score?.h ?? 0) + (match.score?.a ?? 0) > 0;

    const outcome = (p: Prediction): { text: string; tone: string } => {
        if (p.status === 'WON') return { text: signed(coinsChange(p)), tone: 'text-accent' };
        if (p.status === 'LOST') return { text: signed(coinsChange(p)), tone: 'text-live' };
        if (p.status === 'VOID') return { text: t('bet.refunded'), tone: 'text-muted' };
        if (isOver) return { text: t('matchScreen.pending'), tone: 'text-muted' };
        return holdsWith(p, match.score)
            ? { text: t('matchScreen.holds', { amount: signed(promisedGain(p)) }), tone: 'text-accent' }
            : { text: t('matchScreen.notHolding'), tone: 'text-live' };
    };

    return (
        <Card title={t(isOver ? 'matchScreen.result' : hasGoal ? 'matchScreen.impactGoal' : 'matchScreen.impactNow')}>
            {predictions.length === 0
                ? <p className="px-4 pb-3 text-muted">{t('matchScreen.noBet')}</p>
                : (
                    <ul className="divide-y divide-line">
                        {predictions.map((p) => {
                            const { text, tone } = outcome(p);
                            return (
                                <li key={p.id} className="px-4 py-2.5">
                                    <span className={`block font-display text-xl leading-tight font-bold ${tone}`}>{text}</span>
                                    <span className="block text-sm text-muted">
                                        {t(p.type === '1N2' ? 'bet.winner' : 'bet.exactScore')} : <span className="font-semibold text-ink"><PredictionLabel match={match} prediction={p} /></span>
                                        {' · '}{t('bet.stakeOf', { amount: coins(p.amount) })}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            {!isOver && <SocialImpact userId={userId} match={match} events={events}/>}
        </Card>
    );
};
