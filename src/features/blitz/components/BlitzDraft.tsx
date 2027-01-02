import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import type { BlitzEntry, DraftCard, DraftCardTier } from '../../../types/types';
import { Jersey } from '../../fantasy/components/Jersey';
import { POSITIONS } from '../../fantasy/team';
import { BLITZ_PLACES, blitzErrorKey, placesFor, submitBlitzLineup } from '../blitz';
import { BlitzPitch } from './BlitzPitch';

const TIER_COLORS: Record<DraftCardTier, string> = { GOLD: 'text-gold', SILVER: 'text-ink', BRONZE: 'text-muted' };

interface BlitzDraftProps {
    entry: BlitzEntry;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Choix de cinq joueurs parmi les quinze tirés au sort. À monter avec key={entry.id}. */
export const BlitzDraft: React.FC<BlitzDraftProps> = ({ entry, showToast }) => {
    const { t } = useTranslation();
    const [picked, setPicked] = useState(() => entry.selected_lineup.map((card) => card.player_reference_id));
    const [saving, setSaving] = useState(false);

    const lineup = entry.draft_pool.filter((card) => picked.includes(card.player_reference_id));
    const saved = entry.selected_lineup.map((card) => card.player_reference_id);
    const isSaved = saved.length > 0 && saved.length === picked.length && saved.every((id) => picked.includes(id));
    const missing = BLITZ_PLACES.length - picked.length;

    const remove = (card: DraftCard) => setPicked(picked.filter((id) => id !== card.player_reference_id));
    const toggle = (card: DraftCard) => {
        if (picked.includes(card.player_reference_id)) return remove(card);
        // Poste complet : le nouveau joueur prend la place du plus ancien choisi
        const samePosition = picked.filter((id) => lineup.some((c) => c.player_reference_id === id && c.player.position === card.player.position));
        const replaced = samePosition.length >= placesFor(card.player.position) ? samePosition[0] : null;
        setPicked([...picked.filter((id) => id !== replaced), card.player_reference_id]);
    };

    const save = async () => {
        setSaving(true);
        try {
            await submitBlitzLineup(entry.tournament_id, picked);
            showToast(t('fantasy.saved'));
        } catch (error) {
            console.error('Blitz lineup error:', error);
            showToast(t(blitzErrorKey(error)), 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="flex-1 md:grid md:grid-cols-2 xl:grid-cols-[3fr_2fr]">
            <div className="md:sticky md:top-[var(--bar-top)] md:self-start md:border-e md:border-line">
                <BlitzPitch lineup={lineup} onRemove={remove} />
            </div>
            <div>
                <div className="border-b border-line p-4">
                    <button
                        type="button" onClick={save} disabled={saving || missing > 0 || isSaved}
                        className="min-h-12 w-full rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100"
                    >
                        {t(saving ? 'fantasy.saving' : 'fantasy.save')}
                    </button>
                    <p role="status" className={`pt-3 font-semibold ${isSaved ? 'text-accent' : 'text-gold'}`}>
                        {missing > 0 ? t('blitz.missing', { value: missing }) : t(isSaved ? 'fantasy.saved' : 'fantasy.unsaved')}
                    </p>
                    <p className="pt-2 text-sm text-muted">{t('blitz.draftHelp')}</p>
                </div>
                {POSITIONS.map((position) => (
                    <section key={position}>
                        <SectionTitle>{t(`picker.${position}`)}</SectionTitle>
                        <ul className="divide-y divide-line border-b border-line">
                            {entry.draft_pool.filter((card) => card.player.position === position).map((card) => {
                                const isPicked = picked.includes(card.player_reference_id);
                                return (
                                    <li key={card.player_reference_id}>
                                        <button type="button" aria-pressed={isPicked} onClick={() => toggle(card)} className={`flex min-h-15 w-full items-center gap-4 px-4 py-2 text-start hover:bg-surface-2 ${isPicked ? 'bg-highlight' : ''}`}>
                                            <Jersey club={card.player.club} />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-semibold"><bdi>{card.player.name}</bdi></span>
                                                <span className="block truncate text-sm text-muted"><bdi>{card.player.club}</bdi></span>
                                            </span>
                                            <span className={`text-sm font-semibold ${TIER_COLORS[card.tier]}`}>{t(`blitz.tier.${card.tier}`)}</span>
                                            <Check size={20} aria-hidden="true" className={isPicked ? 'text-accent' : 'invisible'} />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))}
            </div>
        </div>
    );
};
