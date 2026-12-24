/** Règles des transferts (sauf la réserve, calculée par `freeze` dans fantasy.ts), à garder identiques dans src/features/fantasy/transfers.ts. */
export const MAX_FREE_TRANSFERS = 5;
export const TRANSFER_COST = 4;

/**
 * Compare l'équipe à celle du dernier verrouillage : un joueur repris n'est donc pas un transfert.
 * Remplacer un joueur qui a quitté le championnat est toujours gratuit.
 */
export const countTransfers = (base: string[], ids: string[], free: number, isGone: (id: string) => boolean) => {
    const out = base.filter((id) => !ids.includes(id));
    const counted = out.filter((id) => !isGone(id)).length;
    return { made: out.length, cost: Math.max(0, counted - free) * TRANSFER_COST, left: Math.max(0, free - counted) };
};
