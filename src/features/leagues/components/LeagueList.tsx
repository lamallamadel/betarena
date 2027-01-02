import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PATHS } from '../../../routes/paths';
import { rankMembers } from '../ranking';
import type { League } from '../types';

/** Ligues du joueur avec sa place dans chacune. */
export const LeagueList: React.FC<{ leagues: League[]; userId: string; currentId?: string; detailed?: boolean }> = ({ leagues, userId, currentId, detailed = false }) => {
    const { t } = useTranslation();
    return (
        <ul className="divide-y divide-line border-b border-line">
            {leagues.map((league) => {
                const me = rankMembers(league).find((m) => m.uid === userId);
                return (
                    <li key={league.id}>
                        <Link
                            to={PATHS.league(league.id)}
                            aria-current={league.id === currentId ? 'page' : undefined}
                            className={`flex items-center justify-between gap-3 px-4 hover:bg-surface-2 ${detailed ? 'min-h-18 py-3' : 'min-h-12'} ${league.id === currentId ? 'bg-surface-2 font-bold' : ''}`}
                        >
                            <span className="min-w-0">
                                <bdi className={`block truncate ${detailed ? 'text-lg font-semibold' : ''}`}>{league.name}</bdi>
                                {detailed && <span className="text-sm text-muted">{t('league.players', { value: league.memberIds.length })} · {t('league.points', { value: me?.points ?? 0 })}</span>}
                            </span>
                            {me && (
                                <span className={`font-display font-extrabold tabular-nums ${detailed ? 'text-3xl' : 'text-lg'} ${me.rank === 1 ? 'text-gold' : 'text-muted'}`}>
                                    <span className="sr-only">{t('league.rankLabel')} </span>{me.rank}
                                </span>
                            )}
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
};
