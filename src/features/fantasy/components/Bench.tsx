import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import type { PlayerPosition } from '../../../types/types';
import { BENCH_KEEPER_SLOT, BENCH_SLOTS } from '../team';
import { formatPrice } from '../prices';
import type { LineupPlayer, PitchHandlers } from '../types';
import { Jersey } from './Jersey';

interface BenchProps {
    playerAt: (slot: number) => LineupPlayer | undefined;
    showPrices?: boolean;
    /** Absent : lecture seule. */
    handlers?: PitchHandlers & {
        /** Poste attendu à une place libre. */
        holeAt: (slot: number) => PlayerPosition | undefined;
        onSwap: (a: string, b: string) => void;
    };
}

const MOVE = 'grid size-11 place-items-center hover:bg-surface-2 disabled:text-muted disabled:opacity-40';

/** Remplaçants dans l'ordre d'entrée, avec des boutons pour changer cet ordre. */
export const Bench: React.FC<BenchProps> = ({ playerAt, showPrices = false, handlers }) => {
    const { t } = useTranslation();
    return (
        <section>
            <SectionTitle>{t('fantasy.bench')}</SectionTitle>
            <p className="border-b border-line px-4 py-2.5 text-sm text-muted">{t('fantasy.benchHelp')}</p>
            <ul className="divide-y divide-line border-b border-line">
                {BENCH_SLOTS.map((slot) => {
                    const entry = playerAt(slot);
                    const hole = handlers?.holeAt(slot);
                    const isKeeper = slot === BENCH_KEEPER_SLOT;
                    const content = entry ? (
                        <>
                            <Jersey club={entry.player.club} className="size-9" />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold"><bdi>{entry.player.name}</bdi></span>
                                <span className="block truncate text-sm text-muted">{t(`fantasy.position.${entry.player.position}`)} · <bdi>{entry.player.club}</bdi></span>
                            </span>
                            {showPrices && entry.price !== undefined && <bdi dir="ltr" className="font-display text-2xl font-extrabold tabular-nums">{formatPrice(entry.price)}</bdi>}
                            {entry.state === 'in' && <span className="text-sm font-semibold text-accent">{t('fantasy.entered')}</span>}
                        </>
                    ) : (
                        <>
                            <span className="grid size-9 place-items-center rounded-full border-2 border-dashed border-muted">{hole && <Plus size={16} aria-hidden="true" />}</span>
                            <span className={hole ? 'font-semibold' : 'text-muted'}>{hole ? t(`fantasy.add.${hole}`) : '–'}</span>
                        </>
                    );
                    const box = 'flex min-h-12 min-w-0 flex-1 items-center gap-3 text-start';
                    const move = (label: 'fantasy.moveUp' | 'fantasy.moveDown', other: LineupPlayer | undefined, Icon: typeof ArrowUp) => entry && handlers && (
                        <button type="button" disabled={!other} onClick={() => other && handlers.onSwap(entry.player.id, other.player.id)} aria-label={t(label, { name: entry.player.name })} className={MOVE}><Icon size={20} aria-hidden="true" /></button>
                    );
                    return (
                        <li key={slot} className={`flex min-h-16 items-center gap-2.5 py-2 ps-4 ${handlers ? 'pe-2' : 'pe-4'}`}>
                            <span className="w-3.5 shrink-0 font-display text-xl font-bold text-muted">{isKeeper ? t('fantasy.keeperMark') : slot - BENCH_KEEPER_SLOT}</span>
                            {handlers && (entry || hole)
                                ? <button type="button" onClick={() => (entry ? handlers.onOpen(entry.player.id) : handlers.onAdd(hole!))} className={`${box} hover:underline`}>{content}</button>
                                : <div className={box}>{content}</div>}
                            {!isKeeper && entry && handlers && (
                                <span className="flex shrink-0">
                                    {move('fantasy.moveUp', slot - 1 > BENCH_KEEPER_SLOT ? playerAt(slot - 1) : undefined, ArrowUp)}
                                    {move('fantasy.moveDown', playerAt(slot + 1), ArrowDown)}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};
