import React from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import { dragProps, type SlotHandlers } from '../drag';
import { BENCH_KEEPER_SLOT, BENCH_SLOTS } from '../team';
import type { LineupPlayer } from '../types';
import { Jersey } from './Jersey';

interface BenchProps {
    playerAt: (slot: number) => LineupPlayer | undefined;
    handlers?: SlotHandlers;
}

export const Bench: React.FC<BenchProps> = ({ playerAt, handlers }) => {
    const { t } = useTranslation();
    return (
        <section>
            <SectionTitle>{t('fantasy.bench')}</SectionTitle>
            <ul className="divide-y divide-line border-b border-line">
                {BENCH_SLOTS.map((slot) => {
                    const entry = playerAt(slot);
                    const content = (
                        <>
                            <span className="w-4 text-center font-display text-xl font-bold text-muted">{slot === BENCH_KEEPER_SLOT ? 'G' : slot - BENCH_KEEPER_SLOT}</span>
                            {entry
                                ? <Jersey club={entry.player.club} className="size-9" />
                                : <span className="grid size-9 place-items-center rounded-full border-2 border-dashed border-line text-muted">{handlers && <Plus size={16} aria-hidden="true" />}</span>}
                            <span className="min-w-0 flex-1">
                                {entry ? (
                                    <>
                                        <span className="block truncate font-semibold"><bdi>{entry.player.name}</bdi></span>
                                        <span className="block truncate text-sm text-muted">{t(`fantasy.position.${entry.player.position}`)} · <bdi>{entry.player.club}</bdi></span>
                                    </>
                                ) : <span className="text-muted">{slot === BENCH_KEEPER_SLOT ? t('fantasy.emptySlot', { position: t('fantasy.position.GK') }) : '–'}</span>}
                            </span>
                            {entry?.state === 'in' && <span className="text-sm font-semibold text-accent">{t('fantasy.entered')}</span>}
                        </>
                    );
                    const box = 'flex min-h-15 w-full items-center gap-4 px-4 py-2 text-start';
                    return (
                        <li key={slot}>
                            {handlers ? (
                                <button
                                    type="button"
                                    aria-label={entry ? undefined : `${t('fantasy.bench')} ${slot - BENCH_KEEPER_SLOT || 'G'}`}
                                    aria-pressed={handlers.selected === slot}
                                    onClick={() => handlers.onSelect(slot)}
                                    {...dragProps(slot, entry?.card_id, handlers)}
                                    className={`${box} hover:bg-surface-2 ${handlers.selected === slot || handlers.canDrop(slot) ? 'bg-highlight' : ''}`}
                                >
                                    {content}
                                </button>
                            ) : <div className={box}>{content}</div>}
                        </li>
                    );
                })}
            </ul>
            <p className="px-4 py-3 text-sm text-muted">{t('fantasy.benchHelp')}</p>
        </section>
    );
};
