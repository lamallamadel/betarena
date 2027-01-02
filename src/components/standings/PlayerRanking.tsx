import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLeaderboard, type LeaderboardEntry } from '../../hooks/useLeaderboard';
import { PlayerInitials } from '../ui/PlayerInitials';
import { intlLocale } from '../../i18n';

/** Classement des joueurs par pièces (RG-B05), avec la place du joueur connecté. */
export const PlayerRanking: React.FC<{ userId: string }> = ({ userId }) => {
    const { t, i18n } = useTranslation();
    const { top, loading, me, myRank } = useLeaderboard(userId);
    const format = new Intl.NumberFormat(intlLocale(i18n.language)).format;

    const row = (entry: LeaderboardEntry, rank: number | null) => {
        const isMe = entry.userId === userId;
        return (
            <div className={`grid min-h-14 grid-cols-[3.25rem_2.25rem_1fr_auto] items-center gap-3 px-4 py-2 ${isMe ? 'bg-highlight' : ''}`}>
                <span className={`font-display font-extrabold tabular-nums ${rank !== null && rank <= 3 ? 'text-3xl text-gold' : 'text-xl text-muted'}`}>{rank === null ? '–' : format(rank)}</span>
                <PlayerInitials name={entry.pseudo} avatar={entry.avatar} />
                <span className="min-w-0">
                    <span className="flex items-baseline gap-2">
                        <bdi className="truncate font-semibold">{entry.pseudo}</bdi>
                        {isMe && <span className="shrink-0 text-sm font-semibold text-accent">{t('ranking.you')}</span>}
                    </span>
                    <span className="text-sm text-muted">{t('ranking.details', { level: entry.level, exact: entry.exactScoreCount })}</span>
                </span>
                <span className="font-display text-xl font-bold whitespace-nowrap text-gold tabular-nums">{t('header.coins', { amount: format(entry.totalCoins) })}</span>
            </div>
        );
    };

    if (loading) return <p className="px-4 py-10 text-muted">{t('common.loading')}</p>;
    if (top.length === 0) return <p className="px-4 py-10 text-muted">{t('ranking.empty')}</p>;
    return (
        <div>
            <p className="border-b border-line px-4 py-3 text-muted">{t('ranking.rule')}</p>
            <ol className="divide-y divide-line border-b border-line">
                {top.map((entry, i) => <li key={entry.userId}>{row(entry, i + 1)}</li>)}
            </ol>
            {/* Au-delà des premiers : sa propre ligne reste visible en bas */}
            {me && !top.some((entry) => entry.userId === userId) && (
                <div className="sticky bottom-[var(--bar-bottom)] border-y-2 border-accent bg-surface">{row(me, myRank)}</div>
            )}
        </div>
    );
};
