import React, { useState } from 'react';
import { createPack, PACK_KINDS, packProblem, removePack, updatePack, type PackKind } from '../../../features/fantasy/fantasyAdmin';
import type { CardScarcity, Pack, PlayerReference } from '../../../types/types';
import type { Admin } from '../../../utils/adminLog';
import { Field, INPUT, PRIMARY, SECONDARY } from './ui';
import { useAdminAction } from './useAdminAction';

const SCARCITIES: Record<CardScarcity, string> = { COMMON: 'Commune', RARE: 'Rare', EPIC: 'Épique', LEGENDARY: 'Légendaire' };
const DEFAULT_STOCK = '500';

/** Nombre entier positif ou nul, ou null si la saisie n'en est pas un. */
const toCount = (text: string) => (/^\d{1,7}$/.test(text.trim()) ? Number(text) : null);

const NumberField: React.FC<{ label: string; value: string; onChange: (value: string) => void }> = ({ label, value, onChange }) => (
    <Field label={label} className="w-32">{(id) => <input id={id} inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={toCount(value) === null} className={INPUT} />}</Field>
);

const PackRow: React.FC<{ admin: Admin; pack: Pack; run: (action: () => Promise<string | void>) => void; busy: boolean }> = ({ admin, pack, run, busy }) => {
    const [price, setPrice] = useState(String(pack.price));
    // Le stock baisse à chaque achat : il s'affiche en direct tant qu'on ne le modifie pas
    const [stock, setStock] = useState<string | null>(null);
    const values = { price: toCount(price), stock: stock === null ? pack.stock : toCount(stock) };
    const isChanged = values.price !== pack.price || values.stock !== pack.stock;
    const save = () => run(async () => {
        await updatePack(admin, pack, { price: values.price!, stock: values.stock! });
        setStock(null);
        return `${pack.name} : modifié.`;
    });
    return (
        <li className="flex flex-wrap items-end gap-3 p-4">
            <div className="min-w-48 flex-1">
                <h3 className="text-xl font-bold">{pack.name}</h3>
                <p className="text-muted">{pack.contents.reduce((sum, c) => sum + c.count, 0)} cartes · {SCARCITIES[pack.contents[0]?.scarcity]}{pack.stock === 0 && ' · épuisé'}</p>
            </div>
            <NumberField label="Prix" value={price} onChange={setPrice} />
            <NumberField label="Stock" value={stock ?? String(pack.stock)} onChange={setStock} />
            <button type="button" disabled={busy || !isChanged || values.price === null || values.stock === null} onClick={save} className={SECONDARY}>Enregistrer</button>
            <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Supprimer « ${pack.name} » du marché ? Les cartes déjà achetées restent aux joueurs.`)) run(() => removePack(admin, pack)); }} className={`${SECONDARY} text-live`}>Supprimer</button>
        </li>
    );
};

export const PacksPanel: React.FC<{ admin: Admin; packs: Pack[]; players: PlayerReference[] }> = ({ admin, packs, players }) => {
    const [kind, setKind] = useState<PackKind>('starter');
    const [name, setName] = useState<string>(PACK_KINDS.starter.name);
    const [price, setPrice] = useState(String(PACK_KINDS.starter.price));
    const [stock, setStock] = useState(DEFAULT_STOCK);
    const [scarcity, setScarcity] = useState<CardScarcity>('COMMON');
    const { busy, run, feedback } = useAdminAction();

    const chooseKind = (next: PackKind) => { setKind(next); setName(PACK_KINDS[next].name); setPrice(String(PACK_KINDS[next].price)); };
    const problem = packProblem(kind, players);
    const values = { price: toCount(price), stock: toCount(stock) };
    const create = () => run(async () => {
        await createPack(admin, kind, { name: name.trim(), price: values.price!, stock: values.stock!, scarcity });
        return `${name.trim()} est en vente sur le marché.`;
    });

    return (
        <>
            {feedback}
            <div className="flex flex-col gap-4 border-b border-line p-4">
                <Field label="Type de pack">
                    {(id) => <select id={id} value={kind} onChange={(e) => chooseKind(e.target.value as PackKind)} className={INPUT}>{Object.entries(PACK_KINDS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}</select>}
                </Field>
                <div className="flex flex-wrap gap-3">
                    <Field label="Nom affiché" className="min-w-48 flex-1">{(id) => <input id={id} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className={INPUT} />}</Field>
                    <Field label="Rareté" className="w-40">{(id) => <select id={id} value={scarcity} onChange={(e) => setScarcity(e.target.value as CardScarcity)} className={INPUT}>{Object.entries(SCARCITIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>}</Field>
                    <NumberField label="Prix, en pièces" value={price} onChange={setPrice} />
                    <NumberField label="Stock" value={stock} onChange={setStock} />
                </div>
                <p className="text-sm text-muted">Un nouveau joueur reçoit 500 pièces. La rareté ne change pas les points.</p>
                {problem && <p className="font-semibold text-gold">{problem}</p>}
                <button type="button" disabled={busy || Boolean(problem) || !name.trim() || values.price === null || !values.stock} onClick={create} className={`${PRIMARY} self-start`}>Mettre en vente</button>
            </div>
            {packs.length === 0 && <p className="p-4 text-muted">Aucun pack en vente.</p>}
            <ul className="divide-y divide-line">{packs.map((pack) => <PackRow key={pack.id} admin={admin} pack={pack} run={run} busy={busy} />)}</ul>
        </>
    );
};
