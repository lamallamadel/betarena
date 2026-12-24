import React, { useCallback, useRef, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { AdminDashboard } from './AdminDashboard';
import { AdminMatchList } from './AdminMatchList';
import { AdminUserManagement } from './AdminUserManagement';
import { MatchOverrideModal } from './MatchOverrideModal';
import { BlitzTestPanel } from './BlitzTestPanel';
import { FantasyTestPanel } from './FantasyTestPanel';
import { NewsPanel } from './NewsPanel';
import { FantasyPanel } from './fantasy/FantasyPanel';
import { useAdmin } from '../../hooks/useAdmin';
import { useAuth } from '../../context/AuthContext';
import { seedMockMatches, clearMockMatches, isMockEnvironment } from '../../utils/seedMockMatches';

export const AdminApp: React.FC = () => {
    const { user: authUser, profile, isAdmin } = useAuth();
    const [currentView, setCurrentView] = useState('dashboard');
    const [overrideModalOpen, setOverrideModalOpen] = useState(false);
    const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
    const [selectedMatchInfo, setSelectedMatchInfo] = useState<any>(null);
    
    const adminUser = (authUser && isAdmin) ? {
        uid: authUser.uid,
        name: profile?.pseudo || 'Admin',
        role: 'SUPER_ADMIN' as const
    } : null;

    const {
        matches,
        logs,
        loading,
        error,
        overrideMatch,
        refreshMatches
    } = useAdmin(adminUser);

    const handleOverrideClick = (matchId: string) => {
        // Find match info for the modal
        const match = matches.find(m => m.id === matchId);
        setSelectedMatchInfo(match ? {
            homeTeam: match.homeTeam,
            awayTeam: match.awayTeam,
            currentScore: match.score
        } : null);
        setSelectedMatchId(matchId);
        setOverrideModalOpen(true);
    };

    const handleOverrideConfirm = async (data: any) => {
        const success = await overrideMatch(data);
        if (success) {
            setOverrideModalOpen(false);
            alert('✅ Score forcé avec succès ! Les paris seront recalculés.');
        } else {
            alert('❌ Erreur lors de la modification du score.');
        }
    };

    const [seeding, setSeeding] = useState(false);

    const handleSeed = async (mode: 'seed' | 'clear') => {
        if (!adminUser) return;
        setSeeding(true);
        try {
            const count = mode === 'seed'
                ? await seedMockMatches(adminUser)
                : await clearMockMatches(adminUser);
            await refreshMatches();
            alert(mode === 'seed'
                ? `✅ ${count} matchs de test créés (J-2 à J+4, les matchs existants sont conservés).`
                : `🗑️ ${count} matchs de test supprimés.`);
        } catch (err) {
            console.error('[Admin] Mock matches error:', err);
            alert(`❌ ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
        } finally {
            setSeeding(false);
        }
    };

    // Article ou statistiques non enregistrés : demander avant de changer d'écran
    const hasUnsavedWork = useRef(false);
    const handleDirtyChange = useCallback((dirty: boolean) => { hasUnsavedWork.current = dirty; }, []);
    const handleNavigate = (view: string) => {
        if (view === currentView) return;
        if (hasUnsavedWork.current && !window.confirm('Quitter sans enregistrer tes modifications ?')) return;
        setCurrentView(view);
    };

    const handleLogout = () => {
        window.location.href = '/'; // Return to main app
    };

    if (!authUser || !isAdmin) {
        return (
            <div className="h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-slate-400 mb-4">
                        {!authUser ? 'Vous devez être connecté pour accéder à l\'admin.' : 'Accès refusé. Droits administrateur requis.'}
                    </p>
                    <button
                        onClick={() => window.location.href = '/'}
                        className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500"
                    >
                        Retour à l'app
                    </button>
                </div>
            </div>
        );
    }

    const renderContent = () => {
        switch (currentView) {
            case 'dashboard':
                return <AdminDashboard />;
            case 'matches':
                return (
                    <>
                        {isMockEnvironment() && (
                        <div className="mb-4 p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-wrap items-center gap-3">
                            <p className="text-sm text-slate-400 flex-1">
                                Matchs de test (développement) : l'API gratuite ne couvre pas la saison en cours.
                            </p>
                            <button
                                onClick={() => handleSeed('seed')}
                                disabled={seeding}
                                className="px-4 py-2 bg-emerald-500 text-black font-bold rounded-xl disabled:opacity-50"
                            >
                                {seeding ? '...' : 'Générer des matchs de test'}
                            </button>
                            <button
                                onClick={() => handleSeed('clear')}
                                disabled={seeding}
                                className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl border border-slate-700 disabled:opacity-50"
                            >
                                Supprimer les matchs de test
                            </button>
                        </div>
                        )}
                        {isMockEnvironment() && <><FantasyTestPanel admin={adminUser!} /><BlitzTestPanel admin={adminUser!} /></>}
                        <AdminMatchList
                            onOverrideClick={handleOverrideClick}
                            matches={matches}
                            loading={loading}
                        />
                    </>
                );
            case 'news':
                return <NewsPanel admin={adminUser!} onDirtyChange={handleDirtyChange} />;
            case 'fantasy':
                return <FantasyPanel admin={adminUser!} onDirtyChange={handleDirtyChange} />;
            case 'users':
                return <AdminUserManagement />;
            case 'marketing':
                return (
                    <div className="flex items-center justify-center h-64 bg-slate-900 rounded-2xl border border-slate-800">
                        <p className="text-slate-500 font-medium">Module Marketing - À venir</p>
                    </div>
                );
            case 'security':
                return (
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                        <h3 className="font-bold text-white mb-4">Logs Admin Récents</h3>
                        <div className="space-y-2">
                            {logs.length === 0 ? (
                                <p className="text-slate-500 text-sm">Aucun log disponible</p>
                            ) : (
                                logs.slice(0, 10).map((log, i) => (
                                    <div key={log.id || i} className="p-3 bg-slate-800/50 rounded-lg text-sm">
                                        <span className="font-bold text-indigo-400">{log.adminName}</span>
                                        <span className="text-slate-400"> a effectué </span>
                                        <span className="font-mono text-amber-400">{log.action}</span>
                                        <span className="text-slate-400"> sur </span>
                                        <span className="text-slate-300">{log.targetId}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                );
            default:
                return <AdminDashboard />;
        }
    };

    return (
        <>
            <AdminLayout
                currentView={currentView}
                onNavigate={handleNavigate}
                adminUser={adminUser!}
                onLogout={handleLogout}
            >
                {error && (
                    <div className="mb-4 p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400">
                        {error}
                    </div>
                )}
                {renderContent()}
            </AdminLayout>

            <MatchOverrideModal
                isOpen={overrideModalOpen}
                onClose={() => setOverrideModalOpen(false)}
                matchId={selectedMatchId || ''}
                matchInfo={selectedMatchInfo}
                onConfirm={handleOverrideConfirm}
            />
        </>
    );
};

