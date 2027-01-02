import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { MAIN_COMPETITION } from '../../../features/competition/competitions';
import { Jersey } from '../../../features/fantasy/components/Jersey';
import { savePrices, setRetired, suggestMissingPrices } from '../../../features/fantasy/fantasyAdmin';
import { formatPrice, MAX_PRICE, MIN_PRICE, PRICE_STEP } from '../../../features/fantasy/prices';
import { POSITIONS } from '../../../features/fantasy/team';
import type { PlayerReference } from '../../../types/types';
import type { Admin } from '../../../utils/adminLog';
import { POSITION_LABELS } from './labels';
import { Field, INPUT, PRIMARY, SECONDARY } from './ui';
import { useAdminAction } from './useAdminAction';

interface PricesPanelProps {
    admin: Admin;
    players: PlayerReference[];
    onDirtyChange: (dirty: boolean) => void;
}

const STEP_BUTTON = 'grid size-11 place-items-center rounded-xs bg-surface-2 hover:bg-line disabled:text-muted disabled:opacity-60';

/** Prix des joueurs, club par club. Les corrections restent en attente jusqu'à l'enregistrement, même en changeant de club. */
export const PricesPanel: React.FC<PricesPanelProps> = ({ admin, players, onDirtyChange }) => {
    const [edits, setEdits] = useState<ReadonlyMap<string, number>>(new Map());
    const clubs = [...new Set(players.map((p) => p.club))].sort((a, b) => a.localeCompare(b));
    const [chosen, setChosen] = useState('');
    const club = clubs.includes(chosen) ? chosen : clubs[0];
    const { busy, run, feedback } = useAdminAction();
    const missing = players.filter((p) => p.price === undefined).length;
    const count = edits.size;
    const isDirty = count > 0;

    useEffect(() => {
        onDirtyChange(isDirty);
        if (!isDirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => {
            window.removeEventListener('beforeunload', warn);
            onDirtyChange(false);
        };
    }, [isDirty, onDirtyChange]);

    const savedPrice = (p: PlayerReference) => p.next_price ?? p.price;
    const change = (player: PlayerReference, price: number) => {
        const next = new Map(edits);
        if (price === savedPrice(player)) next.delete(player.id);
        else next.set(player.id, price);
        setEdits(next);
    };
    const save = () => run(async () => {
        const delayed = await savePrices(admin, players, edits);
        setEdits(new Map());
        return `${count} prix ${count > 1 ? 'enregistrés' : 'enregistré'}${delayed ? '. Une journée est ouverte : les nouveaux prix compteront après son verrouillage' : ''}.`;
    });
    const suggest = () => run(async () => `${await suggestMissingPrices(admin, players, MAIN_COMPETITION.id)} prix proposés. Relis-les club par club.`);

    if (!club) return null;
    const list = players.filter((p) => p.club === club)
        .sort((a, b) => POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position) || (savedPrice(b) ?? 0) - (savedPrice(a) ?? 0) || a.name.localeCompare(b.name));
    return (
        <>
            {feedback}
            {missing > 0 && (
                <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
                    <p className="min-w-60 flex-1"><strong>{missing} joueurs sans prix.</strong> <span className="text-muted">Proposition selon le poste, le club, les buts de 2024-2025 et les titularisations récentes.</span></p>
                    <button type="button" disabled={busy} onClick={suggest} className={isDirty ? SECONDARY : PRIMARY}>Proposer {missing} prix</button>
                </div>
            )}
            <div className="flex flex-wrap items-end gap-4 border-b border-line p-4">
                <Field label="Club" className="w-full sm:w-70">
                    {(id) => <select id={id} value={club} onChange={(e) => setChosen(e.target.value)} className={INPUT}>{clubs.map((c) => <option key={c}>{c}</option>)}</select>}
                </Field>
                <p className="min-w-60 flex-1 text-muted">Prix de {MIN_PRICE} à {MAX_PRICE}, par pas de 0,5. Pendant une journée ouverte, un nouveau prix compte à partir de la suivante.</p>
                <button type="button" disabled={busy || !isDirty} onClick={save} className={PRIMARY}>{isDirty ? `Enregistrer ${count} prix` : 'Enregistré'}</button>
            </div>
            <ul className="divide-y divide-line border-b border-line">
                {list.map((player) => {
                    const saved = savedPrice(player);
                    const price = edits.get(player.id) ?? saved;
                    const note = edits.has(player.id) ? `Modifié${saved === undefined ? '' : `, était ${formatPrice(saved)}`}`
                        : player.next_price !== undefined && player.price !== undefined ? `${formatPrice(player.price)} jusqu’au verrouillage` : '';
                    return (
                        <li key={player.id} className="flex min-h-15 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5">
                            <Jersey club={player.club} className="size-9" />
                            <span className="min-w-0 flex-1">
                                <bdi className={`block truncate font-semibold ${player.retired ? 'text-muted line-through' : ''}`}>{player.name}</bdi>
                                <span className="block text-sm text-muted">{POSITION_LABELS[player.position]}</span>
                            </span>
                            {note && <span className="text-sm font-semibold">{note}</span>}
                            <div className="flex items-center">
                                <button type="button" disabled={busy || (price !== undefined && price <= MIN_PRICE)} onClick={() => change(player, price === undefined ? MIN_PRICE : price - PRICE_STEP)} aria-label={`Baisser le prix de ${player.name}`} className={STEP_BUTTON}><Minus size={18} aria-hidden="true" /></button>
                                <output className="w-14 text-center font-display text-2xl font-extrabold tabular-nums">{price === undefined ? '–' : formatPrice(price)}</output>
                                <button type="button" disabled={busy || (price !== undefined && price >= MAX_PRICE)} onClick={() => change(player, price === undefined ? MIN_PRICE : price + PRICE_STEP)} aria-label={`Augmenter le prix de ${player.name}`} className={STEP_BUTTON}><Plus size={18} aria-hidden="true" /></button>
                            </div>
                            <button type="button" disabled={busy} onClick={() => run(() => setRetired(admin, player, !player.retired))} aria-label={`${player.retired ? 'Remettre' : 'Retirer'} ${player.name}`} className={`${SECONDARY} w-28`}>{player.retired ? 'Remettre' : 'Retirer'}</button>
                        </li>
                    );
                })}
            </ul>
        </>
    );
};
