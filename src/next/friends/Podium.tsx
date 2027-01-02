import React from 'react';
import { useTranslation } from 'react-i18next';
import { Crown } from 'lucide-react';
import type { RankedMember } from '../../features/leagues/types';

const STEP: Record<number, string> = { 1: 'h-20', 2: 'h-16', 3: 'h-14' };

/** Les trois premiers, le meneur au centre et couronné. */
export const Podium: React.FC<{ members: RankedMember[]; userId: string }> = ({ members, userId }) => {
    const { t } = useTranslation();
    return (
        <ol aria-label={t('league.podium')} className="flex items-end justify-center gap-2 px-3 pt-4">
            {members.slice(0, 3).map((member, index) => {
                const isFirst = member.rank === 1;
                const isMe = member.uid === userId;
                return (
                    <li key={member.uid} className={`flex min-w-0 max-w-36 flex-1 flex-col items-center ${index === 1 ? 'order-first' : ''}`}>
                        {isFirst && <Crown size={24} aria-hidden="true" className="fill-action text-action" />}
                        <span aria-hidden="true" className={`grid place-items-center rounded-full border-3 bg-surface-2 font-display font-extrabold ${isFirst ? 'size-16 border-action text-2xl' : 'size-12 border-ink text-lg'}`}>
                            {member.avatar || [...member.pseudo.trim()][0]?.toUpperCase()}
                        </span>
                        <bdi className="mt-1 block w-full truncate text-center font-semibold">{isMe ? t('ranking.you') : member.pseudo}</bdi>
                        <span className={`mt-1.5 flex w-full flex-col items-center justify-center rounded-t-lg leading-tight ${STEP[member.rank] ?? STEP[3]} ${isFirst ? 'bg-action text-on-action' : isMe ? 'bg-highlight' : 'bg-surface-2'}`}>
                            <strong className="font-display text-2xl font-extrabold tabular-nums">{member.rank}</strong>
                            <span className="text-sm font-semibold tabular-nums">{t('league.pts', { value: member.points })}</span>
                        </span>
                    </li>
                );
            })}
        </ol>
    );
};
