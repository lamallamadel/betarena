import React, { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { intlLocale } from '../../../i18n';
import { PATHS } from '../../../routes/paths';
import type { Prediction } from '../../../types/types';
import { PREDICTION_REWARD } from '../../../utils/rewards';
import { PredictionLabel } from '../../match/components/PredictionLabel';
import { useMatchesByIds } from '../../match/hooks/useMatchesByIds';
import { hasScore } from '../../match/status';

const PAGE_SIZE = 10;

/** Pronostics du plus récent au plus ancien, par pages de dix. */
export const PredictionHistory: React.FC<{ predictions: Prediction[] }> = ({ predictions }) => {
    const { t, i18n } = useTranslation();
    const [count, setCount] = useState(PAGE_SIZE);
    const shown = [...predictions].sort((a, b) => b.timestamp - a.timestamp).slice(0, count);
    const matches = useMatchesByIds(shown.map((p) => p.matchId));
    const date = new Intl.DateTimeFormat(intlLocale(i18n.language), { day: 'numeric', month: 'short' });

    if (predictions.length === 0) return <p className="border-b border-line px-4 py-6 text-muted">{t('profile.noPredictions')}</p>;
    return (
        <>
            <ul className="divide-y divide-line border-b border-line">
                {shown.map((p) => {
                    const match = matches[p.matchId];
                    const outcome = p.status === 'WON' ? t('match.won', { amount: p.gain ?? 0 }) : p.status === 'LOST' ? t('bet.lost') : p.status === 'VOID' ? t('bet.refunded') : t('match.predicted');
                    const content = (
                        <>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm text-muted">
                                    {date.format(p.timestamp)}{' · '}
                                    {match ? <><bdi>{match.home}</bdi> – <bdi>{match.away}</bdi>{hasScore(match.status) && <> · {match.score.h} - {match.score.a}</>}</> : match === null ? t('profile.matchGone') : t('common.loading')}
                                </span>
                                <span className="font-semibold"><PredictionLabel match={match ?? { home: '1', away: '2' }} prediction={p} /></span>
                            </span>
                            <span className="text-end">
                                <span className={`block font-display text-lg font-bold ${p.status === 'WON' ? 'text-accent' : p.status === 'LOST' ? 'text-live' : 'text-muted'}`}>{outcome}</span>
                                {p.status === 'PENDING' && <span className="text-sm text-muted">{t('bet.rewardOf', { amount: PREDICTION_REWARD[p.type] })}</span>}
                            </span>
                        </>
                    );
                    const row = 'flex min-h-16 items-center gap-3 px-4 py-2.5';
                    return <li key={p.id}>{match ? <Link to={PATHS.match(match.id)} className={`${row} hover:bg-surface-2`}>{content}</Link> : <div className={row}>{content}</div>}</li>;
                })}
            </ul>
            {predictions.length > count && (
                <button type="button" onClick={() => setCount(count + PAGE_SIZE)} className="min-h-13 w-full border-b border-line font-semibold text-accent hover:bg-surface-2">{t('profile.more')}</button>
            )}
        </>
    );
};
