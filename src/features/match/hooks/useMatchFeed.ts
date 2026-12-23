import { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import type { Match, DataStaleness } from '../../../types/types';
import { isMockEnvironment } from '../../../utils/seedMockMatches';

const calculateStaleness = (matches: Match[]): DataStaleness => {
    if (matches.length === 0) {
        return {
            isFresh: true,
            severity: 'ok',
        };
    }

    // Find most recent update timestamp
    const mostRecentUpdate = matches.reduce((latest, match) => {
        const updateTime = match.updated_at?.toMillis?.() || 0;
        return Math.max(latest, updateTime);
    }, 0);

    if (!mostRecentUpdate) {
        return {
            isFresh: false,
            severity: 'critical',
            message: 'Aucune donnée disponible',
        };
    }

    const now = Date.now();
    const minutesSinceUpdate = (now - mostRecentUpdate) / 60000;

    // Check if there are live matches
    const hasLiveMatches = matches.some(m => 
        ['LIVE', 'LIVE_1ST_HALF', 'LIVE_2ND_HALF', 'HALF_TIME'].includes(m.status || '')
    );

    if (hasLiveMatches) {
        // Live matches should update every 1-2 minutes
        if (minutesSinceUpdate < 3) {
            return { isFresh: true, severity: 'ok', lastUpdate: mostRecentUpdate };
        } else if (minutesSinceUpdate < 5) {
            return {
                isFresh: false,
                severity: 'warning',
                lastUpdate: mostRecentUpdate,
                minutesSinceUpdate,
                message: 'Données en direct légèrement retardées',
            };
        } else if (minutesSinceUpdate < 15) {
            return {
                isFresh: false,
                severity: 'stale',
                lastUpdate: mostRecentUpdate,
                minutesSinceUpdate,
                message: 'Données en direct retardées',
            };
        } else {
            return {
                isFresh: false,
                severity: 'critical',
                lastUpdate: mostRecentUpdate,
                minutesSinceUpdate,
                message: 'Connexion API perdue - Affichage des dernières données',
            };
        }
    } else {
        // Pre-match or finished matches can be older
        if (minutesSinceUpdate < 60) {
            return { isFresh: true, severity: 'ok', lastUpdate: mostRecentUpdate };
        } else if (minutesSinceUpdate < 180) {
            return {
                isFresh: false,
                severity: 'warning',
                lastUpdate: mostRecentUpdate,
                minutesSinceUpdate,
                message: 'Données partiellement à jour',
            };
        } else {
            return {
                isFresh: false,
                severity: 'stale',
                lastUpdate: mostRecentUpdate,
                minutesSinceUpdate,
                message: 'Données potentiellement obsolètes',
            };
        }
    }
};

const NO_MATCHES: Match[] = [];

export const useMatchFeed = (dateStr: string) => {
    // Le jour est gardé avec les matchs : pendant un changement de jour, on n'affiche
    // pas ceux du jour précédent.
    const [feed, setFeed] = useState<{ day: string; matches: Match[] } | null>(null);
    const loading = feed?.day !== dateStr;
    const matches = loading ? NO_MATCHES : feed.matches;

    useEffect(() => {
        // Query matches for the given date (formatted as ISO string or date string)
        // Note: Our syncFixtures saves kickoff_at as a Timestamp

        // dateStr est un jour local YYYY-MM-DD : bornes en heure locale (sans 'Z')
        const startOfDay = new Date(`${dateStr}T00:00:00`);
        const endOfDay = new Date(`${dateStr}T23:59:59.999`);
        const showMocks = isMockEnvironment();

        const matchesRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'matches');
        const q = query(
            matchesRef,
            where('kickoff_at', '>=', startOfDay),
            where('kickoff_at', '<=', endOfDay),
            orderBy('kickoff_at', 'asc')
        );

        const unsub = onSnapshot(q, (snapshot) => {
            const matchList: Match[] = [];
            snapshot.forEach((docSnap) => {
                const data = docSnap.data();
                // Matchs de test : visibles uniquement en dev (même Firestore pour tous les environnements)
                if (data.is_mock && !showMocks) return;
                matchList.push({ id: docSnap.id, ...data } as Match);
            });
            setFeed({ day: dateStr, matches: matchList });
        }, (error) => {
            console.error('Error fetching matches:', error);
            setFeed({ day: dateStr, matches: [] });
        });

        return () => unsub();
    }, [dateStr]);

    const staleness = useMemo(() => calculateStaleness(matches), [matches]);

    return { matches, loading, staleness };
};
