import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Bell, Radio, Search, Shirt, Trophy, User, Users, type LucideIcon } from 'lucide-react';
import { PhotoCredits } from '../components/layout/PhotoCredits';
import { ResultNotifications } from '../components/layout/ResultNotifications';
import { SearchOverlay } from '../components/search/SearchOverlay';
import { useResultNotifications } from '../hooks/useResultNotifications';
import { useScrollToTop } from '../hooks/useScrollToTop';
import { intlLocale } from '../i18n';
import { PATHS } from '../routes/paths';
import type { RichUserProfile } from '../types/types';
import { levelProgress } from '../utils/levels';
import { placeOf, SECTIONS, type Section, type SectionId } from './structure';

const SECTION_ICON: Record<SectionId, LucideIcon> = { direct: Radio, team: Shirt, rankings: Trophy, friends: Users, me: User };
const ICON_BUTTON = 'grid size-11 shrink-0 place-items-center text-muted hover:text-ink';

/** Rubriques de l'entrée ouverte, sous l'en-tête : elles se partagent la largeur. */
const SectionMenu: React.FC<{ section: Section; entry: string }> = ({ section, entry }) => {
    const { t } = useTranslation();
    return (
        <nav aria-label={t(section.label)} className="segments mx-3 mt-1 md:mx-auto md:mt-4 md:w-full md:max-w-2xl">
            {section.entries.map(({ id, label, to }) => (
                <Link key={id} to={to} aria-current={id === entry ? 'page' : undefined}>{t(label)}</Link>
            ))}
        </nav>
    );
};

/** Avatar du joueur avec son niveau. Sans avatar choisi, la première lettre de son pseudo. */
const PlayerBadge: React.FC<{ user: RichUserProfile; level: number }> = ({ user, level }) => (
    <span className="relative shrink-0" aria-hidden="true">
        <span className={`grid size-10 place-items-center rounded-full border-2 bg-surface-2 font-display text-xl leading-none font-bold ${user.frame === 'border-line' ? 'border-action' : user.frame}`}>
            {user.avatar === '👤' ? [...user.username.trim()][0]?.toUpperCase() : user.avatar}
        </span>
        <span className="absolute -end-1 -bottom-1 grid h-4.5 min-w-4.5 place-items-center rounded-md bg-action px-1 text-xs leading-none font-bold text-on-action">{level}</span>
    </span>
);

/**
 * Cadre de la nouvelle interface : cinq entrées, en haut sur ordinateur, en bas sur téléphone
 * avec les classements au centre. Sur téléphone, l'en-tête montre le joueur sur Direct et le nom de l'entrée ailleurs.
 */
export const NextShell: React.FC<{ user: RichUserProfile }> = ({ user }) => {
    const { t, i18n } = useTranslation();
    const { pathname, search } = useLocation();
    const [showSearch, setShowSearch] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const { results, hasNew, markSeen } = useResultNotifications(user.uid);
    useScrollToTop(pathname);

    const place = placeOf(pathname, search);
    const section = SECTIONS.find(({ id }) => id === place?.section);
    const { level, current, needed } = levelProgress(user.xp);
    const playerLabel = `${t('header.myProfile')}, ${t('profile.level', { level })}`;
    const coinsLabel = t('header.coins', { amount: new Intl.NumberFormat(intlLocale(i18n.language)).format(user.coins) });

    const toggleNotifications = () => {
        setShowNotifications(!showNotifications);
        markSeen();
    };

    return (
        <div className="isolate flex min-h-dvh flex-col text-ink">
            <div aria-hidden="true" className="shell-page" />
            <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:bg-accent focus:px-4 focus:py-3 focus:font-bold focus:text-on-accent">
                {t('nav.skip')}
            </a>

            <header className="shell-top sticky top-0 z-40 text-ink md:border-b md:border-line">
                <div className="flex h-[var(--bar-top)] items-center ps-4 pe-3 md:h-[calc(var(--bar-top)-1px)] md:px-3 lg:px-6">
                    {section && section.id !== 'direct' ? (
                        // Repère visuel : chaque écran a déjà son titre de niveau 1
                        <p className="me-auto min-w-0 truncate font-display text-2xl font-extrabold md:hidden">{t(section.label)}</p>
                    ) : (
                        <Link to={PATHS.profile} aria-label={playerLabel} className="me-auto flex min-h-11 min-w-0 items-center gap-2.5 md:hidden">
                            <PlayerBadge user={user} level={level} />
                            <span className="min-w-0">
                                <bdi className="block truncate font-display text-lg leading-tight font-bold">{user.username}</bdi>
                                <span className="mt-1 block h-1 w-20 overflow-hidden rounded-full bg-surface-2"><span className="block h-full bg-action" style={{ width: `${(current / needed) * 100}%` }} /></span>
                            </span>
                        </Link>
                    )}
                    <Link to={PATHS.home} className="me-3 hidden font-display text-3xl font-extrabold md:block lg:me-6 lg:text-4xl">Fantazia</Link>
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

                    <button type="button" onClick={() => setShowSearch(true)} aria-label={t('header.search')} className={`${ICON_BUTTON} xl:hidden`}><Search size={21} /></button>
                    <button type="button" onClick={() => setShowSearch(true)} aria-label={t('header.search')} className="me-2 hidden min-h-10 w-60 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 text-start text-sm text-muted hover:text-ink xl:flex">
                        <Search size={16} aria-hidden="true" /> {t('search.placeholder')}
                    </button>
                    <button type="button" onClick={toggleNotifications} aria-expanded={showNotifications} aria-label={t(hasNew ? 'notifications.new' : 'header.notifications')} className={`${ICON_BUTTON} relative`}>
                        <Bell size={21} />
                        {hasNew && <span className="absolute end-2.5 top-2.5 size-2.5 rounded-full bg-live" />}
                    </button>
                    <Link to={PATHS.shop} className="coins-pill ms-1 flex min-h-9 shrink-0 items-center px-3 font-display font-bold whitespace-nowrap">{coinsLabel}</Link>
                    <Link to={PATHS.profile} aria-label={playerLabel} className="ms-3 me-1 hidden lg:block"><PlayerBadge user={user} level={level} /></Link>
                </div>
            </header>

            {showNotifications && <ResultNotifications results={results} onClose={() => setShowNotifications(false)} />}

            {section && place && section.entries.length > 1 && <SectionMenu section={section} entry={place.entry} />}

            <main id="contenu" className="flex flex-1 flex-col">
                <Outlet />
            </main>

            {/* Téléphone : les crédits des photos sont dans « À propos », ouverte depuis Moi */}
            <footer data-chrome className="hidden flex-wrap items-center justify-between gap-x-7 gap-y-2 border-t border-line bg-app px-6 py-5 text-ink md:flex">
                <strong className="font-display text-2xl font-extrabold">Fantazia</strong>
                <span className="text-sm text-muted">{t('footer.tagline')}</span>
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
