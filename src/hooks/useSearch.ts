import { useMemo, useState } from 'react';
import { COMPETITIONS } from '../features/competition/competitions';
import { useTeamDirectory } from '../features/competition/hooks/useTeamDirectory';

export interface SearchResult {
    type: 'TEAM' | 'LEAGUE';
    id: number;
    name: string;
    /** Équipe seulement. */
    logo?: string;
    /** Compétition de l'équipe. */
    detail?: string;
}

const HISTORY_KEY = 'betarena_recent_searches';
const MAX_HISTORY = 5;
const MAX_RESULTS = 12;

/** Sans accents ni majuscules : « barca » trouve « Barça ». */
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

const readHistory = (): SearchResult[] => {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
};

/** Recherche d'équipes et de compétitions, à partir des classements synchronisés. */
export const useSearch = () => {
    const [query, setQuery] = useState('');
    const [history, setHistory] = useState(readHistory);
    const { teams, loading } = useTeamDirectory();

    const results = useMemo(() => {
        const wanted = normalize(query);
        if (wanted.length < 2) return [];
        const all: SearchResult[] = [
            ...COMPETITIONS.map((c) => ({ type: 'LEAGUE' as const, id: c.id, name: c.name })),
            ...teams.map((team) => ({
                type: 'TEAM' as const, id: team.id, name: team.name, logo: team.logo,
                detail: COMPETITIONS.find((c) => c.id === team.leagueId)?.name,
            })),
        ];
        const starts = (item: SearchResult) => Number(normalize(item.name).startsWith(wanted));
        return all.filter((item) => normalize(item.name).includes(wanted))
            .sort((a, b) => starts(b) - starts(a))
            .slice(0, MAX_RESULTS);
    }, [query, teams]);

    const saveHistory = (next: SearchResult[]) => {
        setHistory(next);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    };

    return {
        query,
        setQuery,
        results,
        loading,
        isTooShort: normalize(query).length < 2,
        history,
        addToHistory: (item: SearchResult) => saveHistory(
            [item, ...history.filter((h) => h.type !== item.type || h.id !== item.id)].slice(0, MAX_HISTORY)
        ),
        clearHistory: () => saveHistory([]),
    };
};
