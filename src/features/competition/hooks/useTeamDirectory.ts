import { useEffect, useState } from 'react';
import { getDocs } from 'firebase/firestore';
import { readStandings, standingsRef } from '../standingsSource';

export interface DirectoryTeam {
    id: number;
    name: string;
    logo: string;
    leagueId: number;
}

const MAX_AGE_MS = 10 * 60 * 1000;
let cache: { at: number; teams: Promise<DirectoryTeam[]> } | null = null;

const loadDirectory = () => {
    if (cache && Date.now() - cache.at < MAX_AGE_MS) return cache.teams;
    const teams = getDocs(standingsRef()).then((snapshot) => readStandings(snapshot).flatMap((league) =>
        league.standings.map((s) => ({ id: s.team_id, name: s.team, logo: s.team_logo, leagueId: league.league_id }))));
    cache = { at: Date.now(), teams };
    // Vide ou en échec : on relira la prochaine fois
    teams.then((list) => { if (list.length === 0) cache = null; }, () => { cache = null; });
    return teams;
};

/** Toutes les équipes connues, tirées des classements. Lecture partagée, gardée 10 minutes. */
export const useTeamDirectory = (enabled = true): { teams: DirectoryTeam[]; loading: boolean } => {
    const [teams, setTeams] = useState<DirectoryTeam[] | null>(null);

    useEffect(() => {
        if (!enabled) return;
        let active = true;
        loadDirectory().catch((error) => {
            console.error('Error fetching teams:', error);
            return [];
        }).then((list) => { if (active) setTeams(list); });
        return () => { active = false; };
    }, [enabled]);

    return { teams: teams ?? [], loading: enabled && teams === null };
};
