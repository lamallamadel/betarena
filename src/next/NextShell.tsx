import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Bell, Gamepad2, Moon, Radio, Search, Shirt, Sun, Trophy, User, Users, type LucideIcon } from 'lucide-react';
import { PhotoCredits } from '../components/layout/PhotoCredits';
import { ResultNotifications } from '../components/layout/ResultNotifications';
import { SearchOverlay } from '../components/search/SearchOverlay';
import { useResultNotifications } from '../hooks/useResultNotifications';
import { useScrollToTop } from '../hooks/useScrollToTop';
import { isNextTheme, NEXT_THEMES, setTheme, useTheme, type NextTheme } from '../hooks/useTheme';
import { intlLocale, LANGUAGES, setLanguage } from '../i18n';
import { PATHS } from '../routes/paths';
import { placeOf, SECTIONS, type Section, type SectionId } from './structure';

const SECTION_ICON: Record<SectionId, LucideIcon> = { direct: Radio, team: Shirt, rankings: Trophy, friends: Users, me: User };
const THEME_ICON: Record<NextTheme, LucideIcon> = { jeu: Gamepad2, jour: Sun, nuit: Moon };
const ICON_BUTTON = 'grid size-11 shrink-0 place-items-center text-muted hover:text-ink';

/** Rubriques de l'entrée ouverte, sous l'en-tête : la rubrique affichée prend la couleur d'action du thème. Sur téléphone, elles se partagent la largeur. */
const SectionMenu: React.FC<{ section: Section; entry: string }> = ({ section, entry }) => {
    const { t } = useTranslation();
    return (
        <nav aria-label={t(section.label)} className="flex gap-1 overflow-x-auto border-b border-line bg-surface px-3 py-2 no-scrollbar lg:px-5">
            {section.entries.map(({ id, label, to }) => (
                <Link
                    key={id}
                    to={to}
                    aria-current={id === entry ? 'page' : undefined}
                    className="flex min-h-11 shrink-0 grow items-center justify-center rounded-xs px-1.5 font-semibold md:grow-0 md:px-4 whitespace-nowrap text-muted hover:text-ink aria-[current=page]:bg-action aria-[current=page]:text-on-action"
                >
                    {t(label)}
                </Link>
            ))}
        </nav>
    );
};

/**
 * Cadre de la nouvelle interface : cinq entrées, en haut sur ordinateur, en bas sur téléphone
 * avec les classements au centre. Chaque entrée ouvre encore l'écran actuel.
 */
export const NextShell: React.FC<{ userId: string; coins: number }> = ({ userId, coins }) => {
    const { t, i18n } = useTranslation();
    const theme = useTheme();
    const { pathname, search } = useLocation();
    const [showSearch, setShowSearch] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const { results, hasNew, markSeen } = useResultNotifications(userId);
    useScrollToTop(pathname);

    const place = placeOf(pathname, search);
    const section = SECTIONS.find(({ id }) => id === place?.section);
    const nextTheme = isNextTheme(theme) ? theme : NEXT_THEMES[0];
    const ThemeIcon = THEME_ICON[nextTheme];
    const otherLanguage = LANGUAGES.find((l) => l.code !== i18n.language) ?? LANGUAGES[0];
    const coinsLabel = t('header.coins', { amount: new Intl.NumberFormat(intlLocale(i18n.language)).format(coins) });

    const toggleNotifications = () => {
        setShowNotifications(!showNotifications);
        markSeen();
    };

    return (
        <div className="flex min-h-dvh flex-col bg-app text-ink">
            <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:bg-accent focus:px-4 focus:py-3 focus:font-bold focus:text-on-accent">
                {t('nav.skip')}
            </a>

            <header data-chrome className="sticky top-0 z-40 border-b border-line bg-app text-ink">
                <div className="flex h-[calc(var(--bar-top)-1px)] items-center ps-4 pe-1 md:px-3 lg:px-6">
                    <Link to={PATHS.home} className="me-auto font-display text-3xl font-extrabold md:me-3 lg:me-6 lg:text-4xl">Fantazia</Link>
                    <nav aria-label={t('nav.main')} className="me-auto hidden h-full md:flex">
                        {SECTIONS.map(({ id, label, entries }) => (
                            <Link
                                key={id}
                                to={entries[0].to}
                                aria-current={id === section?.id ? 'true' : undefined}
                                className={`flex items-center gap-1.5 px-2 font-display text-lg font-bold whitespace-nowrap hover:text-ink aria-[current]:text-ink aria-[current]:shadow-[inset_0_-4px_0_var(--ink)] lg:px-3 xl:px-3.5 xl:text-xl ${id === 'rankings' ? 'text-gold' : 'text-muted'}`}
                            >
                                {id === 'rankings' && <Trophy size={18} aria-hidden="true" />}
                                {t(label)}
                            </Link>
                        ))}
                    </nav>

                    <button type="button" onClick={() => setShowSearch(true)} aria-label={t('header.search')} className={ICON_BUTTON}><Search size={21} /></button>
                    <button type="button" onClick={toggleNotifications} aria-expanded={showNotifications} aria-label={t(hasNew ? 'notifications.new' : 'header.notifications')} className={`${ICON_BUTTON} relative`}>
                        <Bell size={21} />
                        {hasNew && <span className="absolute end-2.5 top-2.5 size-2.5 rounded-full bg-live" />}
                    </button>
                    <button
                        type="button"
                        onClick={() => setTheme(NEXT_THEMES[(NEXT_THEMES.indexOf(nextTheme) + 1) % NEXT_THEMES.length])}
                        aria-label={t('theme.change', { theme: t(`theme.${nextTheme}`) })}
                        className={`${ICON_BUTTON} max-lg:hidden`}
                    >
                        <ThemeIcon size={21} />
                    </button>
                    <button type="button" lang={otherLanguage.code} onClick={() => setLanguage(otherLanguage.code)} className="hidden min-h-11 px-3 font-semibold text-muted hover:text-ink lg:block">
                        {otherLanguage.label}
                    </button>
                    <Link to={PATHS.shop} className="flex min-h-11 items-center px-2 font-display text-lg font-bold whitespace-nowrap text-gold">{coinsLabel}</Link>
                </div>
            </header>

            {showNotifications && <ResultNotifications results={results} onClose={() => setShowNotifications(false)} />}

            {section && place && section.entries.length > 1 && <SectionMenu section={section} entry={place.entry} />}

            <main id="contenu" className="flex flex-1 flex-col">
                <Outlet />
            </main>

            <footer data-chrome className="flex flex-wrap items-center justify-between gap-x-7 gap-y-2 border-t border-line bg-app px-4 py-4 text-ink md:px-6 md:py-5">
                <strong className="font-display text-2xl font-extrabold max-md:hidden">Fantazia</strong>
                <span className="text-sm text-muted max-md:hidden">{t('footer.tagline')}</span>
                <PhotoCredits />
            </footer>

            <nav data-chrome aria-label={t('nav.main')} className="bottom-bar sticky bottom-0 z-40 flex h-[var(--bar-bottom)] border-t border-line bg-app pb-[env(safe-area-inset-bottom)] text-ink md:hidden">
                {SECTIONS.map(({ id, label, entries }) => {
                    const Icon = SECTION_ICON[id];
                    const isCurrent = id === section?.id;
                    return id === 'rankings' ? (
                        // Au centre, le trophée seul : un rond de la couleur d'action, qui dépasse un peu de la barre
                        <Link key={id} to={entries[0].to} aria-current={isCurrent ? 'true' : undefined} className="group relative flex flex-1 justify-center">
                            <span className="absolute -top-2.5 grid size-14 place-items-center rounded-full border-4 border-app bg-action text-on-action group-aria-[current]:border-ink"><Icon size={24} aria-hidden="true" /></span>
                            <span className="sr-only">{t(label)}</span>
                        </Link>
                    ) : (
                        <Link key={id} to={entries[0].to} aria-current={isCurrent ? 'true' : undefined} data-active={isCurrent || undefined} className="flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted data-active:text-ink data-active:shadow-[inset_0_3px_0_var(--ink)]">
                            <Icon size={22} aria-hidden="true" />
                            {t(label)}
                        </Link>
                    );
                })}
            </nav>

            {showSearch && <SearchOverlay onClose={() => setShowSearch(false)} />}
        </div>
    );
};
