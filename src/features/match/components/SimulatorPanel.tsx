import React, { useState } from 'react';
import { MatchSimulator } from '../../../utils/matchSimulator';
import type { Match, MatchEvent, MatchStatus } from '../types';

const STATUSES: MatchStatus[] = ['SCHEDULED', 'LIVE_1ST_HALF', 'HALF_TIME', 'LIVE_2ND_HALF', 'FINISHED', 'CANCELLED'];

/** Outils de dev : faire vivre un match de test. Affiché aux admins sur localhost seulement. */
export const SimulatorPanel: React.FC<{ match: Match; events: MatchEvent[] }> = ({ match, events }) => {
    const [error, setError] = useState<string | null>(null);
    const run = (action: Promise<void>) => { setError(null); action.catch((e: Error) => setError(e.message)); };
    const lastGoal = events.find((e) => e.type === 'GOAL' && !e.is_cancelled);
    const button = 'min-h-11 bg-surface-2 px-3 font-semibold hover:bg-line disabled:opacity-40';

    return (
        <section lang="fr" dir="ltr" className="flex flex-wrap items-center gap-1 border-b border-line bg-surface px-4 py-2 text-sm">
            <h2 className="me-2 text-lg font-bold">Simulateur (dev)</h2>
            <button type="button" className={button} onClick={() => run(MatchSimulator.triggerGoal(match.id, 'home', 'Buteur test', match.minute))}>But {match.home}</button>
            <button type="button" className={button} onClick={() => run(MatchSimulator.triggerGoal(match.id, 'away', 'Buteur test', match.minute))}>But {match.away}</button>
            <button type="button" className={button} onClick={() => run(MatchSimulator.updateMinute(match.id, match.minute + 1))}>+1 min</button>
            <button type="button" className={button} disabled={!lastGoal} onClick={() => lastGoal && run(MatchSimulator.triggerVarCancel(match.id, lastGoal.id, lastGoal.team as 'home' | 'away'))}>Annuler le dernier but</button>
            <label className="flex items-center gap-2">
                Statut
                <select value={match.status} onChange={(e) => run(MatchSimulator.setStatus(match.id, e.target.value as MatchStatus))} className="min-h-11 border border-line bg-surface px-2">
                    {[...new Set([match.status, ...STATUSES])].map((status) => <option key={status}>{status}</option>)}
                </select>
            </label>
            {error && <p role="alert" className="w-full text-live">{error}</p>}
        </section>
    );
};
