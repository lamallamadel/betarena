import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';
import { closedErrorKey } from '../../utils/closedError';
import { arrange, type Draft, type Players } from './team';

export const saveFantasyTeam = async (draft: Draft, players: Players, isMock: boolean) => {
    await httpsCallable(functions, 'saveFantasyTeam')({
        formation: draft.formation, captainId: draft.captainId, isMock,
        players: [...arrange(draft, players).slots].map(([slot, id]) => ({ slot, id })),
    });
};

const ERROR_KEYS = {
    'functions/failed-precondition': 'fantasy.error.budget',
    'functions/not-found': 'fantasy.error.player',
} as const;

/** Clé de traduction du refus renvoyé par le serveur. */
export const teamErrorKey = (error: unknown) =>
    closedErrorKey(error) ?? ERROR_KEYS[(error as { code?: string }).code as keyof typeof ERROR_KEYS] ?? 'fantasy.error.other';
