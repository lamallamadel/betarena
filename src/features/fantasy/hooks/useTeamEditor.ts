import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { PATHS } from '../../../routes/paths';
import { teamErrorKey } from '../fantasyActions';
import { WIDE } from '../layout';
import { formatPrice } from '../prices';
import { arrange, SQUAD_SIZE, STARTERS, swapPlayers } from '../team';
import type { PitchHandlers } from '../types';
import type { FantasyTeamState } from './useFantasyTeam';

/**
 * Ce que fait l'écran de composition, quel que soit son habillage : places du terrain et du banc,
 * ouverture d'un joueur, recherche d'un poste libre, message d'état et enregistrement.
 */
export const useTeamEditor = (state: FantasyTeamState, showToast: (message: string, type?: 'success' | 'error') => void) => {
    const { t } = useTranslation();
    const isWide = useMediaQuery(WIDE);
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [openId, setOpenId] = useState<string | null>(null);
    const { players, draft, setDraft, rest, hasPendingTransfers } = state;
    const { slots, holes } = arrange(draft, players);

    const playerAt = (slot: number) => {
        const player = players.get(slots.get(slot) ?? '');
        return player && { slot, player };
    };
    const handlers: PitchHandlers = {
        onOpen: setOpenId,
        onAdd: (position) => {
            // Sur grand écran, le marché est à côté du terrain : on y filtre le poste sans changer de page
            if (!isWide) return void navigate(`${PATHS.fantasyMarket}?poste=${position}`);
            const next = new URLSearchParams(params);
            next.set('poste', position);
            setParams(next, { replace: true, preventScrollReset: true });
        },
    };
    const benchHandlers = {
        ...handlers,
        holeAt: (slot: number) => holes.get(slot),
        onSwap: (a: string, b: string) => setDraft(swapPlayers(draft, a, b, players)),
    };
    const save = async () => {
        try {
            await state.save();
            showToast(t('fantasy.saved'));
        } catch (error) {
            console.error('Save team error:', error);
            showToast(t(teamErrorKey(error)), 'error');
        }
    };

    const missing = SQUAD_SIZE - draft.ids.length;
    const missingStarters = [...holes.keys()].filter((slot) => slot <= STARTERS).length;
    const message = missing > 0
        ? t('fantasy.missing', { list: [
            missingStarters > 0 && t('fantasy.missingStarters', { count: missingStarters }),
            missing > missingStarters && t('fantasy.missingBench', { count: missing - missingStarters }),
        ].filter(Boolean).join(t('fantasy.and')) })
        : rest < 0 ? t('fantasy.overBudget', { value: formatPrice(-rest) })
            : draft.captainId === null ? t('fantasy.chooseCaptain') : hasPendingTransfers ? t('fantasy.pendingTransfers') : '';

    return { isWide, playerAt, handlers, benchHandlers, save, missing, message, openId, setOpenId };
};
