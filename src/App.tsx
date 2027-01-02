import { useRef, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useTranslation } from 'react-i18next';

// Hooks
import { useAuth } from './context/AuthContext';
import { useFeatureFlags } from './hooks/useFeatureFlags';

// Structure et adresses
import { AppShell } from './components/layout/AppShell';
import { usesNextInterface } from './next/interfaceChoice';
import { DirectPage } from './next/direct/DirectPage';
import { NextShell } from './next/NextShell';
import { FantasyGate } from './components/layout/ClosedModule';
import { MessagePage } from './components/layout/MessagePage';
import { AboutPage } from './routes/AboutPage';
import { ArticlePage } from './routes/ArticlePage';
import { BlitzPage } from './routes/BlitzPage';
import { CompetitionPage } from './routes/CompetitionPage';
import { FantasyPage } from './routes/FantasyPage';
import { FantasyMarketPage } from './routes/FantasyMarketPage';
import { FantasyPackPage } from './routes/FantasyPackPage';
import { FantasyTransfersPage } from './routes/FantasyTransfersPage';
import { FantasyRankingPage } from './routes/FantasyRankingPage';
import { FantasyPlayerPage } from './routes/FantasyPlayerPage';
import { FantasyRulesPage } from './routes/FantasyRulesPage';
import { InventoryPage } from './routes/InventoryPage';
import { LeaguePage } from './routes/LeaguePage';
import { LeaguesPage } from './routes/LeaguesPage';
import { MarketPage } from './routes/MarketPage';
import { MatchPage } from './routes/MatchPage';
import { NewsPage } from './routes/NewsPage';
import { ProfilePage } from './routes/ProfilePage';
import { ShopPage } from './routes/ShopPage';
import { StandingsPage } from './routes/StandingsPage';
import { TeamPage } from './routes/TeamPage';
import { PATHS } from './routes/paths';

// Écrans
import { HomeView } from './components/layout/HomeView';
import { Onboarding } from './components/auth/Onboarding';
import { AdminApp } from './components/admin';

// UI Components
import { ToastNotification } from './components/ui/ToastNotification';
import { MaintenanceMode } from './components/ui/MaintenanceMode';

// Types
import type { RichUserProfile } from './types/types';
import { isInMaintenance } from './utils/flagRules';
import { levelProgress } from './utils/levels';

type ToastType = 'success' | 'warning' | 'error' | 'info';

export default function App() {
    const { t } = useTranslation();
    const { user: authUser, profile, loading, isOnboarding } = useAuth();
    const { flags } = useFeatureFlags();
    const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
    const toastTimer = useRef<number | undefined>(undefined);

    // --- ADAPTER USER PROFILE ---
    const user: RichUserProfile = {
        uid: authUser?.uid || 'guest',
        username: profile?.pseudo || '',
        avatar: profile?.avatar || '👤',
        frame: profile?.frame || 'border-line',
        level: levelProgress(profile?.xp || 0).level,
        xp: profile?.xp || 0,
        coins: profile?.coins || 0,
        referralCode: profile?.referralCode || '',
        inventory: profile?.inventory || [],
    };

    // --- HANDLERS ---
    const showToast = (message: string, type: ToastType = 'success') => {
        window.clearTimeout(toastTimer.current);
        setToast({ message, type });
        toastTimer.current = window.setTimeout(() => setToast(null), 3000);
    };

    // Loading / Onboarding
    if (loading) return <div className="grid min-h-dvh place-items-center text-muted">{t('common.loading')}</div>;
    if (isOnboarding) return <Onboarding />;

    // Admin mode (access via ?admin=true in URL) - bypass maintenance mode
    const isAdminMode = window.location.search.includes('admin=true');
    if (isAdminMode) return <div data-theme="dark" dir="ltr" lang="fr"><AdminApp /></div>;

    // Check maintenance mode
    if (authUser && isInMaintenance(flags, authUser.uid)) {
        return <MaintenanceMode message={flags.maintenance.message} />;
    }


    // Ancien lien ?standings=true
    if (window.location.search.includes('standings=true')) return <Navigate to={PATHS.standings} replace />;

    const lastBonusAt = profile?.lastDailyBonus || 0;

    return (
        <>
            <Routes>
                <Route element={usesNextInterface() ? <NextShell user={user} /> : <AppShell userId={user.uid} coins={user.coins} />}>
                    <Route index element={usesNextInterface() ? <DirectPage userId={user.uid} lastBonusAt={lastBonusAt} showToast={showToast} /> : <HomeView userId={user.uid} />} />
                    <Route path="/match/:id" element={<MatchPage user={user} showToast={showToast} />} />
                    <Route path="/competition/:id" element={<CompetitionPage userId={user.uid} />} />
                    <Route path="/equipe/:id" element={<TeamPage />} />
                    <Route path={PATHS.news} element={<NewsPage />} />
                    <Route path="/actualites/:slug" element={<ArticlePage userId={user.uid} />} />
                    <Route path={PATHS.standings} element={<StandingsPage userId={user.uid} />} />
                    <Route path={PATHS.fantasy} element={<FantasyPage userId={user.uid} coins={user.coins} showToast={showToast} />} />
                    <Route path={PATHS.fantasyMarket} element={<FantasyGate><FantasyMarketPage userId={user.uid} coins={user.coins} showToast={showToast} /></FantasyGate>} />
                    <Route path={PATHS.fantasyTransfers} element={<FantasyGate><FantasyTransfersPage userId={user.uid} showToast={showToast} /></FantasyGate>} />
                    <Route path={PATHS.fantasyRanking} element={<FantasyRankingPage userId={user.uid} />} />
                    <Route path={PATHS.fantasyRules} element={<FantasyRulesPage />} />
                    <Route path="/fantazia/pack/:id" element={<FantasyGate><FantasyPackPage userId={user.uid} /></FantasyGate>} />
                    <Route path="/fantazia/joueur/:id" element={<FantasyGate><FantasyPlayerPage userId={user.uid} /></FantasyGate>} />
                    <Route path={PATHS.blitz} element={<BlitzPage user={user} showToast={showToast} />} />
                    <Route path={PATHS.leagues} element={<LeaguesPage user={user} showToast={showToast} />} />
                    <Route path="/ligues/:id" element={<LeaguePage user={user} showToast={showToast} />} />
                    <Route path={PATHS.profile} element={<ProfilePage user={user} lastBonusAt={lastBonusAt} showToast={showToast} />} />
                    <Route path={PATHS.about} element={<AboutPage />} />
                    <Route path={PATHS.shop} element={<ShopPage user={user} lastBonusAt={lastBonusAt} showToast={showToast} />} />
                    <Route path={PATHS.market} element={<MarketPage user={user} showToast={showToast} />} />
                    <Route path={PATHS.inventory} element={<InventoryPage userId={user.uid} showToast={showToast} />} />
                    <Route path="*" element={<MessagePage title={t('notFound.title')} text={t('notFound.text')} />} />
                </Route>
            </Routes>
            <ToastNotification message={toast?.message ?? ''} show={toast !== null} type={toast?.type} />
        </>
    );
}
