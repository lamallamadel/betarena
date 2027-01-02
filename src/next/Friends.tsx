import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameweeks } from '../features/fantasy/hooks/useGameweeks';
import { useSeasonRanking } from '../features/fantasy/hooks/useSeasonRanking';
import { seasonOf } from '../features/fantasy/ranking';
import { RankingTable } from '../features/fantasy/components/RankingTable';
import { rankMembers } from '../features/leagues/ranking';
import type { League } from '../features/leagues/types';
import { Card } from './ui/Card';

/** Podium des pronostics, puis classement Fantazia. `children` : la suite du classement des pronostics, dans la même carte que le podium. */
export function Friends({ league, userId, children }: {league: League; userId: string; children?: ReactNode}) {
    const { t } = useTranslation();
    const { reference, loading } = useGameweeks();
    const board = useSeasonRanking(userId, reference ? seasonOf(reference) : null, league);
    const week = Math.max(...(board?.top ?? []).flatMap(row => [...row.byGameweek.keys()]));
    return <div className="grid min-w-0 gap-3 p-3">
        <Card tone="featured">
            <h2 className="px-4 pt-4 text-center text-xl font-bold">{t('finish.league')}</h2>
            <ol className="flex items-end justify-center gap-2 px-3 pt-5">
                {rankMembers(league).slice(0,3).map((m,i) => <li key={m.uid} className={`w-[30%] text-center ${i === 1 ? 'order-first' : ''}`}>
                    <bdi className="block truncate font-bold">{m.pseudo}</bdi>
                    <span className="text-sm">{t('league.points',{value:m.points})}</span>
                    <strong className={`mt-2 block rounded-t-lg pt-2 font-display text-3xl ${m.rank === 1 ? 'h-20 bg-accent text-on-accent' : m.rank === 2 ? 'h-15 bg-surface-2' : 'h-12 bg-surface-2'}`}>{m.rank}</strong>
                </li>)}
            </ol>
            {children && <div data-tone="card" className="bg-surface text-ink">{children}</div>}
        </Card>
        <Card title={t('finish.season')}>
            {board?.started ? <RankingTable {...board} gameweek={week} userId={userId}/> :
                <p className="p-4 text-muted">{t(loading || (reference && board === undefined) ? 'common.loading' : board === null ? 'fantasy.rankingErrorTitle' : 'fantasy.rankingLeagueSoonText')}</p>}
        </Card>
    </div>;
}
