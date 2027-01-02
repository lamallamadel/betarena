import React, { useState } from 'react';
import { X, AlertTriangle, Lock } from 'lucide-react';

interface MatchOverrideModalProps {
    onClose: () => void;
    matchId: string;
    matchInfo?: {
        homeTeam: string;
        awayTeam: string;
        currentScore?: { home: number | null; away: number | null };
        status: string;
    };
    onConfirm: (data: OverrideData) => void;
}

interface OverrideData {
    matchId: string;
    newScore: { home: number; away: number };
    lockFromApi: boolean;
}

export const MatchOverrideModal: React.FC<MatchOverrideModalProps> = ({
    onClose,
    matchId,
    matchInfo,
    onConfirm
}) => {
    const [homeScore, setHomeScore] = useState(matchInfo?.currentScore?.home ?? 0);
    const [awayScore, setAwayScore] = useState(matchInfo?.currentScore?.away ?? 0);
    const [lockFromApi, setLockFromApi] = useState(true);
    const [confirmed, setConfirmed] = useState(false);
    const isSettled = matchInfo?.status === 'FINISHED';

    const handleSubmit = () => {
        if (!confirmed) {
            setConfirmed(true);
            return;
        }

        onConfirm({
            matchId,
            newScore: { home: homeScore, away: awayScore },
            lockFromApi
        });
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg mx-4 shadow-2xl animate-slide-up">
                {/* Header */}
                <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                            <AlertTriangle size={20} className="text-amber-500" />
                        </div>
                        <div>
                            <h3 className="font-bold text-white">Corriger le score</h3>
                            <p className="text-xs text-slate-500">Le match sera marqué « Terminé »</p>
                        </div>
                    </div>
                    <button type="button" aria-label="Fermer" onClick={onClose} className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
                        <X size={20} className="text-slate-400" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-5 space-y-5">
                    {/* Match Info */}
                    <div className="bg-slate-800/50 rounded-xl p-4 text-center">
                        <p className="text-slate-400 text-xs uppercase mb-2">Match</p>
                        <p className="font-bold text-lg text-white">
                            {matchInfo?.homeTeam || 'Équipe A'} vs {matchInfo?.awayTeam || 'Équipe B'}
                        </p>
                    </div>

                    {/* Score Input */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-3">Score final</label>
                        <div className="flex items-center justify-center gap-4">
                            <div className="text-center">
                                <p className="text-xs text-slate-500 mb-1">{matchInfo?.homeTeam || 'DOM'}</p>
                                <input
                                    type="number"
                                    min={0}
                                    value={homeScore}
                                    onChange={(e) => { setHomeScore(Math.max(0, parseInt(e.target.value) || 0)); setConfirmed(false); }}
                                    aria-label={`Score ${matchInfo?.homeTeam ?? 'domicile'}`}
                                    className="w-20 h-16 bg-slate-800 border border-slate-700 rounded-xl text-center text-2xl font-bold text-white focus:border-indigo-500 outline-none"
                                />
                            </div>
                            <span className="text-2xl font-bold text-slate-600">-</span>
                            <div className="text-center">
                                <p className="text-xs text-slate-500 mb-1">{matchInfo?.awayTeam || 'EXT'}</p>
                                <input
                                    type="number"
                                    min={0}
                                    value={awayScore}
                                    onChange={(e) => { setAwayScore(Math.max(0, parseInt(e.target.value) || 0)); setConfirmed(false); }}
                                    aria-label={`Score ${matchInfo?.awayTeam ?? 'extérieur'}`}
                                    className="w-20 h-16 bg-slate-800 border border-slate-700 rounded-xl text-center text-2xl font-bold text-white focus:border-indigo-500 outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Lock Toggle */}
                    <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl">
                        <div className="flex items-center gap-3">
                            <Lock size={18} className="text-slate-400" />
                            <div>
                                <p className="text-sm font-semibold text-white">Verrouiller contre l’API</p>
                                <p className="text-xs text-slate-500">Empêcher les mises à jour automatiques</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={lockFromApi}
                            aria-label="Verrouiller contre l’API"
                            onClick={() => setLockFromApi(!lockFromApi)}
                            className={`w-12 h-6 rounded-full transition-colors relative ${lockFromApi ? 'bg-indigo-600' : 'bg-slate-700'
                                }`}
                        >
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${lockFromApi ? 'translate-x-7' : 'translate-x-1'
                                }`} />
                        </button>
                    </div>

                    {/* Recalcul : la fonction serveur n'existe pas encore (lot 2) */}
                    <p className="rounded-xl bg-slate-800/50 p-4 text-sm text-slate-300">
                        {isSettled
                            ? 'Ce match est déjà terminé : ses pronostics ont été réglés. Corriger le score change l’affichage, mais pas les pièces ni les points déjà donnés.'
                            : 'Le match passera en « Terminé » et ses pronostics seront réglés avec ce score. Impossible de les régler une deuxième fois.'}
                    </p>

                    {/* Warning */}
                    {confirmed && (
                        <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                            <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-red-400">Confirmation requise</p>
                                <p className="text-xs text-red-300/70 mt-1">
                                    Score final : {homeScore} - {awayScore}. Clique à nouveau pour confirmer.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-5 border-t border-slate-800 flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl transition-colors"
                    >
                        Annuler
                    </button>
                    <button
                        onClick={handleSubmit}
                        className={`flex-1 py-3 px-4 font-semibold rounded-xl transition-colors ${confirmed
                                ? 'bg-red-600 hover:bg-red-500 text-white'
                                : 'bg-amber-500 hover:bg-amber-400 text-black'
                            }`}
                    >
                        {confirmed ? 'Confirmer' : 'Appliquer'}
                    </button>
                </div>
            </div>
        </div>
    );
};
