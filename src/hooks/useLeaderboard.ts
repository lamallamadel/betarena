import { useEffect, useState } from 'react';
import { collection, doc, getCountFromServer, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';

/** Entrée publique de `leaderboard/{uid}`, tenue par la fonction onProfileWritten. */
export interface LeaderboardEntry {
    userId: string;
    pseudo: string;
    avatar: string | null;
    level: number;
    totalCoins: number;
    exactScoreCount: number;
}

const TOP_SIZE = 100;
const entriesRef = () => collection(db, 'leaderboard');

/** RG-B05 : pièces décroissantes, puis pseudo par ordre alphabétique. */
const byRank = (a: LeaderboardEntry, b: LeaderboardEntry) => b.totalCoins - a.totalCoins || a.pseudo.localeCompare(b.pseudo);

/** Les 100 premiers joueurs, et la place du joueur connecté même s'il est plus loin. */
export const useLeaderboard = (userId: string) => {
    const [top, setTop] = useState<LeaderboardEntry[] | null>(null);
    const [me, setMe] = useState<LeaderboardEntry | null>(null);
    const [countedRank, setCountedRank] = useState<number | null>(null);

    useEffect(() => onSnapshot(
        query(entriesRef(), orderBy('totalCoins', 'desc'), orderBy('pseudo', 'asc'), limit(TOP_SIZE)),
        (snapshot) => setTop(snapshot.docs.map((d) => ({ ...d.data(), userId: d.id }) as LeaderboardEntry).sort(byRank)),
        (error) => {
            console.error('Error fetching leaderboard:', error);
            setTop([]);
        }
    ), []);

    useEffect(() => onSnapshot(
        doc(entriesRef(), userId),
        (snap) => setMe(snap.data()?.pseudo ? { ...snap.data(), userId } as LeaderboardEntry : null),
        (error) => console.error('Error fetching own rank:', error)
    ), [userId]);

    const topIndex = top?.findIndex((entry) => entry.userId === userId) ?? -1;
    const mustCount = top !== null && topIndex < 0 && me !== null;
    const myCoins = me?.totalCoins;
    const myPseudo = me?.pseudo;
    useEffect(() => {
        if (!mustCount) return;
        let active = true;
        Promise.all([
            getCountFromServer(query(entriesRef(), where('totalCoins', '>', myCoins))),
            getCountFromServer(query(entriesRef(), where('totalCoins', '==', myCoins), where('pseudo', '<', myPseudo))),
        ]).then(([ahead, tied]) => {
            if (active) setCountedRank(ahead.data().count + tied.data().count + 1);
        }).catch((error) => console.error('Error counting rank:', error));
        return () => { active = false; };
    }, [mustCount, myCoins, myPseudo]);

    return { top: top ?? [], loading: top === null, me, myRank: topIndex >= 0 ? topIndex + 1 : mustCount ? countedRank : null };
};
