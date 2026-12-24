import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, X } from 'lucide-react';
import { formatPrice } from '../prices';
import type { Transfer } from '../transfers';
import { Jersey } from './Jersey';

/** Le joueur qui sort, celui qui entre, et ce que ça change. */
export const TransferPair: React.FC<{ number: number; transfer: Transfer; onUndo: () => void }> = ({ number, transfer, onUndo }) => {
    const { t } = useTranslation();
    const change = transfer.out.price - transfer.in.price;
    const title = t('fantasy.transferNumber', { number });
    return (
        <section className="border-b border-line xl:odd:border-e">
            <div className="flex min-h-12 items-center gap-2 border-b border-line ps-4 pe-1.5">
                <h2 className="flex-1 text-xl font-extrabold">{title}</h2>
                <span className="font-semibold">{transfer.cost > 0 ? t('fantasy.pointsOff', { value: transfer.cost }) : t(transfer.isGone ? 'fantasy.freeGone' : 'fantasy.free')}</span>
                <button type="button" onClick={onUndo} aria-label={t('fantasy.undoTransfer', { number })} className="grid size-11 place-items-center text-muted hover:text-ink"><X size={20} /></button>
            </div>
            {([['out', transfer.out], ['in', transfer.in]] as const).map(([side, player]) => (
                <div key={side} className="flex min-h-15 items-center gap-3 px-4 py-1.5">
                    <span className="w-12 shrink-0 text-sm font-semibold text-muted">{t(`fantasy.transferSide.${side}`)}</span>
                    <Jersey club={player.club} className="size-9" />
                    <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold"><bdi>{player.name}</bdi></span>
                        <span className="block truncate text-sm text-muted">{t(`fantasy.position.${player.position}`)} · <bdi>{player.club}</bdi></span>
                    </span>
                    <bdi dir="ltr" className="font-display text-2xl font-extrabold tabular-nums">{formatPrice(player.price)}</bdi>
                </div>
            ))}
            <p className="flex items-center gap-2 px-4 pb-2.5 text-sm text-muted">
                <ArrowLeftRight size={16} aria-hidden="true" />
                {change === 0 ? t('fantasy.budgetSame') : <span>{t('fantasy.budget')} <bdi dir="ltr">{change > 0 ? '+' : '−'}{formatPrice(Math.abs(change))}</bdi></span>}
            </p>
        </section>
    );
};
