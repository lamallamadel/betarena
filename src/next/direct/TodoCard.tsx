import React, { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Check, ChevronRight } from 'lucide-react';
import { countdown } from '../../features/fantasy/countdown';
import { claimDailyBonus } from '../../features/shop/shop';
import { useCoins } from '../../hooks/useCoins';
import { PATHS } from '../../routes/paths';
import { closedErrorKey } from '../../utils/closedError';
import { Card } from '../ui/Card';
import type { TodoItem } from './todo';
import { useTodo } from './useTodo';

interface TodoCardProps {
    userId: string;
    lastBonusAt: number;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** « À faire aujourd'hui » : le bonus, l'équipe de la journée, le Blitz ouvert. Ce qui est fait reste affiché, coché. */
export const TodoCard: React.FC<TodoCardProps> = ({ userId, lastBonusAt, showToast }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const items = useTodo(userId, lastBonusAt);
    const [pending, setPending] = useState(false);

    const claim = async () => {
        setPending(true);
        try {
            showToast(t('shop.bonusDone', { amount: coins(await claimDailyBonus()) }));
        } catch (error) {
            console.error('Daily bonus error:', error);
            showToast(t(closedErrorKey(error) ?? 'shop.bonusFailed'), 'error');
        } finally {
            setPending(false);
        }
    };

    const text = (item: TodoItem): { label: string; hint: string } => {
        switch (item.id) {
            case 'bonus': return item.done
                ? { label: t('direct.todoBonusDone'), hint: t('shop.bonusWait', { delay: countdown(t, item.waitMs) }) }
                : { label: t('direct.todoBonus'), hint: t('direct.todoBonusHint') };
            case 'team': return {
                label: t(item.done ? 'direct.todoTeamDone' : 'direct.todoTeam', { number: item.number }),
                hint: t('fantasy.lockIn', { delay: countdown(t, item.leftMs) }),
            };
            case 'blitz': return {
                // Isolat Unicode : un nom latin garde sa place dans une phrase arabe
                label: t(item.done ? 'direct.todoBlitzDone' : 'direct.todoBlitz', { name: `\u2068${item.name}\u2069` }),
                hint: t('direct.blitzHint', { start: t('blitz.startsIn', { delay: countdown(t, item.leftMs) }), fee: coins(item.fee) }),
            };
        }
    };

    const done = items.filter((item) => item.done).length;
    return (
        <Card title={t('direct.todo')} aside={t('direct.todoCount', { done, total: items.length })}>
            <ul className="divide-y divide-line">
                {items.map((item) => {
                    const { label, hint } = text(item);
                    const body = (
                        <>
                            <span
                                aria-hidden="true"
                                className={`grid size-7 shrink-0 place-items-center rounded-full border-2 ${item.done ? 'border-transparent bg-accent text-on-accent' : 'border-line'}`}
                            >
                                {item.done && <Check size={16} strokeWidth={3} />}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className={`block leading-tight font-semibold ${item.done ? 'text-muted' : ''}`}>
                                    {item.done && <span className="sr-only">{t('direct.done')} : </span>}{label}
                                </span>
                                <span className="block text-sm leading-snug text-muted">{hint}</span>
                            </span>
                        </>
                    );
                    const row = 'flex min-h-14 items-center gap-3 px-4 py-2';
                    return (
                        <li key={item.id} data-done={item.done}>
                            {item.id === 'bonus' ? (
                                <div className={row}>
                                    {body}
                                    {!item.done && (
                                        <button
                                            type="button" onClick={claim} disabled={pending}
                                            className="min-h-11 shrink-0 rounded-xs bg-button px-4 font-display font-bold text-on-button hover:brightness-110 disabled:opacity-60"
                                        >
                                            {t('shop.bonusClaim')}
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <Link to={item.id === 'team' ? PATHS.fantasyEdit : PATHS.blitzTournament(item.tournamentId)} className={`${row} hover:bg-surface-2`}>
                                    {body}
                                    <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ul>
        </Card>
    );
};
