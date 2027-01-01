import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';
import { closedErrorKey } from '../../utils/closedError';

export const createLeague = async (name: string) =>
    (await httpsCallable<{ name: string }, { leagueId: string }>(functions, 'createLeague')({ name })).data.leagueId;

export const joinLeague = async (code: string) =>
    (await httpsCallable<{ code: string }, { leagueId: string }>(functions, 'joinLeague')({ code })).data.leagueId;

export const leaveLeague = async (leagueId: string) => {
    await httpsCallable(functions, 'leaveLeague')({ leagueId });
};

const ERROR_KEYS = {
    'functions/not-found': 'league.error.unknownCode',
    'functions/resource-exhausted': 'league.error.full',
    'functions/out-of-range': 'league.error.tooMany',
    'functions/invalid-argument': 'league.error.name',
} as const;

/** Clé de traduction du refus renvoyé par le serveur. */
export const leagueErrorKey = (error: unknown) =>
    closedErrorKey(error) ?? ERROR_KEYS[(error as { code?: string }).code as keyof typeof ERROR_KEYS] ?? 'league.error.other';

export const inviteLink = (code: string) => `${window.location.origin}/ligues?code=${code}`;
