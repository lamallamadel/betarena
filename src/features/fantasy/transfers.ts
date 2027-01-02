import { POSITIONS, refusalOf, type Draft, type Players, type Refusal } from './team';
import type { FantasyPlayer, FantasyTeam, Gameweek } from './types';

/** Mêmes règles que le serveur (functions/src/fantasyTransfers.ts). */
export const MAX_FREE_TRANSFERS = 5;
export const TRANSFER_COST = 4;

type TeamPlayers = FantasyTeam['players'];

const countTransfers = (base: string[], ids: string[], free: number, isGone: (id: string) => boolean) => {
    const counted = base.filter((id) => !ids.includes(id) && !isGone(id)).length;
    return { cost: Math.max(0, counted - free) * TRANSFER_COST, left: Math.max(0, free - counted) };
};

/** Moment où les équipes d'une journée se figent, comme `lockTime` sur le serveur. */
export const lockTime = ({ deadline_at: deadline, locked_at: lockedAt }: Gameweek) =>
    Math.min(deadline, (typeof lockedAt === 'object' ? lockedAt?.toMillis() : lockedAt) ?? Infinity);

/** Un joueur retiré du marché ou absent de la liste a quitté le championnat. */
export const isGoneFrom = (players: Record<string, { retired?: boolean }> | undefined) => (id: string) => players?.[id]?.retired ?? !players?.[id];

const idsOf = (players: TeamPlayers) => players.map((p) => p.player.id);

/**
 * Équipe de départ, transferts gratuits (5 pendant une trêve) et réserve, que la trêve ne touche pas, de la prochaine journée ; null avant la première journée de l'utilisateur.
 * Entre l'heure limite et le passage du serveur, on calcule ici ce qu'il va enregistrer.
 */
export const currentTransfers = (team: FantasyTeam | null | undefined, live: Gameweek | undefined, next: Gameweek | undefined, isGone: (id: string) => boolean) => {
    if (!team) return null;
    let { transfers } = team;
    const isLocked = live && team.updated_at <= lockTime(live);
    if (isLocked && transfers?.gameweek_id !== live.id) {
        // Ni une trêve ni un Joker ne touchent à la réserve
        const keepsReserve = live.refill || team.joker?.week === live.id;
        const left = transfers && countTransfers(idsOf(transfers.base), idsOf(team.players), live.refill ? MAX_FREE_TRANSFERS : transfers.free, isGone).left;
        transfers = { gameweek_id: live.id, free: Math.min(MAX_FREE_TRANSFERS, (keepsReserve ? transfers?.free ?? 0 : left ?? 0) + 1), base: team.players };
    }
    return transfers ? { base: transfers.base, free: next?.refill ? MAX_FREE_TRANSFERS : transfers.free, reserve: transfers.free } : null;
};

export interface Transfer {
    out: FantasyPlayer;
    in: FantasyPlayer;
    /** Le joueur sortant a quitté le championnat. */
    isGone: boolean;
    cost: number;
}

/** Transferts entre l'équipe de départ et celle en préparation, avec leur coût. */
export const transfersOf = (baseIds: string[], free: number, draft: Draft, players: Players, isGone: (id: string) => boolean) => {
    const pairs = POSITIONS.flatMap((position) => {
        const at = (ids: string[], others: string[]) => ids.filter((id) => !others.includes(id)).flatMap((id) => players.get(id) ?? []).filter((p) => p.position === position);
        const entering = at(draft.ids, baseIds);
        return at(baseIds, draft.ids).flatMap((out, i) => (entering[i] ? [{ out, in: entering[i], isGone: isGone(out.id) }] : []));
    }).sort((a, b) => Number(b.isGone) - Number(a.isGone));
    const exempt = pairs.filter((p) => p.isGone).length;
    return {
        list: pairs.map((pair, i): Transfer => ({ ...pair, cost: i < exempt + free ? 0 : TRANSFER_COST })),
        ...countTransfers(baseIds, draft.ids, free, isGone),
    };
};

/** Remplace un joueur à la même place. Le brassard passe à celui qui entre. */
export const replacePlayer = (draft: Draft, outId: string, inId: string): Draft => ({
    ...draft,
    ids: draft.ids.map((id) => (id === outId ? inId : id)),
    captainId: draft.captainId === outId ? inId : draft.captainId,
});

/** Pourquoi `player` ne peut pas prendre la place de `outId`. */
export const replaceRefusal = (draft: Draft, outId: string, player: FantasyPlayer, players: Players) =>
    refusalOf({ ...draft, ids: draft.ids.filter((id) => id !== outId) }, player, players);

/** Pourquoi ce joueur ne peut remplacer personne ; null si un échange au moins est possible. */
export const entryRefusal = (draft: Draft, player: FantasyPlayer, players: Players): Refusal | null => {
    const refusals = draft.ids.filter((id) => players.get(id)?.position === player.position).map((id) => replaceRefusal(draft, id, player, players));
    if (refusals.length === 0 || refusals.includes(null)) return null;
    const budget = refusals.flatMap((r) => (r?.reason === 'budget' ? [r] : [])).sort((a, b) => a.missing - b.missing)[0];
    return budget ?? refusals[0];
};
