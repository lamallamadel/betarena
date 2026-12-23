import { useRef, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';

// Hooks
import { useAuth } from './context/AuthContext';
import { useFeatureFlags } from './hooks/useFeatureFlags';
import { useGamification } from './hooks/useGamification';

// Structure et adresses
import { AppShell } from './components/layout/AppShell';
import { LegacyPage } from './components/layout/LegacyPage';
import { MessagePage } from './components/layout/MessagePage';
import { MatchPage } from './routes/MatchPage';
import { PATHS, viewToPath } from './routes/paths';

// Écrans
import { HomeView } from './components/layout/HomeView';
import { SocialView } from './components/social/SocialView';
import { LeaderboardView } from './components/social/LeaderboardView';
import { ProfileView } from './components/profile/ProfileView';
import { ShopView } from './components/shop/ShopView';
import { MarketplaceView } from './components/marketplace/MarketplaceView';
import { InventoryView } from './components/marketplace/InventoryView';
import { FantasyView } from './components/fantasy/FantasyView';
import { BlitzView } from './components/blitz/BlitzView';
import { Onboarding } from './components/auth/Onboarding';
import { AdminApp } from './components/admin';
import { StandingsTable } from './components/standings';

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
    const { canAccessDuringMaintenance, isMaintenanceMode, getMaintenanceMessage, isDebugMode } = useFeatureFlags();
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

    // Standings mode (access via ?standings=true in URL)
    const isStandingsMode = window.location.search.includes('standings=true');
    if (isStandingsMode) return (
        <div data-theme="dark" className="min-h-dvh bg-slate-950 p-4 text-slate-200">
            <StandingsTable />
        </div>
    );

    const common = { user, onNavigate: handleNavigate };

    return (
        <>
            <Routes>
                <Route element={<AppShell coins={user.coins} />}>
                    <Route index element={<HomeView showToast={showToast} />} />
                    <Route path="/match/:id" element={<MatchPage {...common} showToast={showToast} />} />
                    <Route path={PATHS.standings} element={<LegacyPage title={t('nav.standings')}><LeaderboardView {...common} /></LegacyPage>} />
                    <Route path={PATHS.fantasy} element={<LegacyPage title={t('nav.fantasy')}><FantasyView {...common} /></LegacyPage>} />
                    <Route path={PATHS.blitz} element={<LegacyPage title={t('nav.blitz')}><BlitzView {...common} /></LegacyPage>} />
                    <Route path={PATHS.leagues} element={<LegacyPage title={t('nav.leagues')}><SocialView /></LegacyPage>} />
                    <Route path={PATHS.profile} element={<LegacyPage title={t('nav.profile')}><ProfileView {...common} isDebugMode={isDebugMode()} /></LegacyPage>} />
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
