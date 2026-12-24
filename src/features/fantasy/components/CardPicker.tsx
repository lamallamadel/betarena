import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PATHS } from '../../../routes/paths';
import type { Card } from '../../../types/types';
import { fits, freeSlotFor, POSITIONS, STARTERS, type Draft } from '../team';
import { Jersey } from './Jersey';

interface CardPickerProps {
    draft: Draft;
    cards: Map<string, Card>;
    /** Place à remplir ; null : toutes les cartes, chacune vers la première place libre. */
    slot: number | null;
    onPlace: (card: Card, slot: number) => void;
    onCaptain: (cardId: string | null) => void;
    onRemove: (cardId: string) => void;
    onDragStart: (cardId: string) => void;
    onDragEnd: () => void;
}

/** Actions sur le joueur en place, puis cartes qui peuvent aller à cette place. */
export const CardPicker: React.FC<CardPickerProps> = ({ draft, cards, slot, onPlace, onCaptain, onRemove, onDragStart, onDragEnd }) => {
    const { t } = useTranslation();
    const current = slot === null ? undefined : cards.get(draft.slots[slot]);
    const slotByCard = new Map(Object.entries(draft.slots).map(([s, id]) => [id, Number(s)]));
    const alignedPlayers = new Map([...slotByCard.keys()].map((id) => [cards.get(id)?.player.id, id]));

    const choices = [...cards.values()]
        .filter((card) => card !== current && (slot === null || fits(draft.formation, slot, card.player.position)))
        .sort((a, b) => POSITIONS.indexOf(a.player.position) - POSITIONS.indexOf(b.player.position) || a.player.name.localeCompare(b.player.name));

    const action = 'min-h-11 rounded-xs bg-surface-2 px-4 font-semibold hover:bg-line';
    return (
        <>
            {current && slot !== null && (
                <div className="border-b border-line p-4">
                    <div className="flex items-center gap-4">
                        <Jersey club={current.player.club} />
                        <div className="min-w-0">
                            <p className="truncate font-semibold"><bdi>{current.player.name}</bdi></p>
                            <p className="truncate text-sm text-muted">{t(`fantasy.position.${current.player.position}`)} · <bdi>{current.player.club}</bdi></p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-3">
                        {slot <= STARTERS && (
                            <button type="button" onClick={() => onCaptain(draft.captainId === current.id ? null : current.id)} className={action}>
                                {t(draft.captainId === current.id ? 'fantasy.removeCaptain' : 'fantasy.makeCaptain')}
                            </button>
                        )}
                        <button type="button" onClick={() => onRemove(current.id)} className={`${action} text-live`}>{t('fantasy.removePlayer')}</button>
                    </div>
                    {choices.length > 0 && <p className="pt-4 font-semibold">{t('fantasy.replaceBy')}</p>}
                </div>
            )}
            {choices.length === 0 && !current && (
                <div className="px-4 py-6 text-muted">
                    <p>{t(cards.size === 0 ? 'fantasy.noCardsAtAll' : 'fantasy.noCards')}</p>
                    <Link to={PATHS.market} className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">{t('fantasy.getCards')}</Link>
                </div>
            )}
            <ul className="divide-y divide-line border-b border-line">
                {choices.map((card) => {
                    const from = slotByCard.get(card.id);
                    const twin = alignedPlayers.get(card.player.id);
                    // Une autre carte du même joueur est alignée, ailleurs qu'à la place à remplacer
                    const isTwin = twin !== undefined && twin !== card.id && twin !== current?.id;
                    const target = slot ?? (from === undefined ? freeSlotFor(draft, card.player.position) : null);
                    const isAvailable = !card.is_locked && !isTwin;
                    const note = card.is_locked ? t('fantasy.forSale') : isTwin ? t('fantasy.sameAligned')
                        : from === undefined ? null : t(from <= STARTERS ? 'fantasy.isStarter' : 'fantasy.isOnBench');
                    return (
                        <li
                            key={card.id}
                            draggable={isAvailable}
                            onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', card.id); onDragStart(card.id); }}
                            onDragEnd={onDragEnd}
                            className={`flex min-h-18 items-center gap-4 px-4 py-2 ${isAvailable ? 'lg:cursor-grab' : ''}`}
                        >
                            <Jersey club={card.player.club} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold"><bdi>{card.player.name}</bdi></span>
                                <span className="block truncate text-sm text-muted">{slot === null && `${t(`fantasy.position.${card.player.position}`)} · `}<bdi>{card.player.club}</bdi></span>
                                {note && <span className="block text-sm font-semibold text-muted">{note}</span>}
                            </span>
                            <button
                                type="button"
                                disabled={!isAvailable || target === null}
                                onClick={() => target !== null && onPlace(card, target)}
                                aria-label={t('fantasy.alignPlayer', { name: card.player.name })}
                                className="min-h-11 shrink-0 rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
                            >
                                {t('fantasy.align')}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </>
    );
};
