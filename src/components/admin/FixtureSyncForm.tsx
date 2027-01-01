import React, { useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { RefreshCcw } from 'lucide-react';
import { functions } from '../../config/firebase';
import { dayKey } from '../../utils/dates';

/** Relève les matchs d'un jour auprès d'API-Football. Le rôle admin est vérifié par `syncFixtures`. */
export const FixtureSyncForm: React.FC = () => {
    const [date, setDate] = useState(() => dayKey(new Date()));
    const [syncing, setSyncing] = useState(false);
    const [result, setResult] = useState<{ isError: boolean; text: string } | null>(null);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSyncing(true);
        setResult(null);
        try {
            const { data } = await httpsCallable<{ date: string }, { count: number }>(functions, 'syncFixtures')({ date });
            setResult({ isError: false, text: `Relevé terminé. Matchs reçus : ${data.count}.` });
        } catch (error) {
            console.error('[FixtureSyncForm] Sync error:', error);
            setResult({ isError: true, text: `Échec du relevé : ${error instanceof Error ? error.message : 'erreur inconnue'}` });
        } finally {
            setSyncing(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="mb-6 flex flex-wrap items-end gap-3 bg-slate-800/50 border border-slate-700 rounded-xl p-4">
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-300">
                Jour à actualiser
                <input
                    type="date"
                    required
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    className="min-h-12 rounded-xl border border-slate-700 bg-slate-900 px-3 text-white scheme-dark"
                />
            </label>
            <button
                type="submit"
                disabled={syncing}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-500 px-5 font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
            >
                <RefreshCcw size={18} className={syncing ? 'animate-spin' : ''} />
                {syncing ? 'Relevé en cours…' : 'Actualiser les matchs'}
            </button>
            <p role="status" className={`basis-full text-sm ${result?.isError ? 'text-red-400' : 'text-slate-400'}`}>
                {result?.text ?? 'Consomme des appels API-Football.'}
            </p>
        </form>
    );
};
