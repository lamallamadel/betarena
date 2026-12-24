import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';
import type { Draft } from './team';

export const saveLineup = async (gameweekId: string, { formation, captainId, slots }: Draft) => {
    await httpsCallable(functions, 'saveLineup')({
        gameweekId, formation, captainId,
        players: Object.entries(slots).map(([slot, cardId]) => ({ slot: Number(slot), cardId })),
    });
};

const ERROR_KEYS = {
    'functions/failed-precondition': 'fantasy.error.locked',
    'functions/not-found': 'fantasy.error.card',
} as const;

/** Clé de traduction du refus renvoyé par le serveur. */
export const lineupErrorKey = (error: unknown) =>
    ERROR_KEYS[(error as { code?: string }).code as keyof typeof ERROR_KEYS] ?? 'fantasy.error.other';
