import { usesNextInterface } from '../../../next/interfaceChoice';
import { useCoins } from '../../../hooks/useCoins';
import React, { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { intlLocale } from '../../../i18n';
import { PATHS } from '../../../routes/paths';
import type { Prediction } from '../../../types/types';
import { PredictionLabel } from '../../match/components/PredictionLabel';
import { useMatchesByIds } from '../../match/hooks/useMatchesByIds';
import { hasScore } from '../../match/status';

const PAGE_SIZE = 10;

/** Pronostics du plus récent au plus ancien, par pages de dix. */
export const PredictionHistory: React.FC<{ predictions: Prediction[] }> = ({ predictions }) => {
    const { t, i18n } = useTranslation();
    const coins = useCoins();
    const [count, setCount] = useState(PAGE_SIZE);
    const shown = [...predictions].sort((a, b) => b.timestamp - a.timestamp).slice(0, count);
    const matches = useMatchesByIds(shown.map((p) => p.matchId));
    const odd = (value: number) => '×' + value.toLocaleString(intlLocale(i18n.language));
    const date = new Intl.DateTimeFormat(intlLocale(i18n.language), { day: 'numeric', month: 'short' });

    if (predictions.length === 0) return <p className="border-b border-line px-4 py-6 text-muted">{t('profile.noPredictions')}</p>;
    const list = (
        <ul className="divide-y divide-line border-b border-line">
            {shown.map((p) => {
                const match = matches[p.matchId];
                const outcome = p.status === 'WON' ? t('match.won', { amount: p.gain ?? 0 }) : p.status === 'LOST' ? t('bet.lost') : p.status === 'VOID' ? t('bet.refunded') : t('match.predicted');
                const content = (
                    <>
                        <span className="min-w-0 flex-1">
                            <span className={`block text-sm text-muted ${usesNextInterface() ? '' : 'truncate'}`}>
                                {date.format(p.timestamp)}{' · '}
                                {match ? <><bdi>{match.home}</bdi> – <bdi>{match.away}</bdi>{hasScore(match.status) && <> · {match.score.h} - {match.score.a}</>}</> : match === null ? t('profile.matchGone') : t('common.loading')}
                            </span>
                            <span className="font-semibold"><PredictionLabel match={match ?? { home: '1', away: '2' }} prediction={p} /></span>
                        </span>
                        <span className="text-end">
                            <span className={`block font-display text-lg font-bold ${p.status === 'WON' ? 'text-accent' : p.status === 'LOST' ? 'text-live' : 'text-muted'}`}>{outcome}</span>
                            <span className="text-sm text-muted">{t('bet.stakeOf', { amount: p.amount })}{usesNextInterface() && p.odd ? <> · <bdi dir="ltr">{odd(p.odd)}</bdi></> : null}</span>
                        </span>
                    </>
                );
                const row = 'flex min-h-16 items-center gap-3 px-4 py-2.5';
                return <li key={p.id}>{match ? <Link to={PATHS.match(match.id)} className={`${row} hover:bg-surface-2`}>{content}</Link> : <div className={row}>{content}</div>}</li>;
            })}
        </ul>
    );
    if (usesNextInterface()) return <div className="@container">
        {/* Le tableau demande 512 px : sur téléphone, le résultat sortait de l'écran */}
        <div className="@lg:hidden">{list}</div>
        <div className="hidden @lg:block">
            <table className="w-full text-start text-sm">
                <thead className="bg-surface-2 text-muted"><tr>{(['match','pick','stake','odd','result'] as const).map(key =>
                    <th key={key} scope="col" className="p-2 text-start">{t(`finish.${key}`)}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">{shown.map(p => {
                    const m = matches[p.matchId];
                    return <tr key={p.id}>
                        <th scope="row" className="min-w-28 p-2 text-start">
                            <span className="block text-xs font-normal text-muted">{date.format(p.timestamp)}</span>
                            {m ? <Link className="block py-1 hover:underline" to={PATHS.match(m.id)}><bdi>{m.home}</bdi> · <bdi>{m.away}</bdi>
                                {hasScore(m.status) && <bdi dir="ltr" className="block">{m.score.h} - {m.score.a}</bdi>}</Link> : t(m === null ? 'profile.matchGone' : 'common.loading')}
                        </th>
                        <td className="p-2"><PredictionLabel match={m ?? {home:'1',away:'2'}} prediction={p}/></td>
                        <td className="p-2">{coins(p.amount)}</td>
                        <td className="p-2"><bdi dir="ltr">{p.odd ? odd(p.odd) : '–'}</bdi></td>
                        <td className="p-2 font-semibold">{p.status === 'WON' ? t('match.won',{amount:p.gain})+' '+t('fantasy.coins') : t(p.status === 'LOST' ? 'bet.lost' : p.status === 'VOID' ? 'bet.refunded' : 'match.predicted')}</td>
                    </tr>;
                })}</tbody>
            </table>
        </div>
        {predictions.length > count && <button type="button" onClick={() => setCount(count+PAGE_SIZE)} className="min-h-12 w-full font-bold text-accent">{t('profile.more')}</button>}
    </div>;
    return (
        <>
            {list}
            {predictions.length > count && (
                <button type="button" onClick={() => setCount(count + PAGE_SIZE)} className="min-h-13 w-full border-b border-line font-semibold text-accent hover:bg-surface-2">{t('profile.more')}</button>
            )}
        </>
    );
};
