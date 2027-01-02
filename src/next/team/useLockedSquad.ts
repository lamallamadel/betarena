import { doc } from 'firebase/firestore';
import { APP_ID, db } from '../../config/firebase';
import { MAIN_COMPETITION } from '../../features/competition/competitions';
import { gameweekWindow } from '../../features/fantasy/gameweekWindow';
import { useGameweeks } from '../../features/fantasy/hooks/useGameweeks';
import { useLineups } from '../../features/fantasy/hooks/useLineups';
import { lockTime } from '../../features/fantasy/transfers';
import type { FantasyTeam } from '../../features/fantasy/types';
import type { Match } from '../../features/match/types';
import { useLiveDoc } from '../../hooks/useLiveDoc';
import type { Squad } from './estimate';

/** Fantazia ne compte que la Botola Pro. */
export const isFantasyMatch = (match: Match) => match.league_id === MAIN_COMPETITION.id || (!match.league_id && match.competition === MAIN_COMPETITION.name);

/** Mon équipe verrouillée pour la journée de ce match, ou null s'il ne compte pas pour elle. */
export const useLockedSquad = (userId: string, match: Match): Squad | null => {
    const { live } = useGameweeks();
    const lineups = useLineups(userId);
    const key = live?.is_mock ? 'mock' : 'season';
    const team = useLiveDoc<FantasyTeam>(() => doc(db, 'artifacts', APP_ID, 'users', userId, 'fantasy_teams', key), `fantasy_teams/${userId}/${key}`);
    if (!live || !isFantasyMatch(match)) return null;

    const window = gameweekWindow(live.deadline_at);
    const date = match.kickoff_at?.toDate?.();
    if (!date || date < window.start || date >= window.end) return null;
    const saved = lineups?.find(({ gameweek_id }) => gameweek_id === live.id);
    if (saved) return saved.status === 'LOCKED' ? saved : null;
    // Limite passée, mais le serveur n'a pas encore copié l'équipe
    return lineups && team && team.updated_at <= lockTime(live) ? team : null;
};
