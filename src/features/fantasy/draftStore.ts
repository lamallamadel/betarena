import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { Draft } from './team';

/** Équipe en préparation, gardée dans le navigateur : elle passe d'un écran à l'autre et survit à un rechargement. */
interface StoredDraft {
    draft: Draft;
    /** Version de l'équipe enregistrée dont part ce brouillon ; il est ignoré si elle a changé depuis. */
    base: number;
}

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
    };
};

const parse = (text: string | null): StoredDraft | null => {
    try {
        return text ? JSON.parse(text) as StoredDraft : null;
    } catch {
        return null;
    }
};

export const useStoredDraft = (userId: string, isMock: boolean) => {
    const key = `betarena_fantasy_draft_${userId}_${isMock ? 'mock' : 'season'}`;
    const text = useSyncExternalStore(subscribe, () => localStorage.getItem(key));
    const stored = useMemo(() => parse(text), [text]);
    const store = useCallback((value: StoredDraft) => {
        localStorage.setItem(key, JSON.stringify(value));
        listeners.forEach((listener) => listener());
    }, [key]);
    return [stored, store] as const;
};
