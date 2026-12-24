import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, Plus } from 'lucide-react';
import { PitchField } from '../../../components/ui/PitchField';
import { dragProps, type SlotHandlers } from '../drag';
import { pitchPlaces } from '../team';
import type { Formation, LineupPlayer } from '../types';
import { Jersey } from './Jersey';

interface FantasyPitchProps {
    formation: Formation;
    /** Joueur affiché à chaque place de titulaire. */
    playerAt: (slot: number) => LineupPlayer | undefined;
    captainId: string | null;
    /** Absent : lecture seule. */
    handlers?: SlotHandlers;
    showPoints?: boolean;
}

export const FantasyPitch: React.FC<FantasyPitchProps> = ({ formation, playerAt, captainId, handlers, showPoints = false }) => {
    const { t } = useTranslation();
    return (
        <PitchField className="aspect-[3/4] sm:aspect-square">
            <ul>
                {pitchPlaces(formation).map(({ slot, position, x, y }) => {
                    const entry = playerAt(slot);
                    const isCaptain = entry !== undefined && entry.card_id === captainId;
                    const isSelected = handlers?.selected === slot;
                    const content = (
                        <>
                            <span className="relative">
                                {entry
                                    ? <Jersey club={entry.player.club} className={`size-11 sm:size-14 ${entry.state === 'out' ? 'opacity-50' : ''}`} />
                                    : <span className={`grid size-11 place-items-center rounded-full border-2 border-dashed border-white sm:size-14 ${isSelected ? 'bg-white/25' : 'bg-black/15'}`}>{handlers && <Plus size={20} aria-hidden="true" />}</span>}
                                {isCaptain && <span className="absolute -end-2 -top-1 grid size-5.5 place-items-center rounded-full bg-[#ffd21f] font-display text-sm font-bold text-[#0a0f14]"><span aria-hidden="true">C</span><span className="sr-only">{t('fantasy.captain')}</span></span>}
                                {entry?.state === 'in' && <span className="absolute -end-2 -top-1 grid size-5.5 place-items-center rounded-full bg-white text-[#0a0f14]"><ArrowLeftRight size={13} aria-hidden="true" /><span className="sr-only">{t('fantasy.entered')}</span></span>}
                            </span>
                            <span className={`max-w-full truncate px-1.5 text-xs font-semibold sm:text-sm ${isSelected ? 'bg-white text-[#0a0f14]' : 'bg-[#0a0f14]/80'}`}>
                                <bdi>{entry ? entry.player.name : t(`fantasy.position.${position}`)}</bdi>
                            </span>
                            {showPoints && entry && <span className="font-display text-2xl leading-tight font-extrabold tabular-nums"><bdi dir="ltr">{entry.points ?? 0}</bdi></span>}
                        </>
                    );
                    const box = 'flex w-full flex-col items-center gap-0.5';
                    return (
                        <li key={slot} className="absolute w-[19%] -translate-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                            {handlers ? (
                                <button
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => handlers.onSelect(slot)}
                                    {...dragProps(slot, entry?.card_id, handlers)}
                                    className={`${box} py-1 focus-visible:outline-white ${handlers.canDrop(slot) ? 'outline-2 outline-white' : ''}`}
                                >
                                    {content}
                                </button>
                            ) : <div className={box}>{content}</div>}
                        </li>
                    );
                })}
            </ul>
        </PitchField>
    );
};
