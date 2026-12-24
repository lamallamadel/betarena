import { useEffect, useState } from 'react';
import {
    collection, doc, endBefore, getCountFromServer, getDocs, limit, limitToLast, orderBy, query, startAfter, where, type Query,
} from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import { useLiveDoc } from '../../../hooks/useLiveDoc';
import type { League } from '../../leagues/types';
import { rankLeague, toRow, type RankingEntry, type RankingRow } from '../ranking';

const TOP_SIZE = 20;
/** Au-delà des premiers : le podium, puis les voisins de l'utilisateur. */
const PODIUM = 3;
const NEIGHBOURS = 2;
/** Limite de Firestore pour une requête `in`. */
const IN_LIMIT = 30;

export interface SeasonRanking {
    top: RankingRow[];
    /** Lignes autour de l'utilisateur quand il n'est pas dans `top`. */
    near: RankingRow[];
    total: number;
    /** Une journée au moins a été comptée. */
    started: boolean;
}

const rankingsRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy_rankings');
const read = async (q: Query) => (await getDocs(q)).docs.map((d) => d.data() as RankingEntry);

const readGeneral = async (season: string, me: RankingEntry | null): Promise<SeasonRanking> => {
    // Même ordre partout : un seul index (season, points, pseudo)
    const ranked = query(rankingsRef(), where('season', '==', season), orderBy('points', 'desc'), orderBy('pseudo', 'asc'));
    const [first, count] = await Promise.all([read(query(ranked, limit(TOP_SIZE))), getCountFromServer(ranked)]);
    const top = first.map((entry, i) => toRow(entry, i + 1));
    const base = { total: count.data().count, started: top.length > 0 };
    if (!me || top.some((row) => row.userId === me.userId)) return { ...base, top, near: [] };

    const position = [me.points, me.pseudo];
    const [before, after, ahead] = await Promise.all([
        read(query(ranked, endBefore(...position), limitToLast(NEIGHBOURS))),
        read(query(ranked, startAfter(...position), limit(NEIGHBOURS))),
        getCountFromServer(query(ranked, endBefore(...position))),
    ]);
    const firstRank = ahead.data().count + 1 - before.length;
    return { ...base, top: top.slice(0, PODIUM), near: [...before, me, ...after].map((entry, i) => toRow(entry, firstRank + i)) };
};

const readLeague = async (season: string, league: League): Promise<SeasonRanking> => {
    const chunks = Array.from({ length: Math.ceil(league.memberIds.length / IN_LIMIT) }, (_, i) => league.memberIds.slice(i * IN_LIMIT, (i + 1) * IN_LIMIT));
    const entries = (await Promise.all(chunks.map((ids) => read(query(rankingsRef(), where('season', '==', season), where('userId', 'in', ids)))))).flat();
    const top = rankLeague(league, entries);
    return { top, near: [], total: top.length, started: top.some((row) => row.byGameweek.size > 0) };
};

/** Classement de la saison, général ou d'une ligue. undefined pendant le chargement, null en cas d'erreur. Relu quand les points de l'utilisateur changent. */
export const useSeasonRanking = (userId: string, season: string | null, league: League | undefined): SeasonRanking | null | undefined => {
    const me = useLiveDoc<RankingEntry>(() => doc(rankingsRef(), `${season}_${userId}`), `fantasy_rankings/${season}_${userId}`);
    const members = league?.memberIds.join();
    const key = `${season}/${league?.id ?? ''}/${members}/${me?.points}/${me?.pseudo}/${Object.keys(me?.gameweeks ?? {}).length}`;
    const [state, setState] = useState<{ key: string; ranking: SeasonRanking | null } | null>(null);
    const ready = season !== null && me !== undefined;

    useEffect(() => {
        if (!ready) return;
        let active = true;
        (league ? readLeague(season, league) : readGeneral(season, me))
            .then((ranking) => active && setState({ key, ranking }))
            .catch((error) => {
                console.error('Error fetching Fantazia ranking:', error);
                if (active) setState({ key, ranking: null });
            });
        return () => { active = false; };
        // `key` décrit tout ce qui change le résultat
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, key]);
    return ready && state?.key === key ? state.ranking : undefined;
};
