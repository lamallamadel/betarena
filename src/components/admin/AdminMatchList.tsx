import React, { useState } from 'react';
import { Edit3, ExternalLink, Lock, Search } from 'lucide-react';
import { NEXT_DAYS, PAST_DAYS, type AdminMatch } from '../../hooks/useAdmin';
import { isInPlay } from '../../features/match/status';
import type { MatchStatus } from '../../features/match/types';
import { PATHS } from '../../routes/paths';

const STATUS: Record<string, { label: string; color: string }> = {
    SCHEDULED: { label: 'À venir', color: 'bg-blue-500/20 text-blue-300' },
    PRE_MATCH: { label: 'À venir', color: 'bg-blue-500/20 text-blue-300' },
    LIVE: { label: 'En direct', color: 'bg-red-500/20 text-red-300' },
    LIVE_1ST_HALF: { label: '1re mi-temps', color: 'bg-red-500/20 text-red-300' },
    HALF_TIME: { label: 'Mi-temps', color: 'bg-red-500/20 text-red-300' },
    LIVE_2ND_HALF: { label: '2e mi-temps', color: 'bg-red-500/20 text-red-300' },
    FINISHED: { label: 'Terminé', color: 'bg-emerald-500/20 text-emerald-300' },
    POSTPONED: { label: 'Reporté', color: 'bg-amber-500/20 text-amber-300' },
    CANCELLED: { label: 'Annulé', color: 'bg-amber-500/20 text-amber-300' },
};
const isUpcoming = (status: string) => status === 'SCHEDULED' || status === 'PRE_MATCH';
const FILTERS = [
    { id: 'all', label: 'Tous', test: () => true },
    { id: 'live', label: 'En cours', test: (status: string) => isInPlay(status as MatchStatus) },
    { id: 'upcoming', label: 'À venir', test: isUpcoming },
    { id: 'finished', label: 'Terminés', test: (status: string) => status === 'FINISHED' },
];

interface AdminMatchListProps {
    onOverrideClick: (matchId: string) => void;
    matches: AdminMatch[];
    loading: boolean;
}

export const AdminMatchList: React.FC<AdminMatchListProps> = ({ onOverrideClick, matches, loading }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterId, setFilterId] = useState('all');
    const filter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
    const shown = matches.filter((m) => filter.test(m.status) && `${m.homeTeam} ${m.awayTeam}`.toLowerCase().includes(searchTerm.trim().toLowerCase()));

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
                <div className="relative min-w-52 flex-1">
                    <Search size={18} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        aria-label="Rechercher une équipe"
                        placeholder="Rechercher une équipe"
                        className="min-h-12 w-full rounded-xl border border-slate-800 bg-slate-900 ps-10 pe-4 text-white placeholder:text-slate-400"
                    />
                </div>
                <div role="group" aria-label="Statut" className="flex flex-wrap gap-2">
                    {FILTERS.map((f) => (
                        <button key={f.id} type="button" aria-pressed={f.id === filterId} onClick={() => setFilterId(f.id)} className={`min-h-12 rounded-xl px-4 font-bold ${f.id === filterId ? 'bg-indigo-600 text-white' : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'}`}>{f.label}</button>
                    ))}
                </div>
            </div>

            <p className="text-sm text-slate-400">Matchs des {PAST_DAYS} derniers jours et des {NEXT_DAYS} prochains.</p>

            <ul className="divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900">
                {shown.map((match) => {
                    const status = STATUS[match.status] ?? { label: match.status, color: 'bg-slate-700 text-slate-200' };
                    const hasScore = !isUpcoming(match.status) && match.score?.home != null;
                    return (
                        <li key={match.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4">
                            <div className="min-w-48 flex-1">
                                <p className="font-semibold text-white">{match.homeTeam} - {match.awayTeam}</p>
                                <p className="text-sm text-slate-400">{match.date}</p>
                            </div>
                            <span className="min-w-14 text-center text-xl font-black text-white">{hasScore ? `${match.score.home} - ${match.score.away}` : '–'}</span>
                            <span className={`rounded px-2 py-1 text-sm font-bold ${status.color}`}>{status.label}</span>
                            <span className="flex min-w-32 items-center gap-1.5 text-sm text-slate-400">
                                {match.isLocked && <Lock size={14} aria-hidden="true" />}
                                {match.source === 'MANUAL' ? 'Corrigé à la main' : 'API-Football'}{match.isLocked ? ', verrouillé' : ''}
                            </span>
                            <span className="text-sm text-slate-300">Votes : {match.votesCount}</span>
                            <div className="flex gap-2">
                                <a href={PATHS.match(match.id)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-800 px-3 text-sm font-semibold text-white hover:bg-slate-700"><ExternalLink size={16} /> Voir</a>
                                <button type="button" onClick={() => onOverrideClick(match.id)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-500/20 px-3 text-sm font-semibold text-amber-300 hover:bg-amber-500/30"><Edit3 size={16} /> Corriger</button>
                            </div>
                        </li>
                    );
                })}
                {shown.length === 0 && <li className="p-6 text-slate-400">{loading ? 'Chargement…' : matches.length === 0 ? 'Aucun match sur cette période. Lance « Actualiser les matchs » depuis le tableau de bord.' : 'Aucun match ne correspond à cette recherche.'}</li>}
            </ul>
        </div>
    );
};
