import React from 'react';
import { AlertTriangle, CheckCircle, MessageSquare, Radio, TrendingUp, Trophy, Users, type LucideIcon } from 'lucide-react';
import { useAdminOverview, voteCount, type OverviewMatch } from '../../hooks/useAdminOverview';

const number = (value: number | null | undefined) => value === null ? 'Indisponible' : value?.toLocaleString('fr-FR') ?? '…';
const kickoff = (match: OverviewMatch) => match.kickoff_at?.toDate?.().toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '';

const Figure: React.FC<{ icon: LucideIcon; label: string; value: number | null | undefined }> = ({ icon: Icon, label, value }) => (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-400"><Icon size={18} /> {label}</p>
        <p className={`pt-2 font-black text-white ${value === null ? 'text-lg' : 'text-3xl'}`}>{number(value)}</p>
    </div>
);

const Alert: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <li className="rounded-xl border-s-4 border-amber-500 bg-amber-500/10 p-3 text-sm text-slate-200">{children}</li>
);

/** Haut du tableau de bord : uniquement des chiffres lus dans la base. `failedCalls` : échecs API du jour. */
export const AdminOverviewPanel: React.FC<{ failedCalls: number }> = ({ failedCalls }) => {
    const overview = useAdminOverview();
    const late = overview?.matches?.late ?? [];
    const top = overview?.matches?.top ?? [];
    const reported = overview?.reportedMessages ?? 0;
    const isIncomplete = overview !== null && (overview.matches === null || overview.reportedMessages === null);
    const isQuiet = overview !== null && !isIncomplete && late.length === 0 && reported === 0 && failedCalls === 0;

    return (
        <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Figure icon={Users} label="Joueurs inscrits" value={overview?.players} />
                <Figure icon={Trophy} label="Pronostics enregistrés" value={overview?.predictions} />
                <Figure icon={Radio} label="Matchs en cours" value={overview === null ? undefined : overview.matches?.live ?? null} />
                <Figure icon={MessageSquare} label="Messages signalés" value={overview?.reportedMessages} />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                    <h3 className="flex items-center gap-2 pb-4 font-bold text-white"><AlertTriangle size={18} className="text-amber-500" /> À traiter</h3>
                    {overview === null && <p className="text-sm text-slate-400">Chargement…</p>}
                    {isQuiet && <p className="flex items-center gap-2 text-sm text-slate-300"><CheckCircle size={18} className="text-emerald-400" /> Rien à signaler.</p>}
                    <ul className="space-y-3">
                        {isIncomplete && <Alert>Une partie des données n’a pas pu être lue. Recharge la page.</Alert>}
                        {failedCalls > 0 && <Alert>Appels API-Football échoués lors du dernier jour relevé : {failedCalls}.</Alert>}
                        {reported > 0 && <Alert>Messages signalés dans le chat général : {reported}.</Alert>}
                        {late.map((match) => <Alert key={match.id}>Résultat manquant : <strong>{match.home} - {match.away}</strong>, {kickoff(match)}.</Alert>)}
                    </ul>
                </section>

                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                    <h3 className="flex items-center gap-2 pb-4 font-bold text-white"><TrendingUp size={18} className="text-emerald-400" /> Matchs les plus pronostiqués</h3>
                    {overview !== null && top.length === 0 && <p className="text-sm text-slate-400">{overview.matches ? 'Aucun pronostic sur les matchs récents ou à venir.' : 'Indisponible.'}</p>}
                    <ol className="space-y-3">
                        {top.map((match) => (
                            <li key={match.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-800/50 p-3 text-sm">
                                <span><strong className="text-white">{match.home} - {match.away}</strong><span className="block text-slate-400">{kickoff(match)}</span></span>
                                <span className="shrink-0 font-bold text-emerald-400">Votes : {voteCount(match.votes)}</span>
                            </li>
                        ))}
                    </ol>
                </section>
            </div>
        </>
    );
};
