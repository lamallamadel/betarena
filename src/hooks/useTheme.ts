import { useSyncExternalStore } from 'react';
import { usesNextInterface } from '../next/interfaceChoice';
import { loadThemeFonts } from '../next/themeFonts';

/** Nouvelle interface : jeu au premier lancement, puis le choix du joueur. */
export const NEXT_THEMES = ['jeu', 'jour', 'nuit'] as const;
export type NextTheme = typeof NEXT_THEMES[number];
/** Interface actuelle : sombre ou clair. */
export type Theme = 'dark' | 'light' | NextTheme;

// Mêmes clés et même règle que le script d'index.html, qui applique le thème avant le premier affichage.
const STORAGE_KEY = 'betarena_theme';
const NEXT_STORAGE_KEY = 'fantazia_theme';
/** Couleur de la barre du navigateur : celle de l'en-tête. */
const BAR_COLOR: Record<Theme, string> = { dark: '#0a0f14', light: '#0a0f14', jeu: '#08251e', jour: '#f7f2e8', nuit: '#020617' };
const listeners = new Set<() => void>();

export const isNextTheme = (value: string | null | undefined): value is NextTheme => NEXT_THEMES.some((theme) => theme === value);

/** Thème à afficher. Dans la nouvelle interface, un joueur qui avait choisi clair ou sombre garde l'équivalent. */
const chosenTheme = (): Theme => {
    const current = localStorage.getItem(STORAGE_KEY);
    if (!usesNextInterface()) return current === 'light' ? 'light' : 'dark';
    const next = localStorage.getItem(NEXT_STORAGE_KEY);
    if (isNextTheme(next)) return next;
    return current === 'light' ? 'jour' : current === 'dark' ? 'nuit' : 'jeu';
};

const getTheme = (): Theme => {
    const theme = document.documentElement.dataset.theme;
    return isNextTheme(theme) ? theme : theme === 'light' ? 'light' : 'dark';
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/** À appeler avant le premier affichage, une fois l'interface choisie, puis à chaque changement de thème. */
export const applyTheme = () => {
    const theme = chosenTheme();
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[theme]);
    if (isNextTheme(theme)) loadThemeFonts(theme);
    listeners.forEach((listener) => listener());
};

export const setTheme = (theme: Theme) => {
    localStorage.setItem(isNextTheme(theme) ? NEXT_STORAGE_KEY : STORAGE_KEY, theme);
    applyTheme();
};

export const useTheme = (): Theme => useSyncExternalStore(subscribe, getTheme);
