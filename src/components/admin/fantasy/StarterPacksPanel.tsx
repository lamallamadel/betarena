import React, { useEffect, useMemo, useState } from 'react';
import { deleteStarterPack, saveStarterPack } from '../../../features/fantasy/fantasyAdmin';
import { starterPacksRef } from '../../../features/fantasy/fantasyRefs';
import { sortedPacks } from '../../../features/fantasy/hooks/useStarterPacks';
import { checkPack, packCost, PACK_STYLES, suggestPack } from '../../../features/fantasy/packs';
import { formatPrice } from '../../../features/fantasy/prices';
import type { FantasyPlayer, StarterPack } from '../../../features/fantasy/types';
import { slugify } from '../../../features/news/newsAdmin';
import { useLiveDoc } from '../../../hooks/useLiveDoc';
import type { PlayerReference } from '../../../types/types';
import type { Admin } from '../../../utils/adminLog';
import { StarterPackEditor } from './StarterPackEditor';
import { PRIMARY, SECONDARY } from './ui';
import { useAdminAction } from './useAdminAction';

interface StarterPacksPanelProps {
    admin: Admin;
    players: PlayerReference[];
    onDirtyChange: (dirty: boolean) => void;
}

/** Packs de départ : équipes toutes prêtes par style, proposées puis corrigées par l'admin. */
export const StarterPacksPanel: React.FC<StarterPacksPanelProps> = ({ admin, players: references, onDirtyChange }) => {
    const saved = useLiveDoc<{ packs?: Record<string, StarterPack> }>(starterPacksRef, 'fantasy/packs');
    const [editing, setEditing] = useState<StarterPack | null>(null);
    const [seed, setSeed] = useState(() => Date.now() % 1000);
    const [isDirty, setIsDirty] = useState(false);
    const { busy, run, feedback } = useAdminAction();
    const players = useMemo(() => new Map<string, FantasyPlayer>(references.flatMap(({ id, name, club, position, price, retired }) =>
        (price === undefined || retired ? [] : [[id, { id, name, club, position, price }] as const]))), [references]);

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

    if (saved === undefined) return <p className="p-4 text-muted">Chargement…</p>;
    const packs = sortedPacks(saved);
    const change = (pack: StarterPack) => { setEditing(pack); setIsDirty(true); };
    const close = () => { setEditing(null); setIsDirty(false); };

    const propose = (style: Pick<StarterPack, 'formation'> & { target: (typeof PACK_STYLES)[number]['target'] }) => {
        setSeed(seed + 1);
        const proposal = suggestPack(style, players, seed);
        if (!proposal) throw new Error('la liste des joueurs avec un prix ne permet pas une équipe complète.');
        return proposal;
    };
    const create = (style: (typeof PACK_STYLES)[number]) => run(async () => {
        const { target, ...texts } = style;
        const base = slugify(style.name);
        let id = base;
        for (let n = 2; packs.some((p) => p.id === id); n++) id = `${base}-${n}`;
        change({ id, ...texts, ...propose({ formation: style.formation, target }), published: false, created_at: Date.now() });
    });
    const save = (published: boolean) => run(async () => {
        await saveStarterPack(admin, { ...editing!, name: editing!.name.trim(), style: editing!.style.trim(), published });
        close();
        return `${editing!.name.trim()} : ${published ? 'publié dans Fantazia' : 'brouillon enregistré'}.`;
    });

    if (editing) {
        // Le budget visé vient du style d'origine, ou du plus proche si le nom a changé
        const target = (PACK_STYLES.find((s) => editing.id.startsWith(slugify(s.name))) ?? PACK_STYLES[2]).target;
        return (
            <>
                {feedback}
                <StarterPackEditor
                    pack={editing} players={players} busy={busy} onChange={change} onSave={save}
                    onSuggest={() => run(async () => change({ ...editing, ...propose({ formation: editing.formation, target }) }))}
                    onClose={() => { if (!isDirty || window.confirm('Quitter sans enregistrer ce pack ?')) close(); }}
                />
            </>
        );
    }
    return (
        <>
            {feedback}
            <div className="border-b border-line p-4">
                <h2 className="text-xl font-bold">Packs de départ</h2>
                <p className="text-muted">Des équipes de 15 toutes prêtes. Choisis un style : l’app propose les joueurs, tu corriges, puis tu publies.</p>
                <div className="flex flex-wrap gap-2 pt-3">
                    {PACK_STYLES.map((style) => {
                        const exists = packs.some((p) => p.name === style.name);
                        return <button key={style.name} type="button" disabled={busy || exists || players.size === 0} onClick={() => create(style)} className={SECONDARY}>{exists ? `${style.name}, créé` : `Créer ${style.name}`}</button>;
                    })}
                </div>
                {players.size === 0 && <p className="pt-3 font-semibold text-gold">Donne d’abord un prix aux joueurs.</p>}
            </div>
            <ul className="divide-y divide-line border-b border-line">
                {packs.map((pack) => {
                    const isValid = checkPack(pack.ids, players).isValid;
                    return (
                        <li key={pack.id} className="flex flex-wrap items-center gap-3 p-4">
                            <div className="min-w-48 flex-1">
                                <h3 className="text-xl font-bold">{pack.name}</h3>
                                <p className="text-muted">{pack.formation} · coût {formatPrice(packCost(pack.ids, players))} sur 100</p>
                                <p className={`font-semibold ${isValid ? pack.published ? 'text-accent' : '' : 'text-live'}`}>{isValid ? pack.published ? 'Publié' : 'Brouillon' : pack.published ? 'À corriger : masqué dans Fantazia' : 'À corriger'}</p>
                            </div>
                            <button type="button" disabled={busy} onClick={() => setEditing(pack)} aria-label={`Modifier ${pack.name}`} className={isValid ? SECONDARY : PRIMARY}>Modifier</button>
                            <button type="button" disabled={busy} aria-label={`Supprimer ${pack.name}`} onClick={() => { if (window.confirm(`Supprimer « ${pack.name} » ? Les équipes déjà composées ne changent pas.`)) run(() => deleteStarterPack(admin, pack)); }} className={`${SECONDARY} text-live`}>Supprimer</button>
                        </li>
                    );
                })}
            </ul>
        </>
    );
};
