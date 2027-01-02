import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';
import { closedErrorKey } from '../../utils/closedError';
import type { BlitzTournament, DraftCard, PlayerPosition } from '../../types/types';

/** Formation unique (RG-N04), vérifiée aussi par functions/src/blitz.ts. x et y : place sur le terrain, en %. */
export const BLITZ_PLACES: { position: PlayerPosition; x: number; y: number }[] = [
    { position: 'GK', x: 50, y: 86 },
    { position: 'DEF', x: 50, y: 64 },
    { position: 'MID', x: 26, y: 42 },
    { position: 'MID', x: 74, y: 42 },
    { position: 'FWD', x: 50, y: 17 },
];
export const placesFor = (position: PlayerPosition) => BLITZ_PLACES.filter((p) => p.position === position).length;

/** Joueur de chaque place, dans l'ordre de BLITZ_PLACES ; undefined pour une place libre. */
export const arrange = (lineup: DraftCard[]): (DraftCard | undefined)[] => {
    const left = [...lineup];
    return BLITZ_PLACES.map(({ position }) => {
        const index = left.findIndex((card) => card.player.position === position);
        return index < 0 ? undefined : left.splice(index, 1)[0];
    });
};

export type BlitzPhase = 'open' | 'live' | 'done';

/** Au départ, le tournoi est en cours même si son statut n'a pas encore changé. */
export const phaseOf = ({ status, start_time }: BlitzTournament, now: number): BlitzPhase =>
    status === 'COMPLETED' ? 'done' : status === 'OPEN' && start_time > now ? 'open' : 'live';

export const joinBlitz = async (tournamentId: string) => { await httpsCallable(functions, 'joinBlitz')({ tournamentId }); };
export const submitBlitzLineup = async (tournamentId: string, playerIds: string[]) => {
    await httpsCallable(functions, 'submitBlitzLineup')({ tournamentId, playerIds });
};

const ERROR_KEYS = {
    'functions/failed-precondition': 'blitz.error.closed',
    'functions/out-of-range': 'purchase.notEnough',
    'functions/already-exists': 'blitz.error.joined',
} as const;

/** Clé de traduction du refus renvoyé par le serveur. */
export const blitzErrorKey = (error: unknown) =>
    closedErrorKey(error) ?? ERROR_KEYS[(error as { code?: string }).code as keyof typeof ERROR_KEYS] ?? 'blitz.error.other';
