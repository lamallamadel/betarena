import { useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';

// Hooks
import { useAuth } from './context/AuthContext';
import { useFeatureFlags } from './hooks/useFeatureFlags';
import { useGamification } from './hooks/useGamification';

// Structure et adresses
import { AppShell } from './components/layout/AppShell';
import { LegacyPage } from './components/layout/LegacyPage';
import { MessagePage } from './components/layout/MessagePage';
import { ArticlePage } from './routes/ArticlePage';
import { CompetitionPage } from './routes/CompetitionPage';
import { LeaguePage } from './routes/LeaguePage';
import { LeaguesPage } from './routes/LeaguesPage';
import { MatchPage } from './routes/MatchPage';
import { NewsPage } from './routes/NewsPage';
import { StandingsPage } from './routes/StandingsPage';
import { TeamPage } from './routes/TeamPage';
import { PATHS, viewToPath } from './routes/paths';

// Écrans
import { HomeView } from './components/layout/HomeView';
import { ProfileView } from './components/profile/ProfileView';
import { ShopView } from './components/shop/ShopView';
import { MarketplaceView } from './components/marketplace/MarketplaceView';
import { InventoryView } from './components/marketplace/InventoryView';
import { FantasyView } from './components/fantasy/FantasyView';
import { BlitzView } from './components/blitz/BlitzView';
import { Onboarding } from './components/auth/Onboarding';
import { AdminApp } from './components/admin';

// UI Components
import { ToastNotification } from './components/ui/ToastNotification';
import { MaintenanceMode } from './components/ui/MaintenanceMode';

// Types
import type { RichUserProfile } from './types/types';

type ToastType = 'success' | 'warning' | 'error' | 'info';

export default function App() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user: authUser, profile, loading, isOnboarding } = useAuth();
    const { canAccessDuringMaintenance, isMaintenanceMode, getMaintenanceMessage } = useFeatureFlags();
    const { buyItem, equipItem } = useGamification(authUser?.uid, profile);
    const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
    const toastTimer = useRef<number | undefined>(undefined);

    // --- ADAPTER USER PROFILE ---
    const user: RichUserProfile = {
        uid: authUser?.uid || 'guest',
        username: profile?.pseudo || 'Joueur',
        avatar: profile?.avatar || '👤',
        frame: profile?.frame || 'border-slate-800',
        level: profile?.level || 1,
        xp: profile?.xp || 0,
        coins: profile?.coins || 0,
        badges: profile?.badges || [],
        stats: {
            totalPredictions: profile?.stats?.totalPredictions || 0,
            winRate: profile?.stats?.winRate || '0%',
            precision: profile?.stats?.precision || '0%',
            rank: profile?.stats?.rank || '#-',
        },
        referralCode: profile?.referralCode || 'REF-1234',
        predictions: profile?.predictions || [],
        inventory: profile?.inventory || []
    };

    // --- HANDLERS ---
    const handleNavigate = (view: string) => { navigate(viewToPath(view)); };

    const showToast = (message: string, type: ToastType = 'success') => {
        window.clearTimeout(toastTimer.current);
        setToast({ message, type });
        toastTimer.current = window.setTimeout(() => setToast(null), 3000);
    };

    const handleBuyItem = async (item: { id: string, name: string, price: number }) => {
        try {
            await buyItem(item.id);
            showToast(`Achat réussi : ${item.name}`);
        } catch (e) {
            showToast((e as Error).message, 'error');
        }
    };

    // Loading / Onboarding
    if (loading) return <div className="grid min-h-dvh place-items-center text-muted">{t('common.loading')}</div>;
    if (isOnboarding) return <div data-theme="dark" dir="ltr" lang="fr"><Onboarding /></div>;

    // Admin mode (access via ?admin=true in URL) - bypass maintenance mode
    const isAdminMode = window.location.search.includes('admin=true');
    if (isAdminMode) return <div data-theme="dark" dir="ltr" lang="fr"><AdminApp /></div>;

    // Check maintenance mode
    if (isMaintenanceMode() && authUser && !canAccessDuringMaintenance(authUser.uid)) {
        return <MaintenanceMode message={getMaintenanceMessage()} />;
    }

    // Ancien lien ?standings=true
    if (window.location.search.includes('standings=true')) return <Navigate to={PATHS.standings} replace />;

    const common = { user, onNavigate: handleNavigate };

    return (
        <>
            <Routes>
                <Route element={<AppShell coins={user.coins} />}>
                    <Route index element={<HomeView userId={user.uid} />} />
                    <Route path="/match/:id" element={<MatchPage user={user} showToast={showToast} />} />
                    <Route path="/competition/:id" element={<CompetitionPage userId={user.uid} />} />
                    <Route path="/equipe/:id" element={<TeamPage />} />
                    <Route path={PATHS.news} element={<NewsPage />} />
                    <Route path="/actualites/:slug" element={<ArticlePage userId={user.uid} />} />
                    <Route path={PATHS.standings} element={<StandingsPage userId={user.uid} />} />
                    <Route path={PATHS.fantasy} element={<LegacyPage title={t('nav.fantasy')}><FantasyView {...common} /></LegacyPage>} />
                    <Route path={PATHS.blitz} element={<LegacyPage title={t('nav.blitz')}><BlitzView {...common} /></LegacyPage>} />
                    <Route path={PATHS.leagues} element={<LeaguesPage user={user} />} />
                    <Route path="/ligues/:id" element={<LeaguePage user={user} showToast={showToast} />} />
                    <Route path={PATHS.profile} element={<LegacyPage title={t('nav.profile')}><ProfileView {...common} /></LegacyPage>} />
                    <Route path={PATHS.shop} element={<LegacyPage title={t('nav.shop')}><ShopView {...common} onBuyItem={handleBuyItem} onEquipItem={equipItem} /></LegacyPage>} />
                    <Route path={PATHS.market} element={<LegacyPage title={t('nav.market')}><MarketplaceView {...common} /></LegacyPage>} />
                    <Route path={PATHS.inventory} element={<LegacyPage title={t('nav.inventory')}><InventoryView {...common} /></LegacyPage>} />
                    <Route path="*" element={<MessagePage title={t('notFound.title')} text={t('notFound.text')} />} />
                </Route>
            </Routes>
            <ToastNotification message={toast?.message ?? ''} show={toast !== null} type={toast?.type} />
        </>
    );
}
