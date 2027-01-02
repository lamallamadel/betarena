import { useState } from 'react';
import { useMyPredictions } from '../features/betting/hooks/useMyPredictions';

/** Dernière ouverture des notifications, pour signaler les nouveaux résultats. */
const SEEN_KEY = 'betarena_results_seen';
const MAX_NOTIFICATIONS = 10;

/** Résultats des derniers pronostics, et s'il y en a un que le joueur n'a pas encore vu. */
export const useResultNotifications = (userId: string) => {
    const [seenAt, setSeenAt] = useState(() => Number(localStorage.getItem(SEEN_KEY)) || 0);
    const results = Object.values(useMyPredictions(userId)).flat()
        .filter((p) => p.status !== 'PENDING' && p.resolvedAt)
        .sort((a, b) => b.resolvedAt! - a.resolvedAt!)
        .slice(0, MAX_NOTIFICATIONS);
    const hasNew = results.length > 0 && results[0].resolvedAt! > seenAt;
    const markSeen = () => {
        if (!hasNew) return;
        setSeenAt(results[0].resolvedAt!);
        localStorage.setItem(SEEN_KEY, String(results[0].resolvedAt));
    };
    return { results, hasNew, markSeen };
};
