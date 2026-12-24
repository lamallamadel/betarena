import React, { useState } from 'react';
import { query } from 'firebase/firestore';
import { TabStrip } from '../../ui/TabStrip';
import { gameweeksRef, playersRef } from '../../../features/fantasy/fantasyAdmin';
import type { Gameweek } from '../../../features/fantasy/types';
import { usePacks } from '../../../features/market/useMarket';
import { useLiveList } from '../../../hooks/useLiveList';
import type { PlayerReference } from '../../../types/types';
import type { Admin } from '../../../utils/adminLog';
import { GameweeksPanel } from './GameweeksPanel';
import { PacksPanel } from './PacksPanel';
import { PlayersPanel } from './PlayersPanel';
import { StatsEditor } from './StatsEditor';

const TABS = [{ value: 'gameweeks', label: 'Journées' }, { value: 'packs', label: 'Packs' }, { value: 'players', label: 'Joueurs' }];

interface FantasyPanelProps {
    admin: Admin;
    /** Prévient le panneau admin que des statistiques ne sont pas enregistrées. */
    onDirtyChange: (dirty: boolean) => void;
}

/** Fantazia réel : joueurs, packs en vente, journées et statistiques. Les données de test sont dans « Matchs ». */
export const FantasyPanel: React.FC<FantasyPanelProps> = ({ admin, onDirtyChange }) => {
    const [tab, setTab] = useState('gameweeks');
    const [editing, setEditing] = useState<string | null>(null);
    const players = useLiveList<PlayerReference>('admin/player_references', () => query(playersRef()));
    const packs = usePacks();
    const allGameweeks = useLiveList<Gameweek>('admin/gameweeks', () => query(gameweeksRef()));

    if (!players || !packs || !allGameweeks) return <p className="border border-line bg-surface p-4 text-muted">Chargement…</p>;
    const gameweeks = allGameweeks.filter((g) => !g.is_mock).sort((a, b) => b.number - a.number);
    const edited = gameweeks.find((g) => g.id === editing);
    if (edited) return <StatsEditor key={edited.id} admin={admin} gameweek={edited} players={players} onDirtyChange={onDirtyChange} onClose={() => setEditing(null)} />;

    const steps = [
        { done: players.length > 0, text: 'Ajoute des joueurs', tab: 'players' },
        { done: packs.some((p) => p.stock > 0), text: 'Mets un pack en vente, sinon personne n’a de cartes', tab: 'packs' },
        { done: gameweeks.some((g) => g.status !== 'FINISHED'), text: 'Ouvre une journée', tab: 'gameweeks' },
    ];
    return (
        <div className="border border-line bg-surface">
            {steps.some((s) => !s.done) && (
                <div className="border-b border-line p-4">
                    <h2 className="text-xl font-bold">Pour que les joueurs puissent jouer</h2>
                    <ol className="pt-1">
                        {steps.map((s) => (
                            <li key={s.tab}>
                                <button type="button" onClick={() => setTab(s.tab)} className="min-h-11 text-start hover:underline">
                                    <span className={`me-3 inline-block w-14 font-semibold ${s.done ? 'text-accent' : 'text-gold'}`}>{s.done ? 'Fait' : 'À faire'}</span>{s.text}
                                </button>
                            </li>
                        ))}
                    </ol>
                </div>
            )}
            <TabStrip label="Fantazia" tabs={TABS} selected={tab} onSelect={setTab} />
            {tab === 'gameweeks' && <GameweeksPanel admin={admin} gameweeks={gameweeks} onEditStats={setEditing} />}
            {tab === 'packs' && <PacksPanel admin={admin} packs={packs} players={players} />}
            {tab === 'players' && <PlayersPanel admin={admin} players={players} />}
        </div>
    );
};
