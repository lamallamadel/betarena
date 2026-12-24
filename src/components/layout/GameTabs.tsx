import React from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PATHS } from '../../routes/paths';
import { TabStrip } from '../ui/TabStrip';

export type GameTab = 'team' | 'results' | 'cards' | 'market' | 'blitz';

const TAB_PATHS: Record<GameTab, string> = {
    team: PATHS.fantasy,
    results: PATHS.fantasyResults,
    cards: PATHS.inventory,
    market: PATHS.market,
    blitz: PATHS.blitz,
};

/** Onglets communs aux pages de jeu : Fantazia, cartes, marché et Blitz. */
export const GameTabs: React.FC<{ selected: GameTab }> = ({ selected }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    return (
        <TabStrip
            label={t('fantasy.sections')}
            tabs={[
                { value: 'team', label: t('fantasy.team') }, { value: 'results', label: t('fantasy.results') },
                { value: 'cards', label: t('fantasy.cards') }, { value: 'market', label: t('nav.market') },
                { value: 'blitz', label: t('nav.blitz') },
            ]}
            selected={selected}
            onSelect={(tab) => navigate(TAB_PATHS[tab])}
        />
    );
};
