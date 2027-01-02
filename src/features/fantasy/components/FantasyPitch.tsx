import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, ChevronDown, Plus } from 'lucide-react';
import { PitchField } from '../../../components/ui/PitchField';
import { formatPrice } from '../prices';
import { pitchPlaces } from '../team';
import type { Formation, LineupPlayer, PitchHandlers } from '../types';
import { Jersey } from './Jersey';

interface FantasyPitchProps {
    formation: Formation;
    /** Joueur affiché à chaque place de titulaire. */
    playerAt: (slot: number) => LineupPlayer | undefined;
    captainId: string | null;
    /** Absent : lecture seule. */
    handlers?: PitchHandlers;
    showPoints?: boolean;
    showPrices?: boolean;
    /** Seuls ces joueurs s'ouvrent, avec un repère sur leur maillot. */
    hasOptions?: (playerId: string) => boolean;
    /** Proportions du terrain, quand l'écran lui donne une autre place. */
    className?: string;
}

/** Sans l'initiale ni le prénom, le nom tient sous le maillot. */
const surname = (name: string) => name.replace(/^\S+\s+/, '');

export const FantasyPitch: React.FC<FantasyPitchProps> = ({ formation, playerAt, captainId, handlers, showPoints = false, showPrices = false, hasOptions, className = 'aspect-[3/4] sm:max-xl:aspect-square xl:aspect-[7/9]' }) => {
    const { t } = useTranslation();
    return (
        <PitchField className={className}>
            <ul>
                {pitchPlaces(formation).map(({ slot, position, x, y }) => {
                    const entry = playerAt(slot);
                    const isCaptain = entry !== undefined && entry.player.id === captainId;
                    const opens = handlers && (!hasOptions || (entry !== undefined && hasOptions(entry.player.id)));
                    const content = (
                        <>
                            <span className="relative">
                                {entry
                                    ? <Jersey club={entry.player.club} className={`size-11 sm:size-14 ${entry.state === 'out' ? 'opacity-50' : ''}`} />
                                    : <span className="grid size-11 place-items-center rounded-full border-2 border-dashed border-white bg-black/15 sm:size-14">{handlers && <Plus size={20} aria-hidden="true" />}</span>}
                                {isCaptain && <span className="absolute -end-2 -top-1 grid size-5.5 place-items-center rounded-full bg-[#ffd21f] font-display text-sm font-bold text-[#0a0f14]"><span aria-hidden="true">C</span><span className="sr-only">{t('fantasy.captain')}</span></span>}
                                {entry?.state === 'in' && <span className="absolute -end-2 -top-1 grid size-5.5 place-items-center rounded-full bg-white text-[#0a0f14]"><ArrowLeftRight size={13} aria-hidden="true" /><span className="sr-only">{t('fantasy.entered')}</span></span>}
                                {hasOptions && opens && <span className="absolute -end-2 -top-1 grid size-5.5 place-items-center rounded-full bg-white text-[#0a0f14]"><ChevronDown size={15} aria-hidden="true" /></span>}
                            </span>
                            <span className="max-w-full truncate bg-[#0a0f14]/80 px-1.5 text-xs font-semibold sm:text-sm">
                                <bdi>{entry ? surname(entry.player.name) : t(`fantasy.position.${position}`)}</bdi>
                            </span>
                            {showPrices && entry?.price !== undefined && <span className="bg-[#0a0f14]/80 px-1.5 font-display text-base leading-5 font-bold tabular-nums"><bdi dir="ltr">{formatPrice(entry.price)}</bdi></span>}
                            {showPoints && entry && <span className="font-display text-2xl leading-tight font-extrabold tabular-nums"><bdi dir="ltr">{entry.points ?? 0}</bdi></span>}
                        </>
                    );
                    const box = 'flex w-full flex-col items-center gap-0.5';
                    return (
                        <li key={slot} className="absolute w-[19.4%] -translate-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                            {opens ? (
                                <button
                                    type="button"
                                    aria-label={entry ? `${entry.player.name}, ${t(`fantasy.position.${position}`)}${isCaptain ? `, ${t('fantasy.captain')}` : ''}${hasOptions ? `, ${t('fantasy.seeOptions')}` : ''}` : t(`fantasy.add.${position}`)}
                                    onClick={() => (entry ? handlers.onOpen(entry.player.id) : handlers.onAdd(position))}
                                    className={`${box} py-1 focus-visible:outline-white`}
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
