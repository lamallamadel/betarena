import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlayerInitials } from '../../../components/ui/PlayerInitials';
import { useCoins } from '../../../hooks/useCoins';
import { useBlitzRanking } from '../useBlitz';

export const BlitzRanking: React.FC<{ tournamentId: string; userId: string }> = ({ tournamentId, userId }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const ranking = useBlitzRanking(tournamentId);
    if (ranking === null) return <p className="px-4 py-6 text-muted">{t('common.loading')}</p>;
    if (ranking.length === 0) return <p className="px-4 py-6 text-muted">{t('blitz.noRanking')}</p>;
    return (
        <ol className="divide-y divide-line border-b border-line">
            {ranking.map((row) => {
                const isMe = row.user_id === userId;
                return (
                    <li key={row.user_id} className={`flex min-h-14 items-center gap-3 px-4 py-2 ${isMe ? 'bg-highlight' : ''}`}>
                        <span className={`w-9 font-display text-2xl font-extrabold tabular-nums ${row.win_amount > 0 ? 'text-gold' : 'text-muted'}`}>{row.rank}</span>
                        <PlayerInitials name={row.pseudo ?? ''} avatar={row.avatar} />
                        <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2"><bdi className="truncate font-semibold">{row.pseudo}</bdi>{isMe && <span className="text-sm font-semibold text-accent">{t('ranking.you')}</span>}</span>
                            {row.win_amount > 0 && <span className="text-sm text-gold">{t('blitz.won', { amount: coins(row.win_amount) })}</span>}
                        </span>
                        <span className="font-display text-xl font-bold tabular-nums">{t('fantasy.points', { value: row.total_score })}</span>
                    </li>
                );
            })}
        </ol>
    );
};
