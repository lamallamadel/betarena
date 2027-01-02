import { useMemo, useState } from 'react';
import { doc } from 'firebase/firestore';
import { db, APP_ID } from '../../../config/firebase';
import { useLiveDoc } from '../../../hooks/useLiveDoc';
import { useStoredDraft } from '../draftStore';
import { saveFantasyTeam } from '../fantasyActions';
import { BUDGET, draftFromTeam, EMPTY_DRAFT, isSameDraft, keepAvailable, spent, SQUAD_SIZE, type Draft } from '../team';
import { currentTransfers, isGoneFrom, transfersOf } from '../transfers';
import type { FantasyPlayer, FantasyTeam, Gameweek } from '../types';

type Catalogue = { players: Record<string, Partial<Omit<FantasyPlayer, 'id'>> & { retired?: boolean }> };

/** Joueurs du marché, équipe enregistrée et équipe en préparation de l'utilisateur. */
export const useFantasyTeam = (userId: string, { live, next, isMock }: { live?: Gameweek; next?: Gameweek; isMock: boolean }) => {
    const catalogue = useLiveDoc<Catalogue>(
        () => doc(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy', isMock ? 'players_mock' : 'players'), `fantasy/${isMock}`);
    const team = useLiveDoc<FantasyTeam>(
        () => doc(db, 'artifacts', APP_ID, 'users', userId, 'fantasy_teams', isMock ? 'mock' : 'season'), `fantasy_teams/${userId}/${isMock}`);
    const [stored, store] = useStoredDraft(userId, isMock);
    const [saving, setSaving] = useState(false);
    const loading = catalogue === undefined || team === undefined;

    const start = useMemo(() => currentTransfers(team, live, next, isGoneFrom(catalogue?.players)), [team, live, next, catalogue]);
    const { players, market } = useMemo(() => {
        // Un joueur vendu depuis le dernier verrouillage peut revenir à son ancien prix
        const paid = new Map([...(start?.base ?? []), ...(team?.players ?? [])].map((p) => [p.player.id, { ...p.player, price: p.price }]));
        const all = new Map<string, FantasyPlayer>(paid);
        const forSale: FantasyPlayer[] = [];
        Object.entries(catalogue?.players ?? {}).forEach(([id, { name, club, position, price, retired }]) => {
            if (!name || !club || !position || price === undefined) return;
            // Un joueur déjà dans l'équipe garde le prix payé, même corrigé ou retiré du marché depuis
            const owned = paid.get(id);
            if (retired && !owned) return;
            const player = { id, name, club, position, price: owned?.price ?? price };
            all.set(id, player);
            forSale.push(player);
        });
        return { players: all, market: forSale };
    }, [catalogue, team, start]);

    const base = team?.updated_at ?? 0;
    const saved = useMemo(() => (team ? draftFromTeam(team) : null), [team]);
    const draft = useMemo(() => {
        const kept = stored?.base === base ? keepAvailable(stored.draft, players) : null;
        // En saison, un joueur en remplace toujours un autre : une équipe incomplète n'a plus de sens
        return kept && (!start || kept.ids.length === SQUAD_SIZE) ? kept : saved ?? EMPTY_DRAFT;
    }, [stored, base, saved, players, start]);
    const setDraft = (next: Draft) => store({ draft: next, base });

    const save = async () => {
        setSaving(true);
        try {
            // Le brouillon s'efface de lui-même : la nouvelle version de l'équipe ne correspond plus à sa base
            await saveFantasyTeam(draft, players, isMock);
        } finally {
            setSaving(false);
        }
    };

    const rest = BUDGET - spent(draft, players);
    const season = useMemo(() => {
        if (!start) return null;
        const baseIds = start.base.map((p) => p.player.id);
        const changes = transfersOf(baseIds, start.free, draft, players, isGoneFrom(catalogue?.players));
        const active = next && team?.joker?.week === next.id;
        return { free: start.free, reserve: start.reserve, baseCost: start.base.reduce((sum, p) => sum + p.price, 0),
            normal: changes.cost, ...changes, ...(active && { cost: 0, left: start.free, list: changes.list.map(pair => ({ ...pair, cost: 0 })) }) };
    }, [start, draft, players, catalogue, next, team]);
    const isSaved = saved !== null && isSameDraft(draft, saved, players);
    return {
        loading, players, market, team, draft, setDraft, rest, isSaved, saving, save,
        /** Transferts en cours ; null avant la première journée de l'utilisateur, où tout changement est libre. */
        season,
        hasPendingTransfers: season !== null && saved !== null && draft.ids.some((id) => !saved.ids.includes(id)),
        canSave: !isSaved && !saving && draft.ids.length === SQUAD_SIZE && draft.captainId !== null && rest >= 0,
    };
};
export type FantasyTeamState = ReturnType<typeof useFantasyTeam>;
