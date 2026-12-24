import React, { useState } from 'react';
import { checkPack, lineCost, optionsOf, packCost } from '../../../features/fantasy/packs';
import { formatPrice } from '../../../features/fantasy/prices';
import { BUDGET, FORMATIONS, POSITIONS, refusalOf, SQUAD, type Players } from '../../../features/fantasy/team';
import type { FantasyPlayer, Formation, StarterPack } from '../../../features/fantasy/types';
import { POSITION_LABELS } from './labels';
import { Field, INPUT, PRIMARY, SECONDARY } from './ui';

const LINES = { GK: 'Gardiens', DEF: 'Défenseurs', MID: 'Milieux', FWD: 'Attaquants' } as const;
const MAX_OPTIONS = 2;
const TEXTS = [['name', 'Nom affiché', 40], ['style', 'Style, en une phrase', 80], ['name_ar', 'Nom en arabe, facultatif', 40], ['style_ar', 'Style en arabe, facultatif', 80]] as const;

interface StarterPackEditorProps {
    pack: StarterPack;
    players: Players;
    busy: boolean;
    onChange: (pack: StarterPack) => void;
    onSuggest: () => void;
    onSave: (published: boolean) => void;
    onClose: () => void;
}

/** Composition d'un pack : 15 joueurs, quelques options, et le contrôle des règles en direct. */
export const StarterPackEditor: React.FC<StarterPackEditorProps> = ({ pack, players, busy, onChange, onSuggest, onSave, onClose }) => {
    const [openIndex, setOpenIndex] = useState<number | null>(null);
    const { ids, options } = pack;
    const lists = Object.fromEntries(POSITIONS.map((position) => [position, [...players.values()].filter((p) => p.position === position)
        .sort((a, b) => b.price - a.price || a.name.localeCompare(b.name))])) as Record<(typeof POSITIONS)[number], FantasyPlayer[]>;
    const label = (p: FantasyPlayer) => `${formatPrice(p.price)} · ${p.name}, ${p.club}`;
    const nameOf = (id: string) => players.get(id)?.name ?? 'joueur retiré';

    /** Le poste vient de la place dans la liste : un joueur retiré du marché n'en a plus. */
    const positions = (() => {
        const free = Object.fromEntries(POSITIONS.map((p) => [p, SQUAD[p] - ids.filter((id) => players.get(id)?.position === p).length]));
        return ids.map((id) => players.get(id)?.position ?? POSITIONS.find((p) => free[p]-- > 0) ?? 'DEF');
    })();

    const replace = (index: number, id: string) => onChange({
        ...pack,
        ids: ids.map((other, i) => (i === index ? id : other)),
        options: options.map((o) => ({ id: o.id === ids[index] ? id : o.id, alternatives: o.alternatives.filter((a) => a !== id) })).filter((o) => o.alternatives.length > 0),
    });
    const setOption = (id: string, index: number, choice: string) => {
        const current = optionsOf(pack, id);
        const alternatives = (choice ? [...current.slice(0, index), choice, ...current.slice(index + 1)] : current.filter((_, i) => i !== index));
        onChange({ ...pack, options: [...options.filter((o) => o.id !== id), ...(alternatives.length ? [{ id, alternatives }] : [])] });
    };

    const check = checkPack(ids, players);
    // Tant que le pack lui-même est à corriger, ses options ne peuvent pas être jugées
    const blocked = !check.isValid ? [] : options.flatMap((o) => o.alternatives.filter((a) => {
        const player = players.get(a);
        return !player || refusalOf({ formation: pack.formation, captainId: null, ids: ids.filter((id) => id !== o.id) }, player, players) !== null;
    }));
    const total = packCost(ids, players);
    const checks = [
        { text: '15 joueurs, 2-5-5-3 par poste', ok: check.isComplete },
        { text: 'Budget de 100 au plus', ok: check.isInBudget },
        { text: check.crowded ? `3 par club : ${check.crowded.count} du ${check.crowded.club}` : '3 joueurs par club au plus', ok: !check.crowded },
        { text: 'Aucun joueur en double', ok: check.isUnique },
        { text: blocked.length ? `Options impossibles : ${blocked.map(nameOf).join(', ')}` : 'Options possibles', ok: blocked.length === 0 },
        { text: 'Nom et style remplis', ok: Boolean(pack.name.trim() && pack.style.trim()) },
    ];
    const isReady = checks.every((c) => c.ok);

    return (
        <div className="border-b border-line xl:grid xl:grid-cols-[1fr_21rem]">
            <div className="min-w-0 border-line xl:border-e">
                <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
                    <button type="button" onClick={onClose} className={SECONDARY}>Retour aux packs</button>
                    <button type="button" disabled={busy} onClick={onSuggest} className={SECONDARY}>Proposer d’autres joueurs</button>
                </div>
                <div className="grid gap-3 border-b border-line p-4 md:grid-cols-[1fr_1.6fr]">
                    {TEXTS.map(([key, text, max]) => <Field key={key} label={text}>{(id) => <input id={id} dir="auto" maxLength={max} value={pack[key] ?? ''} onChange={(e) => onChange({ ...pack, [key]: e.target.value })} className={INPUT} />}</Field>)}
                    <Field label="Formation">{(id) => <select id={id} value={pack.formation} onChange={(e) => onChange({ ...pack, formation: e.target.value as Formation })} className={INPUT}>{Object.keys(FORMATIONS).map((f) => <option key={f}>{f}</option>)}</select>}</Field>
                </div>
                {POSITIONS.map((position) => (
                    <section key={position} className="gap-4 border-b border-line p-4 md:grid md:grid-cols-[7.5rem_1fr]">
                        <div className="pb-2"><h3 className="text-xl font-bold">{LINES[position]}</h3><span className="font-display text-xl text-muted">{formatPrice(lineCost(ids, players, position))}</span></div>
                        <div className="grid items-start gap-x-4 gap-y-3 lg:grid-cols-2">
                            {ids.map((id, index) => ({ id, index })).filter(({ index }) => positions[index] === position).map(({ id, index }, n) => {
                                const chosen = optionsOf(pack, id);
                                const isStarter = n < FORMATIONS[pack.formation][position];
                                return (
                                    <div key={index}>
                                        <select aria-label={`${POSITION_LABELS[position]} ${n + 1}`} value={players.has(id) ? id : ''} onChange={(e) => replace(index, e.target.value)} className={INPUT}>
                                            {!players.has(id) && <option value="" disabled>Joueur retiré : choisis-en un autre</option>}
                                            {lists[position].map((p) => <option key={p.id} value={p.id}>{label(p)}</option>)}
                                        </select>
                                        <div className="flex min-h-11 items-center justify-between gap-2 text-sm">
                                            <span className="text-muted">{isStarter ? 'Titulaire' : 'Banc'}{chosen.length > 0 && ` · Options : ${chosen.map(nameOf).join(', ')}`}</span>
                                            <button type="button" aria-expanded={openIndex === index} onClick={() => setOpenIndex(openIndex === index ? null : index)} className="min-h-11 shrink-0 font-semibold hover:underline">{openIndex === index ? 'Fermer' : chosen.length ? 'Modifier' : 'Options'}</button>
                                        </div>
                                        {openIndex === index && Array.from({ length: Math.min(MAX_OPTIONS, chosen.length + 1) }, (_, i) => (
                                            <select key={i} aria-label={`Option ${i + 1} pour ${nameOf(id)}`} value={chosen[i] ?? ''} onChange={(e) => setOption(id, i, e.target.value)} className={`${INPUT} mb-2`}>
                                                <option value="">Aucune option</option>
                                                {chosen[i] !== undefined && !players.has(chosen[i]) && <option value={chosen[i]}>Joueur retiré</option>}
                                                {lists[position].filter((p) => p.id === chosen[i] || (!ids.includes(p.id) && !options.some((o) => o.alternatives.includes(p.id)))).map((p) => <option key={p.id} value={p.id}>{label(p)}</option>)}
                                            </select>
                                        ))}
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                ))}
            </div>
            <div className="flex flex-col gap-4 p-4 xl:sticky xl:top-0 xl:self-start">
                <div>
                    <p className="text-muted">Coût du pack</p>
                    <p className="font-display text-4xl font-extrabold tabular-nums">{formatPrice(total)} / {BUDGET}</p>
                    <p className={`font-semibold ${total > BUDGET ? 'text-live' : ''}`}>{total > BUDGET ? `Dépasse le budget de ${formatPrice(total - BUDGET)}` : `Reste ${formatPrice(BUDGET - total)}`}</p>
                </div>
                <ul className="divide-y divide-line border-y border-line">
                    {checks.map((c) => <li key={c.text} className="flex justify-between gap-3 py-2.5"><span>{c.text}</span><strong className={`shrink-0 ${c.ok ? 'text-accent' : 'text-live'}`}>{c.ok ? 'OK' : 'À corriger'}</strong></li>)}
                </ul>
                <button type="button" disabled={busy || !isReady} onClick={() => onSave(true)} className={PRIMARY}>Publier le pack</button>
                <button type="button" disabled={busy || !pack.name.trim()} onClick={() => onSave(false)} className={SECONDARY}>{pack.published ? 'Retirer de Fantazia' : 'Garder en brouillon'}</button>
                {!isReady && <p className="text-sm text-muted">Corrige les points marqués avant de publier.</p>}
            </div>
        </div>
    );
};
