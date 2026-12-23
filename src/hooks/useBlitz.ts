import { useState, useEffect, useCallback } from 'react';
import { doc, collection, onSnapshot, query, where, orderBy, limit } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, APP_ID, functions } from '../config/firebase';
import type { BlitzTournament, BlitzEntry } from '../types/types';

export const useBlitz = (userId: string | undefined) => {
  const [tournaments, setTournaments] = useState<BlitzTournament[]>([]);
  const [myEntry, setMyEntry] = useState<BlitzEntry | null>(null);
  const [leaderboard, setLeaderboard] = useState<BlitzEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch open/live tournaments
  useEffect(() => {
    const q = query(
      collection(db, 'artifacts', APP_ID, 'public', 'data', 'blitz_tournaments'),
      where('status', 'in', ['OPEN', 'LIVE']),
      orderBy('start_time', 'asc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setTournaments(snap.docs.map((d) => ({ id: d.id, ...d.data() } as BlitzTournament)));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, []);

  // Fetch user's current entry
  const fetchMyEntry = useCallback((tournamentId: string) => {
    if (!userId) return () => { };
    const ref = doc(db, 'artifacts', APP_ID, 'users', userId, 'blitz_entries', tournamentId);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        setMyEntry({ id: snap.id, ...snap.data() } as BlitzEntry);
      } else {
        setMyEntry(null);
      }
    });
    return unsub;
  }, [userId]);

  // Fetch leaderboard for a tournament
  const fetchLeaderboard = useCallback((tournamentId: string) => {
    const q = query(
      collection(db, 'artifacts', APP_ID, 'public', 'data', 'blitz_tournaments', tournamentId, 'leaderboard'),
      orderBy('total_score', 'desc'),
      limit(50)
    );
    const unsub = onSnapshot(q, (snap) => {
      setLeaderboard(snap.docs.map((d) => ({ id: d.id, ...d.data() } as BlitzEntry)));
    });
    return unsub;
  }, []);

  // Join tournament (RG-N03) : débit et tirage faits par le serveur (joinBlitz)
  const joinTournament = useCallback(async (tournamentId: string) => {
    if (!userId) throw new Error("Non connecté");
    await httpsCallable(functions, 'joinBlitz')({ tournamentId });
  }, [userId]);

  // Submit lineup (RG-N04) : formation et anti-triche vérifiés par le serveur (submitBlitzLineup)
  const submitLineup = useCallback(async (tournamentId: string, selectedPlayerRefIds: string[]) => {
    if (!userId) throw new Error("Non connecté");
    if (selectedPlayerRefIds.length !== 5) throw new Error("Sélectionnez exactement 5 joueurs");
    await httpsCallable(functions, 'submitBlitzLineup')({ tournamentId, playerIds: selectedPlayerRefIds });
  }, [userId]);

  return {
    tournaments,
    myEntry,
    leaderboard,
    loading,
    joinTournament,
    submitLineup,
    fetchMyEntry,
    fetchLeaderboard,
  };
};
