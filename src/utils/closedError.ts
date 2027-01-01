/** Clé de traduction si le serveur a refusé à cause d'une maintenance ou d'un module en pause (functions/src/flags.ts), sinon null. */
export const closedErrorKey = (error: unknown) => {
    const reason = (error as { details?: { reason?: string } } | null)?.details?.reason;
    if (reason === 'maintenance') return 'closed.maintenanceError';
    if (reason === 'module_closed') return 'closed.moduleError';
    return null;
};
