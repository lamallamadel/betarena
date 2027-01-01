import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Bell, CalendarDays, Gamepad2, Moon, Newspaper, Search, Shirt, Sun, User, Users } from 'lucide-react';
import { PATHS } from '../../routes/paths';
import { isNextTheme, NEXT_THEMES, setTheme, useTheme, type NextTheme } from '../../hooks/useTheme';
import { intlLocale, LANGUAGES, setLanguage } from '../../i18n';
import { SearchOverlay } from '../search/SearchOverlay';
import { useMyPredictions } from '../../features/betting/hooks/useMyPredictions';
import { PhotoCredits } from './PhotoCredits';
import { ResultNotifications } from './ResultNotifications';

const DESKTOP_NAV = [
    { to: PATHS.home, label: 'nav.matches' },
    { to: PATHS.news, label: 'nav.news' },
    { to: PATHS.standings, label: 'nav.standings' },
    { to: PATHS.fantasy, label: 'nav.fantasy' },
    { to: PATHS.leagues, label: 'nav.leagues' },
    { to: PATHS.blitz, label: 'nav.blitz' },
] as const;

/** Cinq entrées au plus : les classements s'ouvrent depuis l'accueil, les compétitions et le profil. */
const MOBILE_NAV = [
    { to: PATHS.home, label: 'nav.matches', icon: CalendarDays },
    { to: PATHS.news, label: 'nav.newsShort', icon: Newspaper },
    { to: PATHS.fantasy, label: 'nav.fantasy', icon: Shirt },
    { to: PATHS.leagues, label: 'nav.leagues', icon: Users },
    { to: PATHS.profile, label: 'nav.profile', icon: User },
] as const;

/** Dernière ouverture des notifications, pour signaler les nouveaux résultats. */
const SEEN_KEY = 'betarena_results_seen';
const MAX_NOTIFICATIONS = 10;

const THEME_ICON: Record<NextTheme, typeof Sun> = { jeu: Gamepad2, jour: Sun, nuit: Moon };

const ICON_BUTTON = 'grid size-11 shrink-0 place-items-center text-muted hover:text-ink';

/** Une page match fait partie de « Direct » ; équipes et compétitions, de « Classements » ; les cartes et leur marché, de « Blitz ». */
const isActivePath = (to: string, pathname: string) => {
    if (to === PATHS.home) return pathname === '/' || pathname.startsWith('/match/');
    if (to === PATHS.standings) return /^\/(classements|competition|equipe)/.test(pathname);
    if (to === PATHS.blitz) return /^\/(blitz|marche|inventaire)/.test(pathname);
    if (to === PATHS.profile) return /^\/(profil|boutique)/.test(pathname);
    return pathname.startsWith(to);
};

/** Nouvelle page : on repart d'en haut. Retour arrière : le navigateur garde la position. */
const useScrollToTop = (pathname: string) => {
    const navigationType = useNavigationType();
    useEffect(() => {
        if (navigationType !== 'POP') window.scrollTo(0, 0);
    }, [pathname, navigationType]);
};

export const AppShell: React.FC<{ userId: string; coins: number }> = ({ userId, coins }) => {
    const { t, i18n } = useTranslation();
    const theme = useTheme();
    const { pathname } = useLocation();
    const [showSearch, setShowSearch] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [seenAt, setSeenAt] = useState(() => Number(localStorage.getItem(SEEN_KEY)) || 0);
    const results = Object.values(useMyPredictions(userId)).flat()
        .filter((p) => p.status !== 'PENDING' && p.resolvedAt)
        .sort((a, b) => b.resolvedAt! - a.resolvedAt!)
        .slice(0, MAX_NOTIFICATIONS);
    const hasNew = results.length > 0 && results[0].resolvedAt! > seenAt;
    useScrollToTop(pathname);

    const toggleNotifications = () => {
        setShowNotifications(!showNotifications);
        if (!hasNew) return;
        setSeenAt(results[0].resolvedAt!);
        localStorage.setItem(SEEN_KEY, String(results[0].resolvedAt));
    };

    const ThemeIcon = isNextTheme(theme) ? THEME_ICON[theme] : Sun;
    const otherLanguage = LANGUAGES.find((l) => l.code !== i18n.language) ?? LANGUAGES[0];
    const coinsLabel = t('header.coins', { amount: new Intl.NumberFormat(intlLocale(i18n.language)).format(coins) });

    return (
        <div className="flex min-h-dvh flex-col bg-app text-ink">
            <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:bg-accent focus:px-4 focus:py-3 focus:font-bold focus:text-on-accent">
                {t('nav.skip')}
            </a>

            <header data-theme="dark" data-chrome className="sticky top-0 z-40 border-b border-line bg-app text-ink">
                <div className="flex h-[calc(var(--bar-top)-1px)] items-center ps-4 pe-1 md:px-3 lg:px-6">
                    <Link to={PATHS.home} className="me-auto font-display text-3xl font-extrabold md:me-3 lg:me-6 lg:text-4xl">BetArena</Link>
                    <nav aria-label={t('nav.main')} className="me-auto hidden h-full md:flex">
                        {DESKTOP_NAV.map(({ to, label }) => (
                            <NavLink
                                key={to}
                                to={to}
                                className={`flex items-center px-2 font-display text-lg font-bold whitespace-nowrap lg:px-3 xl:px-3.5 xl:text-xl ${isActivePath(to, pathname) ? 'text-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'text-muted hover:text-ink'}`}
                            >
                                {t(label)}
                            </NavLink>
                        ))}
                    </nav>

                    <button type="button" onClick={() => setShowSearch(true)} aria-label={t('header.search')} className={ICON_BUTTON}><Search size={21} /></button>
                    <button type="button" onClick={toggleNotifications} aria-expanded={showNotifications} aria-label={t(hasNew ? 'notifications.new' : 'header.notifications')} className={`${ICON_BUTTON} relative`}>
                        <Bell size={21} />
                        {hasNew && <span className="absolute end-2.5 top-2.5 size-2.5 rounded-full bg-live" />}
                    </button>
                    {isNextTheme(theme)
                        ? <button
                            type="button"
                            onClick={() => setTheme(NEXT_THEMES[(NEXT_THEMES.indexOf(theme) + 1) % NEXT_THEMES.length])}
                            aria-label={t('theme.change', { theme: t(`theme.${theme}`) })}
                            className={`${ICON_BUTTON} max-lg:hidden`}
                        >
                            <ThemeIcon size={21} />
                        </button>
                        : <button
                            type="button"
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            aria-label={t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')}
                            className={`${ICON_BUTTON} max-lg:hidden`}
                        >
                            {theme === 'dark' ? <Sun size={21} /> : <Moon size={21} />}
                        </button>}
                    <button type="button" lang={otherLanguage.code} onClick={() => setLanguage(otherLanguage.code)} className="hidden min-h-11 px-3 font-semibold text-muted hover:text-ink lg:block">
                        {otherLanguage.label}
                    </button>
                    <Link to={PATHS.shop} className="flex min-h-11 items-center px-2 font-display text-lg font-bold whitespace-nowrap text-gold">{coinsLabel}</Link>
                    <Link to={PATHS.profile} aria-label={t('header.myProfile')} className={`${ICON_BUTTON} max-md:hidden lg:hidden`}><User size={21} /></Link>
                    <Link to={PATHS.profile} className="ms-2 hidden min-h-11 items-center rounded-xs bg-surface-2 px-4 font-semibold hover:bg-line lg:flex">{t('header.myProfile')}</Link>
                </div>
            </header>

            {showNotifications && <ResultNotifications results={results} onClose={() => setShowNotifications(false)} />}

            <main id="contenu" className="flex flex-1 flex-col">
                <Outlet />
            </main>

            <footer data-theme="dark" data-chrome className="flex flex-wrap items-center justify-between gap-x-7 gap-y-2 border-t border-line bg-app px-4 py-4 text-ink md:px-6 md:py-5">
                <strong className="font-display text-2xl font-extrabold max-md:hidden">BetArena</strong>
                <span className="text-sm text-muted max-md:hidden">{t('footer.tagline')}</span>
                <PhotoCredits />
            </footer>

            <nav aria-label={t('nav.main')} className="bottom-bar sticky bottom-0 z-40 flex h-[var(--bar-bottom)] border-t border-line bg-app pb-[env(safe-area-inset-bottom)] md:hidden">
                {MOBILE_NAV.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        data-active={isActivePath(to, pathname) || (to === PATHS.fantasy && isActivePath(PATHS.blitz, pathname)) || undefined}
                        className="flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted data-active:text-ink data-active:shadow-[inset_0_3px_0_var(--ink)]"
                    >
                        <Icon size={22} />
                        {t(label)}
                    </NavLink>
                ))}
            </nav>

            {showSearch && <SearchOverlay onClose={() => setShowSearch(false)} />}
        </div>
    );
};
