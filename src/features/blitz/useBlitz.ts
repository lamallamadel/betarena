import { collection, limit, orderBy, query } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import { useLiveList } from '../../hooks/useLiveList';
import type { BlitzEntry, BlitzRank, BlitzTournament } from '../../types/types';

const MAX_TOURNAMENTS = 30;
const MAX_RANKS = 50;

const tournaments = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'blitz_tournaments');

/** Derniers tournois et inscriptions du joueur. */
export const useBlitz = (userId: string) => ({
    tournaments: useLiveList<BlitzTournament>('blitz_tournaments', () => query(tournaments(), orderBy('start_time', 'desc'), limit(MAX_TOURNAMENTS))),
    entries: useLiveList<BlitzEntry>(`blitz_entries/${userId}`, () => query(collection(db, 'artifacts', APP_ID, 'users', userId, 'blitz_entries'))),
});

/** Classement final, publié par le serveur à la fin du tournoi. */
export const useBlitzRanking = (tournamentId: string) => useLiveList<BlitzRank>(`blitz_ranking/${tournamentId}`, () =>
    query(collection(tournaments(), tournamentId, 'leaderboard'), orderBy('rank', 'asc'), limit(MAX_RANKS)));
