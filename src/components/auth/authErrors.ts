const KEYS = {
    'auth/unauthorized-domain': 'auth.error.domain',
    'auth/popup-blocked': 'auth.error.popup',
    'auth/operation-not-allowed': 'auth.error.disabled',
    'auth/admin-restricted-operation': 'auth.error.disabled',
    'auth/invalid-credential': 'auth.error.credentials',
    'auth/wrong-password': 'auth.error.credentials',
    'auth/user-not-found': 'auth.error.credentials',
    'auth/user-disabled': 'auth.error.userDisabled',
    'auth/invalid-email': 'auth.error.email',
    'auth/missing-email': 'auth.error.email',
    'auth/email-already-in-use': 'auth.error.emailUsed',
    'auth/credential-already-in-use': 'auth.error.emailUsed',
    'auth/weak-password': 'auth.error.password',
    'auth/password-does-not-meet-requirements': 'auth.error.password',
    'auth/too-many-requests': 'auth.error.tooMany',
    'auth/network-request-failed': 'auth.error.network',
} as const;
const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

/** Message à montrer pour une erreur de connexion ; null si le joueur a fermé la fenêtre Google. */
export const authErrorKey = (error: unknown) => {
    const code = (error as { code?: string }).code ?? '';
    return CANCELLED.includes(code) ? null : KEYS[code as keyof typeof KEYS] ?? 'auth.error.other';
};
