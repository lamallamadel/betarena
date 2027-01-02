import React, { useState } from 'react';
import { deleteGameweek, lockGameweek, moveDeadline, openGameweek, setRefill } from '../../../features/fantasy/fantasyAdmin';
import { useNow } from '../../../features/fantasy/hooks/useNow';
import type { Gameweek } from '../../../features/fantasy/types';
import type { Admin } from '../../../utils/adminLog';
import { Field, INPUT, PRIMARY, SECONDARY } from './ui';
import { useAdminAction } from './useAdminAction';

const formatDate = (time: number) => new Date(time).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' });
/** Valeur d'un champ datetime-local, à l'heure de l'ordinateur. */
const toInput = (time: number) => new Date(time - new Date(time).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

const GameweekRow: React.FC<{ admin: Admin; gameweek: Gameweek; now: number; busy: boolean; run: (action: () => Promise<string | void>) => void; onEditStats: () => void }> = ({ admin, gameweek, now, busy, run, onEditStats }) => {
    const [deadline, setDeadline] = useState(toInput(gameweek.deadline_at));
    const time = Date.parse(deadline);
    const isLate = gameweek.status === 'OPEN' && gameweek.deadline_at <= now;
    const title = `Journée ${gameweek.number}`;
    const status = gameweek.status === 'FINISHED' ? 'Terminée' : gameweek.status === 'LIVE' ? 'Équipes verrouillées' : isLate ? 'Verrouillage en cours, 15 minutes au plus' : 'Ouverte';
    const lock = () => {
        if (window.confirm(`Verrouiller la journée ${gameweek.number} maintenant ? Les joueurs ne pourront plus changer leur équipe.`)) run(async () => { await lockGameweek(admin, gameweek); return `${title} verrouillée.`; });
    };
    const remove = () => {
        if (window.confirm(`Supprimer la journée ${gameweek.number} ? Les équipes déjà enregistrées ne rapporteront rien.`)) run(async () => { await deleteGameweek(admin, gameweek); return `${title} supprimée.`; });
    };
    return (
        <li className="flex flex-wrap items-end gap-3 p-4">
            <div className="min-w-56 flex-1">
                <h3 className="text-xl font-bold">{title}</h3>
                <p className={gameweek.status === 'FINISHED' ? 'text-muted' : 'font-semibold text-accent'}>{status}</p>
                <p className="text-sm text-muted">Limite : {formatDate(gameweek.deadline_at)}</p>
                {gameweek.status === 'OPEN' && !isLate
                    ? (
                        <label className="flex min-h-11 items-center gap-2.5">
                            <input type="checkbox" disabled={busy} checked={Boolean(gameweek.refill)} onChange={(e) => { const refill = e.target.checked; run(async () => { await setRefill(admin, gameweek, refill); return `${title} : ${refill ? '5 transferts gratuits pour tous' : 'transferts gratuits habituels'}.`; }); }} className="size-5 accent-accent" />
                            Trêve : 5 transferts gratuits pour tous
                        </label>
                    )
                    : gameweek.refill && <p className="text-sm text-muted">Trêve : 5 transferts gratuits</p>}
            </div>
            {gameweek.status === 'OPEN' && !isLate && (
                <>
                    <Field label="Changer la limite">{(id) => <input id={id} type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={INPUT} />}</Field>
                    <button type="button" disabled={busy || !(time > now) || deadline === toInput(gameweek.deadline_at)} onClick={() => run(async () => { await moveDeadline(admin, gameweek, time); return `${title} : limite déplacée.`; })} className={SECONDARY}>Enregistrer</button>
                </>
            )}
            {gameweek.status === 'OPEN' && (
                <>
                    <button type="button" disabled={busy} onClick={lock} className={SECONDARY}>Verrouiller</button>
                    {!isLate && <button type="button" disabled={busy} onClick={remove} className={`${SECONDARY} text-live`}>Supprimer</button>}
                </>
            )}
            {gameweek.status !== 'OPEN' && <button type="button" onClick={onEditStats} className={gameweek.status === 'LIVE' ? PRIMARY : SECONDARY}>{gameweek.status === 'LIVE' ? 'Saisir les statistiques' : 'Voir les statistiques'}</button>}
        </li>
    );
};

export const GameweeksPanel: React.FC<{ admin: Admin; gameweeks: Gameweek[]; onEditStats: (id: string) => void }> = ({ admin, gameweeks, onEditStats }) => {
    const now = useNow();
    const nextNumber = Math.max(0, ...gameweeks.map((g) => g.number)) + 1;
    const [number, setNumber] = useState<string | null>(null);
    const [deadline, setDeadline] = useState('');
    const { busy, run, feedback } = useAdminAction();
    const value = Number(number ?? nextNumber);
    const time = Date.parse(deadline);
    const isValid = Number.isInteger(value) && value >= 1 && value <= 99 && time > now;
    const open = () => run(async () => {
        await openGameweek(admin, value, time);
        setNumber(null);
        setDeadline('');
        return `Journée ${value} ouverte : les joueurs peuvent composer leur équipe.`;
    });

    return (
        <>
            {feedback}
            <div className="flex flex-col gap-3 border-b border-line p-4">
                <div className="flex flex-wrap items-end gap-3">
                    <Field label="Journée" className="w-28">{(id) => <input id={id} type="number" min={1} max={99} value={number ?? nextNumber} onChange={(e) => setNumber(e.target.value)} className={INPUT} />}</Field>
                    <Field label="Heure limite des équipes">{(id) => <input id={id} type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={INPUT} />}</Field>
                    <button type="button" disabled={busy || !isValid} onClick={open} className={PRIMARY}>Ouvrir la journée</button>
                </div>
                {deadline && !(time > now) && <p role="alert" className="font-semibold text-live">L’heure limite doit être dans le futur.</p>}
                <p className="text-sm text-muted">Mets la limite juste avant le premier match. Comptent les matchs joués après elle, ce jour-là et les 3 jours suivants. Heure de ton ordinateur.</p>
            </div>
            {gameweeks.length === 0 && <p className="p-4 text-muted">Aucune journée. Les joueurs voient « Bientôt disponible ».</p>}
            <ul className="divide-y divide-line">
                {gameweeks.map((g) => <GameweekRow key={`${g.id}_${g.deadline_at}`} admin={admin} gameweek={g} now={now} busy={busy} run={run} onEditStats={() => onEditStats(g.id)} />)}
            </ul>
        </>
    );
};
