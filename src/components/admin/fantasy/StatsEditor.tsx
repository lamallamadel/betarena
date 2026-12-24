import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { finishGameweek, loadStats, prefillFromMatches, saveStats } from '../../../features/fantasy/fantasyAdmin';
import { NO_STATS, type PlayerStats } from '../../../features/fantasy/statsPrefill';
import { POSITIONS } from '../../../features/fantasy/team';
import type { Gameweek } from '../../../features/fantasy/types';
import type { PlayerReference } from '../../../types/types';
import type { Admin } from '../../../utils/adminLog';
import { Field, INPUT, PRIMARY, SECONDARY } from './ui';
import { useAdminAction } from './useAdminAction';

const COLUMNS: { key: keyof PlayerStats; label: string; max: number }[] = [
    { key: 'minutes', label: 'Minutes', max: 180 },
    { key: 'goals', label: 'Buts', max: 15 },
    { key: 'assists', label: 'Passes', max: 15 },
    { key: 'yellow', label: 'Jaunes', max: 4 },
    { key: 'red', label: 'Rouges', max: 2 },
    { key: 'conceded', label: 'Buts encaissés par le club', max: 30 },
];

interface StatsEditorProps {
    admin: Admin;
    gameweek: Gameweek;
    players: PlayerReference[];
    onDirtyChange: (dirty: boolean) => void;
    onClose: () => void;
}

/** Statistiques réelles d'une journée, club par club. Un joueur sans minutes compte comme absent. */
export const StatsEditor: React.FC<StatsEditorProps> = ({ admin, gameweek, players, onDirtyChange, onClose }) => {
    const [stats, setStats] = useState<Map<string, PlayerStats> | null>(null);
    const [changed, setChanged] = useState<ReadonlySet<string>>(new Set());
    const clubs = [...new Set(players.map((p) => p.club))].sort((a, b) => a.localeCompare(b));
    const [club, setClub] = useState(clubs[0] ?? '');
    const [notes, setNotes] = useState<string[]>([]);
    const { busy, run, feedback } = useAdminAction();
    const canEdit = gameweek.status === 'LIVE';
    const isDirty = changed.size > 0;

    useEffect(() => {
        let active = true;
        loadStats(gameweek).then((loaded) => { if (active) setStats(loaded); }, (err) => {
            console.error('[Admin] Error reading stats:', err);
            if (active) setNotes(['Impossible de lire les statistiques enregistrées. Ferme et rouvre cette page.']);
        });
        return () => { active = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gameweek.id]);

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

    if (!stats) return <p className="border border-line bg-surface p-4 text-muted">{notes[0] ?? 'Chargement…'}</p>;

    const merge = (values: Map<string, PlayerStats>) => {
        setStats(new Map([...stats, ...values]));
        setChanged(new Set([...changed, ...values.keys()]));
    };
    const edit = (player: PlayerReference, key: keyof PlayerStats, text: string, max: number) =>
        merge(new Map([[player.id, { ...(stats.get(player.id) ?? NO_STATS), [key]: Math.min(max, Number(text.replace(/\D/g, ''))) }]]));

    const played = players.filter((p) => (stats.get(p.id)?.minutes ?? 0) > 0);
    // Des buts ou des cartons sans temps de jeu ne rapporteraient rien
    const incoherent = players.filter((p) => {
        const s = stats.get(p.id);
        return s && s.minutes === 0 && s.goals + s.assists + s.yellow + s.red > 0;
    });

    const prefill = () => run(async () => {
        const result = await prefillFromMatches(gameweek, players);
        merge(result.stats);
        setNotes([
            ...(result.pending ? [`${result.pending} matchs de la journée ne sont pas terminés : leurs joueurs restent à remplir.`] : []),
            ...(result.withoutLineup.length ? [`Sans composition, seuls les joueurs cités (but, carton, remplacement) sont remplis : ${result.withoutLineup.join(', ')}.`] : []),
        ]);
        return `${result.stats.size} joueurs remplis depuis ${result.finished} matchs terminés. Vérifie, surtout les passes, puis enregistre.`;
    });
    const save = async () => {
        await saveStats(admin, gameweek, new Map([...changed].map((id) => [id, stats.get(id)!])));
        setChanged(new Set());
    };
    const finish = () => {
        if (!window.confirm(`Terminer la journée ${gameweek.number} ? ${played.length} joueurs ont joué ; les autres comptent comme absents. Les gains sont versés aussitôt et ne pourront plus être corrigés.`)) return;
        run(async () => {
            if (isDirty) await save();
            await finishGameweek(admin, gameweek);
            return 'Journée terminée : les points et les gains arrivent chez les joueurs.';
        });
    };
    const close = () => { if (!isDirty || window.confirm('Quitter sans enregistrer tes modifications ?')) onClose(); };

    return (
        <div className="border border-line bg-surface">
            <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
                <button type="button" onClick={close} className={`${SECONDARY} inline-flex items-center gap-2`}><ArrowLeft size={18} aria-hidden="true" />Journées</button>
                <h2 className="me-auto text-2xl font-bold">Journée {gameweek.number} : statistiques</h2>
                {canEdit && (
                    <>
                        <button type="button" disabled={busy} onClick={prefill} className={SECONDARY}>Remplir depuis les matchs</button>
                        <button type="button" disabled={busy || !isDirty} onClick={() => run(async () => { await save(); return 'Statistiques enregistrées.'; })} className={SECONDARY}>Enregistrer</button>
                        <button type="button" disabled={busy || played.length === 0 || incoherent.length > 0} onClick={finish} className={PRIMARY}>Terminer et payer</button>
                    </>
                )}
            </div>
            {feedback}
            {notes.map((note) => <p key={note} className="border-b border-line p-4 text-gold">{note}</p>)}
            {incoherent.length > 0 && <p role="alert" className="border-b border-line p-4 font-semibold text-live">Minutes manquantes : {incoherent.map((p) => `${p.name} (${p.club})`).join(', ')}.</p>}
            <div className="flex flex-wrap items-end gap-4 border-b border-line p-4">
                <Field label="Club" className="min-w-56">
                    {(id) => <select id={id} value={club} onChange={(e) => setClub(e.target.value)} className={INPUT}>{clubs.map((c) => <option key={c} value={c}>{c} ({played.filter((p) => p.club === c).length} ont joué)</option>)}</select>}
                </Field>
                <p className="text-sm text-muted">Sans minutes, un joueur compte comme absent.</p>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-2xl">
                    <thead><tr className="border-b border-line text-sm text-muted"><th scope="col" className="px-4 py-2 text-start font-semibold">Joueur</th>{COLUMNS.map((c) => <th key={c.key} scope="col" className="w-24 px-1 py-2 font-semibold">{c.label}</th>)}</tr></thead>
                    <tbody className="divide-y divide-line">
                        {players.filter((p) => p.club === club).sort((a, b) => POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position) || a.name.localeCompare(b.name)).map((player) => (
                            <tr key={player.id}>
                                <th scope="row" className="px-4 py-1.5 text-start font-semibold">{player.name}</th>
                                {COLUMNS.map((c) => (
                                    <td key={c.key} className="px-1 py-1.5">
                                        <input inputMode="numeric" disabled={!canEdit || busy} aria-label={`${c.label}, ${player.name}`} value={stats.get(player.id)?.[c.key] || ''} placeholder="0" onChange={(e) => edit(player, c.key, e.target.value, c.max)} className={`${INPUT} text-center tabular-nums`} />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
