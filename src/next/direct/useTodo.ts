import { doc } from 'firebase/firestore';
import { APP_ID, db } from '../../config/firebase';
import { phaseOf } from '../../features/blitz/blitz';
import { useBlitz } from '../../features/blitz/useBlitz';
import { useGameweeks } from '../../features/fantasy/hooks/useGameweeks';
import type { FantasyTeam } from '../../features/fantasy/types';
import { BONUS_COOLDOWN_MS } from '../../features/shop/shop';
import { useLiveDoc } from '../../hooks/useLiveDoc';
import { useModule } from '../../hooks/useModule';
import { todoItems } from './todo';

/** Ce qu'il reste à faire aujourd'hui, d'après ce que l'app sait du joueur. */
export const useTodo = (userId: string, lastBonusAt: number) => {
    const fantasy = useModule('ultimate_fantazia');
    const blitzModule = useModule('blitz_mode');
    const { now, next, isMock } = useGameweeks();
    const team = useLiveDoc<FantasyTeam>(
        () => doc(db, 'artifacts', APP_ID, 'users', userId, 'fantasy_teams', isMock ? 'mock' : 'season'), `fantasy_teams/${userId}/${isMock}`);
    const { tournaments, entries } = useBlitz(userId);
    // Les tournois arrivent du plus tardif au plus proche : le prochain à commencer est le dernier encore ouvert
    const blitz = blitzModule.isOpen ? (tournaments ?? []).filter((tournament) => phaseOf(tournament, now) === 'open').at(-1) : undefined;
    return todoItems({
        now,
        lastBonusAt,
        bonusCooldownMs: BONUS_COOLDOWN_MS,
        gameweek: fantasy.isOpen ? next : undefined,
        hasTeam: Boolean(team),
        blitz,
        hasBlitzEntry: Boolean(blitz && entries?.some((entry) => entry.tournament_id === blitz.id)),
    });
};
