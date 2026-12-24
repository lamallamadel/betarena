import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlayerInitials } from '../../../components/ui/PlayerInitials';
import type { RankingRow } from '../ranking';

interface RankingTableProps {
    top: RankingRow[];
    near: RankingRow[];
    userId: string;
    /** Dernière journée comptée. */
    gameweek: number;
}

export const RankingTable: React.FC<RankingTableProps> = ({ top, near, userId, gameweek }) => {
    const { t } = useTranslation();
    const th = 'h-10 px-2 text-end text-sm font-semibold text-muted';
    const row = (entry: RankingRow) => (
        <tr key={entry.userId} className={entry.userId === userId ? 'bg-highlight' : ''}>
            <td className="ps-4 font-display text-xl font-extrabold tabular-nums xl:ps-6">{entry.rank}</td>
            <th scope="row" className="w-full max-w-0 px-2 text-start font-semibold">
                <span className="flex min-h-14 items-center gap-2.5">
                    <PlayerInitials name={entry.pseudo} avatar={entry.avatar} />
                    <bdi className="truncate">{entry.pseudo}</bdi>
                    {entry.userId === userId && <span className="shrink-0 text-sm text-muted">{t('ranking.you')}</span>}
                </span>
            </th>
            <td className="px-2 text-end text-muted tabular-nums"><bdi dir="ltr">{entry.byGameweek.get(gameweek) ?? '–'}</bdi></td>
            <td className="ps-2 pe-4 text-end font-display text-2xl font-extrabold tabular-nums xl:pe-6"><bdi dir="ltr">{entry.points}</bdi></td>
        </tr>
    );
    return (
        <table className="w-full border-b border-line">
            <thead>
                <tr className="border-b border-line">
                    <th scope="col" className={`${th} ps-4 text-start! xl:ps-6`}>#</th>
                    <th scope="col" className={`${th} text-start!`}>{t('league.player')}</th>
                    <th scope="col" className={`${th} xl:min-w-28`}>{t('fantasy.gameweekShort', { number: gameweek })}</th>
                    <th scope="col" className={`${th} pe-4 xl:min-w-28 xl:pe-6`}>{t('standings.long.points')}</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-line">
                {top.map(row)}
                {near.length > 0 && <tr aria-hidden="true"><td colSpan={4} className="bg-surface-2 py-1 text-center text-muted">…</td></tr>}
                {near.map(row)}
            </tbody>
        </table>
    );
};
