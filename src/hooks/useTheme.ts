import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';

// Même clé que le script d'index.html, qui applique le thème avant le premier affichage.
const STORAGE_KEY = 'betarena_theme';
const listeners = new Set<() => void>();

const getTheme = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const setTheme = (theme: Theme) => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_KEY, theme);
    listeners.forEach((listener) => listener());
};

export const useTheme = (): Theme => useSyncExternalStore(subscribe, getTheme);
