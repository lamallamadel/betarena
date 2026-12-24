import React, { useCallback, useRef, useState } from 'react';
import { query } from 'firebase/firestore';
import { TabStrip } from '../../ui/TabStrip';
import { nextPricesRef } from '../../../features/fantasy/fantasyRefs';
import { gameweeksRef, playersRef } from '../../../features/fantasy/fantasyAdmin';
import type { Gameweek } from '../../../features/fantasy/types';
import { usePacks } from '../../../features/market/useMarket';
import { useLiveDoc } from '../../../hooks/useLiveDoc';
import { useLiveList } from '../../../hooks/useLiveList';
import type { PlayerReference } from '../../../types/types';
import type { Admin } from '../../../utils/adminLog';
import { GameweeksPanel } from './GameweeksPanel';
import { PacksPanel } from './PacksPanel';
import { StarterPacksPanel } from './StarterPacksPanel';
import { PlayersPanel } from './PlayersPanel';
import { PricesPanel } from './PricesPanel';
import { StatsEditor } from './StatsEditor';

const TABS = [{ value: 'gameweeks', label: 'Journées' }, { value: 'packs', label: 'Packs' }, { value: 'players', label: 'Joueurs et prix' }];

interface FantasyPanelProps {
    admin: Admin;
    /** Prévient le panneau admin que des statistiques ne sont pas enregistrées. */
    onDirtyChange: (dirty: boolean) => void;
}

/** Fantazia réel : joueurs, packs en vente, journées et statistiques. Les données de test sont dans « Matchs ». */
export const FantasyPanel: React.FC<FantasyPanelProps> = ({ admin, onDirtyChange }) => {
    const [tab, setTab] = useState('gameweeks');
    const hasUnsaved = useRef(false);
    const handleDirty = useCallback((dirty: boolean) => {
        hasUnsaved.current = dirty;
        onDirtyChange(dirty);
    }, [onDirtyChange]);
    const openTab = (next: string) => {
        if (next === tab) return;
        if (hasUnsaved.current && !window.confirm('Quitter sans enregistrer tes changements ?')) return;
        setTab(next);
    };
    const [editing, setEditing] = useState<string | null>(null);
    const players = useLiveList<PlayerReference>('admin/player_references', () => query(playersRef()));
    const nextPrices = useLiveDoc<{ prices?: Record<string, number> }>(nextPricesRef, 'admin/next_prices');
    const packs = usePacks();
    const allGameweeks = useLiveList<Gameweek>('admin/gameweeks', () => query(gameweeksRef()));

    if (!players || nextPrices === undefined || !packs || !allGameweeks) return <p className="border border-line bg-surface p-4 text-muted">Chargement…</p>;
    const gameweeks = allGameweeks.filter((g) => !g.is_mock).sort((a, b) => b.number - a.number);
    const edited = gameweeks.find((g) => g.id === editing);
    if (edited) return <StatsEditor key={edited.id} admin={admin} gameweek={edited} players={players} onDirtyChange={onDirtyChange} onClose={() => setEditing(null)} />;

    const steps = [
        { done: players.length > 0, text: 'Ajoute des joueurs', tab: 'players' },
        { done: players.length > 0 && players.every((p) => p.price !== undefined), text: 'Donne un prix à chaque joueur', tab: 'players' },
        { done: gameweeks.some((g) => g.status !== 'FINISHED'), text: 'Ouvre une journée', tab: 'gameweeks' },
    ];
    return (
        <div className="border border-line bg-surface">
            {steps.some((s) => !s.done) && (
                <div className="border-b border-line p-4">
                    <h2 className="text-xl font-bold">Pour ouvrir Fantazia</h2>
                    <ol className="pt-1">
                        {steps.map((s) => (
                            <li key={s.text}>
                                <button type="button" onClick={() => openTab(s.tab)} className="min-h-11 text-start hover:underline">
                                    <span className={`me-3 inline-block w-14 font-semibold ${s.done ? 'text-accent' : 'text-gold'}`}>{s.done ? 'Fait' : 'À faire'}</span>{s.text}
                                </button>
                            </li>
                        ))}
                    </ol>
                </div>
            )}
            <TabStrip label="Fantazia" tabs={TABS} selected={tab} onSelect={openTab} />
            {tab === 'gameweeks' && <GameweeksPanel admin={admin} gameweeks={gameweeks} onEditStats={setEditing} />}
            {tab === 'packs' && (
                <>
                    <StarterPacksPanel admin={admin} players={players} onDirtyChange={handleDirty} />
                    <details>
                        <summary className="min-h-13 cursor-pointer px-4 py-3 font-display text-xl font-bold">Packs de cartes, vendus en pièces</summary>
                        <p className="border-t border-line px-4 pt-4 text-muted">Cartes tirées au hasard, pour la collection. Elles ne servent pas dans Fantazia.</p>
                        <PacksPanel admin={admin} packs={packs} players={players} />
                    </details>
                </>
            )}
            {tab === 'players' && (
                <>
                    <PricesPanel admin={admin} players={players.map((p) => ({ ...p, next_price: nextPrices?.prices?.[p.id] }))} onDirtyChange={handleDirty} />
                    <details open={players.length === 0}>
                        <summary className="min-h-13 cursor-pointer px-4 py-3 font-display text-xl font-bold">Ajouter des joueurs</summary>
                        <div className="border-t border-line"><PlayersPanel admin={admin} players={players} /></div>
                    </details>
                </>
            )}
        </div>
    );
};
