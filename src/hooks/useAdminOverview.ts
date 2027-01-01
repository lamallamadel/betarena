import { useEffect, useState } from 'react';
import { collection, collectionGroup, getCountFromServer, getDocs, limit, orderBy, query, Timestamp, where } from 'firebase/firestore';
import { APP_ID, db } from '../config/firebase';
import { isInPlay } from '../features/match/status';
import type { Match } from '../features/match/types';
import { isMockEnvironment } from '../utils/seedMockMatches';

const HOUR = 60 * 60 * 1000;
/** Un match dure moins de 3 h, prolongations comprises : au-delà, son résultat n'est pas arrivé. */
const RESULT_DELAY = 3 * HOUR;
const LATE_DAYS = 3;
const TOP_SIZE = 5;

export type OverviewMatch = Match & { is_mock?: boolean; isLocked?: boolean };
export const voteCount = (votes: Match['votes']) => (votes?.h ?? 0) + (votes?.n ?? 0) + (votes?.a ?? 0);

export interface AdminOverview {
    /** null : le chiffre n'a pas pu être lu. */
    players: number | null;
    predictions: number | null;
    reportedMessages: number | null;
    matches: { live: number; late: OverviewMatch[]; top: OverviewMatch[] } | null;
}

const publicRef = (name: string) => collection(db, 'artifacts', APP_ID, 'public', 'data', name);
const count = async (source: Parameters<typeof getCountFromServer>[0]) => (await getCountFromServer(source)).data().count;
const orNull = async <T,>(name: string, work: Promise<T>) => work.catch((error) => {
    console.error(`[AdminOverview] ${name}:`, error);
    return null;
});

const readMatches = async (now: number) => {
    const snapshot = await getDocs(query(
        publicRef('matches'),
        where('kickoff_at', '>=', Timestamp.fromMillis(now - LATE_DAYS * 24 * HOUR)),
        where('kickoff_at', '<=', Timestamp.fromMillis(now + 2 * 24 * HOUR)),
        orderBy('kickoff_at', 'asc'),
        limit(500),
    ));
    const matches = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as OverviewMatch).filter((m) => !m.is_mock || isMockEnvironment());
    const isOver = (m: OverviewMatch) => ['FINISHED', 'CANCELLED', 'POSTPONED'].includes(m.status);
    return {
        live: matches.filter((m) => isInPlay(m.status)).length,
        late: matches.filter((m) => !isOver(m) && now - (m.kickoff_at?.toMillis?.() ?? now) > RESULT_DELAY),
        top: matches.filter((m) => voteCount(m.votes) > 0).sort((a, b) => voteCount(b.votes) - voteCount(a.votes)).slice(0, TOP_SIZE),
    };
};

/** Chiffres réels de la base, lus à l'ouverture du tableau de bord. */
export const useAdminOverview = () => {
    const [overview, setOverview] = useState<AdminOverview | null>(null);
    useEffect(() => {
        let cancelled = false;
        void Promise.all([
            orNull('players', count(collection(db, 'leaderboard'))),
            orNull('predictions', count(collectionGroup(db, 'predictions'))),
            orNull('reports', count(query(publicRef('messages'), where('isReported', '==', true)))),
            orNull('matches', readMatches(Date.now())),
        ]).then(([players, predictions, reportedMessages, matches]) => {
            if (!cancelled) setOverview({ players, predictions, reportedMessages, matches });
        });
        return () => { cancelled = true; };
    }, []);
    return overview;
};
