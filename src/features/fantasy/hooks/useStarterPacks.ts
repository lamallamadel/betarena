import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveDoc } from '../../../hooks/useLiveDoc';
import { starterPacksRef } from '../fantasyRefs';
import { checkPack } from '../packs';
import type { Players } from '../team';
import type { StarterPack } from '../types';

export const sortedPacks = (saved: { packs?: Record<string, StarterPack> } | null | undefined) =>
    Object.values(saved?.packs ?? {}).sort((a, b) => a.created_at - b.created_at);

/**
 * Packs proposés, dans la langue de l'utilisateur ; undefined pendant le chargement. Un pack devenu impossible
 * (prix corrigé, joueur retiré) disparaît jusqu'à sa correction. Les journées de test n'en ont pas.
 */
export const useStarterPacks = (players: Players, isMock: boolean) => {
    const isArabic = useTranslation().i18n.language === 'ar';
    const saved = useLiveDoc<{ packs?: Record<string, StarterPack> }>(starterPacksRef, 'fantasy/packs');
    return useMemo(() => {
        if (saved === undefined) return undefined;
        if (isMock) return [];
        return sortedPacks(saved).filter((pack) => pack.published && checkPack(pack.ids, players).isValid)
            .map((pack) => (isArabic ? { ...pack, name: pack.name_ar || pack.name, style: pack.style_ar || pack.style } : pack));
    }, [saved, players, isMock, isArabic]);
};
