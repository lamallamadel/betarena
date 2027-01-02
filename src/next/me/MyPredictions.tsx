import React, { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { promisedGain } from '../../features/match/bet';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { useMatchesByIds } from '../../features/match/hooks/useMatchesByIds';
import { isInPlay } from '../../features/match/status';
import { pendingTotals, predictionStats } from '../../features/profile/stats';
import { intlLocale } from '../../i18n';
import { PATHS } from '../../routes/paths';
import type { Match, Prediction } from '../../types/types';
import { Block } from '../ui/Block';
import { Card } from '../ui/Card';
import { CoinsChange } from './CoinsChange';

const PAGE_SIZE = 10;
/** Téléphone : les derniers seulement, le reste derrière « tout voir ». */
const PREVIEW_SIZE = 3;

/** « Vainqueur : Raja CA », « Score exact 2 - 1 », « Nul ». */
const Pick: React.FC<{ match: Match | null | undefined; prediction: Prediction }> = ({ match, prediction }) => {
    const { t } = useTranslation();
    const prefix = prediction.type === 'EXACT_SCORE' ? `${t('bet.exactScore')} ` : prediction.type === '1N2' && prediction.selection !== 'N' ? `${t('bet.winner')} : ` : '';
    return <>{prefix}<PredictionLabel match={match ?? { home: '1', away: '2' }} prediction={prediction} /></>;
};

const Result: React.FC<{ match: Match | null | undefined; prediction: Prediction }> = ({ match, prediction }) => {
    const { t } = useTranslation();
    if (prediction.status === 'PENDING') return <span className="text-sm font-semibold">{t(match && isInPlay(match.status) ? 'profile.inPlay' : 'profile.waiting')}</span>;
    return <CoinsChange prediction={prediction} />;
};

/** Solde, mises en jeu, puis tous les pronostics : tableau sur ordinateur, liste sur téléphone. */
export const MyPredictions: React.FC<{ predictions: Prediction[]; coins: number; className?: string }> = ({ predictions, coins, className = '' }) => {
    const { t, i18n } = useTranslation();
    const locale = intlLocale(i18n.language);
    const { format } = new Intl.NumberFormat(locale);
    const odds = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
    const [count, setCount] = useState(PAGE_SIZE);
    const [all, setAll] = useState(false);
    const shown = [...predictions].sort((a, b) => b.timestamp - a.timestamp).slice(0, count);
    const matches = useMatchesByIds(shown.map((p) => p.matchId));
    const { total, won } = predictionStats(predictions);
    const pending = pendingTotals(predictions);

    const teams = (match: Match | null | undefined) => (match ? <><bdi>{match.home}</bdi> – <bdi>{match.away}</bdi></> : t(match === null ? 'profile.matchGone' : 'common.loading'));
    const summary = `${t('profile.count', { count: total })} · ${t('profile.wonCount', { count: won })}`;
    const more = predictions.length > count;
    return (
        <Block
            title={t('home.myPredictions')}
            className={className}
            aside={total > 0 && <>
                <span className="max-md:hidden">{summary}</span>
                {total > PREVIEW_SIZE && !all && <button type="button" onClick={() => setAll(true)} className="-my-3 min-h-11 font-semibold hover:text-ink md:hidden">{t('profile.seeAll')}</button>}
            </>}
        >
            <dl className="mb-2.5 grid grid-cols-3 gap-2.5 max-md:hidden">
                {([['balance', format(coins)], ['staked', format(pending.stake)], ['gain', pending.gain ? `+${format(pending.gain)}` : '0']] as const).map(([key, value]) => (
                    <Card key={key}>
                        <div className="flex flex-col-reverse justify-end px-4 py-3">
                            <dd className={`font-display text-2xl font-extrabold tabular-nums ${key === 'gain' && pending.gain ? 'text-accent' : ''}`}><bdi dir="ltr">{value}</bdi></dd>
                            <dt className="label-caps text-muted">{t(`profile.money.${key}`)}</dt>
                        </div>
                    </Card>
                ))}
            </dl>
            <Card className="@container">
                {total === 0 && <p className="p-4 text-muted">{t('profile.noPredictions')}</p>}
                {total > 0 && <>
                    <ul className="divide-y divide-line @lg:hidden">
                        {shown.map((p, index) => {
                            const match = matches[p.matchId];
                            const content = <>
                                <span className="min-w-0 flex-1">
                                    <span className="block font-semibold"><Pick match={match} prediction={p} /></span>
                                    <span className="block text-sm text-muted">{teams(match)} · {t('profile.stake', { amount: format(p.amount) })}</span>
                                </span>
                                <Result match={match} prediction={p} />
                            </>;
                            const row = 'flex min-h-14 items-center gap-3 px-4 py-2.5';
                            return (
                                <li key={p.id} className={!all && index >= PREVIEW_SIZE ? 'max-md:hidden' : ''}>
                                    {match ? <Link to={PATHS.match(match.id)} className={`${row} hover:bg-surface-2`}>{content}</Link> : <div className={row}>{content}</div>}
                                </li>
                            );
                        })}
                    </ul>
                    <table className="hidden w-full @lg:table">
                        <thead>
                            <tr className="border-b border-line">
                                {(['match', 'pick', 'stake', 'odd', 'result'] as const).map((key) => (
                                    <th key={key} scope="col" className={`label-caps px-2 py-3 font-semibold text-muted first:ps-4 last:pe-4 ${key === 'match' || key === 'pick' ? 'text-start' : 'text-end'}`}>{t(`finish.${key}`)}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {shown.map((p) => {
                                const match = matches[p.matchId];
                                const inPlay = match && p.status === 'PENDING' && isInPlay(match.status);
                                return (
                                    <tr key={p.id} className={inPlay ? 'bg-surface-2' : ''}>
                                        <th scope="row" className="py-2 ps-4 pe-2 text-start">
                                            {match ? <Link to={PATHS.match(match.id)} className="block font-semibold hover:underline">{teams(match)}</Link> : <span className="font-semibold">{teams(match)}</span>}
                                            <span className="block text-sm font-normal text-muted">{match && <><bdi>{match.competition}</bdi> · </>}{date.format(p.timestamp)}</span>
                                        </th>
                                        <td className="p-2"><Pick match={match} prediction={p} /></td>
                                        <td className="p-2 text-end tabular-nums">{format(p.amount)}</td>
                                        <td className="p-2 text-end tabular-nums"><bdi dir="ltr" className="whitespace-nowrap">× {odds.format(p.odd || promisedGain(p) / p.amount)}</bdi></td>
                                        <td className="py-2 ps-2 pe-4 text-end"><Result match={match} prediction={p} /></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </>}
            </Card>
            {more && <button type="button" onClick={() => setCount(count + PAGE_SIZE)} className={`min-h-12 w-full font-semibold text-muted hover:text-ink ${all ? '' : 'max-md:hidden'}`}>{t('profile.more')}</button>}
        </Block>
    );
};
