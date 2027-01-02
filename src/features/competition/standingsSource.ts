import { collection, type QuerySnapshot } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import { isMockEnvironment } from '../../utils/seedMockMatches';
import type { LeagueStandings } from './types';

export const standingsRef = () => collection(db, 'artifacts', APP_ID, 'public', 'data', 'standings');

/** Un classement par compétition. En dev, celui de test passe avant le vrai ; ailleurs il est ignoré. */
export const readStandings = (snapshot: QuerySnapshot): LeagueStandings[] => {
    const byLeague = new Map<number, LeagueStandings>();
    snapshot.forEach((docSnap) => {
        const data = docSnap.data() as LeagueStandings;
        if (data.is_mock && !isMockEnvironment()) return;
        if (data.is_mock || !byLeague.has(data.league_id)) byLeague.set(data.league_id, data);
    });
    return [...byLeague.values()];
};

/** API-Football nomme une saison par son année de début ; elle change en juillet. */
const currentSeason = (now = new Date()) => (now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1);

/** Un classement d'une saison passée (ou sans saison) n'est plus affiché. */
export const isCurrentSeason = (data: LeagueStandings) => data.season >= currentSeason();
