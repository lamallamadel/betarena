import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../components/ui/Dialog';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import type { Card } from '../../../types/types';
import type { SlotHandlers } from '../drag';
import { lineupErrorKey, saveLineup } from '../fantasyActions';
import {
    changeFormation, draftFromLineup, EMPTY_DRAFT, fits, FORMATIONS, isSameDraft, keepAvailable, missingPositions,
    placeCard, positionOf, removeCard, STARTERS, starterCount, type Draft,
} from '../team';
import type { Formation, Gameweek, Lineup } from '../types';
import { Bench } from './Bench';
import { CardPicker } from './CardPicker';
import { FantasyPitch } from './FantasyPitch';
import { TeamLayout } from './TeamLayout';

interface TeamEditorProps {
    gameweek: Gameweek;
    /** Équipe enregistrée pour cette journée. */
    saved: Lineup | undefined;
    /** Équipe de la journée d'avant, proposée comme point de départ. */
    previous: Lineup | undefined;
    cards: Card[];
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Composition de l'équipe. À monter avec key={gameweek.id}. */
export const TeamEditor: React.FC<TeamEditorProps> = ({ gameweek, saved, previous, cards, showToast }) => {
    const { t } = useTranslation();
    const isWide = useMediaQuery('(width >= 80rem)');
    const byId = useMemo(() => new Map(cards.map((card) => [card.id, card])), [cards]);
    const [edited, setEdited] = useState<Draft>(() => {
        const start = saved ?? previous;
        return start ? draftFromLineup(start) : EMPTY_DRAFT;
    });
    const [selected, setSelected] = useState<number | null>(null);
    const [dragged, setDragged] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    // Une carte vendue entre-temps sort de l'équipe (RG-M04)
    const draft = useMemo(() => keepAvailable(edited, byId), [edited, byId]);
    const starters = starterCount(draft);
    const isSaved = saved !== undefined && isSameDraft(draft, draftFromLineup(saved));

    const playerAt = (slot: number) => {
        const card = byId.get(draft.slots[slot]);
        return card && { card_id: card.id, slot, player: card.player };
    };
    const place = (card: Card, slot: number) => { setEdited(placeCard(draft, card, slot, byId)); setSelected(null); };
    const canDrop = (slot: number) => {
        const card = dragged === null ? undefined : byId.get(dragged);
        return card !== undefined && draft.slots[slot] !== card.id && fits(draft.formation, slot, card.player.position);
    };
    const handlers: SlotHandlers = {
        selected,
        onSelect: (slot) => setSelected(slot === selected ? null : slot),
        canDrop,
        onDragStart: setDragged,
        onDragEnd: () => setDragged(null),
        onDrop: (slot) => {
            const card = dragged === null ? undefined : byId.get(dragged);
            if (card && canDrop(slot)) place(card, slot);
            setDragged(null);
        },
    };

    const save = async () => {
        setSaving(true);
        try {
            await saveLineup(gameweek.id, draft);
            showToast(t('fantasy.saved'));
        } catch (error) {
            console.error('Save lineup error:', error);
            showToast(t(lineupErrorKey(error)), 'error');
        } finally {
            setSaving(false);
        }
    };

    const picker = (
        <CardPicker
            draft={draft} cards={byId} slot={selected} onPlace={place}
            onCaptain={(captainId) => { setEdited({ ...draft, captainId }); setSelected(null); }}
            onRemove={(cardId) => { setEdited(removeCard(draft, cardId)); if (!isWide) setSelected(null); }}
            onDragStart={setDragged} onDragEnd={() => setDragged(null)}
        />
    );
    const position = selected === null ? null : positionOf(draft.formation, selected);
    const pickerTitle = selected === null ? t('fantasy.yourCards') : position ? t(`picker.${position}`) : `${t('fantasy.bench')} ${selected - STARTERS - 1}`;
    const missing = missingPositions(draft).map(({ position: p, count }) => `${t(`fantasy.position.${p}`).toLowerCase()}${count > 1 ? ` × ${count}` : ''}`);

    return (
        <>
            <TeamLayout
                top={
                    <label className="flex min-h-18 items-center justify-between gap-4 border-b border-line px-4 font-semibold">
                        {t('fantasy.formation')}
                        <select
                            dir="ltr" value={draft.formation}
                            onChange={(e) => { setEdited(changeFormation(draft, e.target.value as Formation, byId)); setSelected(null); }}
                            className="min-h-11 bg-surface-2 px-3 font-display text-xl font-bold"
                        >
                            {(Object.keys(FORMATIONS) as Formation[]).map((f) => <option key={f}>{f}</option>)}
                        </select>
                    </label>
                }
                pitch={<FantasyPitch formation={draft.formation} playerAt={playerAt} captainId={draft.captainId} handlers={handlers} />}
                side={
                    <>
                        <div className="border-b border-line p-4">
                            <button
                                type="button" onClick={save} disabled={saving || starters < STARTERS || isSaved}
                                className="min-h-12 w-full rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
                            >
                                {t(saving ? 'fantasy.saving' : 'fantasy.save')}
                            </button>
                            <p role="status" className={`pt-3 font-semibold ${isSaved ? 'text-accent' : 'text-gold'}`}>
                                {starters < STARTERS ? t('fantasy.missing', { value: starters, list: missing.join(', ') }) : t(isSaved ? 'fantasy.saved' : 'fantasy.unsaved')}
                            </p>
                            <p className="pt-2 text-sm text-muted">{t('fantasy.legend')}</p>
                        </div>
                        <Bench playerAt={playerAt} handlers={handlers} />
                    </>
                }
                panel={isWide && (
                    <>
                        <SectionTitle>{pickerTitle}</SectionTitle>
                        {selected === null
                            ? cards.length > 0 && <p className="border-b border-line px-4 py-3 text-sm text-muted">{t('fantasy.dragHelp')}</p>
                            : <button type="button" onClick={() => setSelected(null)} className="min-h-11 w-full border-b border-line px-4 text-start font-semibold text-accent hover:bg-surface-2">{t('fantasy.allCards')}</button>}
                        {picker}
                    </>
                )}
            />
            {!isWide && selected !== null && <Dialog title={pickerTitle} onClose={() => setSelected(null)}>{picker}</Dialog>}
        </>
    );
};
