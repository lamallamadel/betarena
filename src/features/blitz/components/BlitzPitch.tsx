import React from 'react';
import { useTranslation } from 'react-i18next';
import { PitchField } from '../../../components/ui/PitchField';
import type { DraftCard } from '../../../types/types';
import { Jersey } from '../../fantasy/components/Jersey';
import { arrange, BLITZ_PLACES } from '../blitz';

/** Équipe de cinq sur le terrain. `onRemove` absent : lecture seule. */
export const BlitzPitch: React.FC<{ lineup: DraftCard[]; onRemove?: (card: DraftCard) => void }> = ({ lineup, onRemove }) => {
    const { t } = useTranslation();
    const cards = arrange(lineup);
    return (
        <PitchField className="aspect-square">
            <ul>
                {BLITZ_PLACES.map(({ position, x, y }, index) => {
                    const card = cards[index];
                    const content = (
                        <>
                            {card
                                ? <Jersey club={card.player.club} className="size-14 sm:size-18" />
                                : <span className="size-14 rounded-full border-2 border-dashed border-white bg-black/15 sm:size-18" />}
                            <span className="max-w-full truncate bg-[#0a0f14]/80 px-2 font-semibold"><bdi>{card?.player.name ?? t(`fantasy.position.${position}`)}</bdi></span>
                        </>
                    );
                    const box = 'flex w-full flex-col items-center gap-1';
                    return (
                        <li key={index} className="absolute w-[30%] -translate-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                            {card && onRemove
                                ? <button type="button" onClick={() => onRemove(card)} aria-label={t('blitz.remove', { name: card.player.name })} className={`${box} focus-visible:outline-white`}>{content}</button>
                                : <div className={box}>{content}</div>}
                        </li>
                    );
                })}
            </ul>
        </PitchField>
    );
};
