import React from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PATHS } from '../../routes/paths';
import { TabStrip } from '../ui/TabStrip';

export type GameTab = 'blitz' | 'cards' | 'results';

const TAB_PATHS: Record<GameTab, string> = { blitz: PATHS.blitz, cards: PATHS.inventory, results: PATHS.blitzResults };

/** Rubriques de Blitz. Le marché des cartes s'ouvre depuis « Mes cartes ». */
export const GameTabs: React.FC<{ selected: GameTab }> = ({ selected }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    return (
        <TabStrip
            label={t('blitz.sections')}
            tabs={[{ value: 'blitz', label: t('nav.blitz') }, { value: 'cards', label: t('fantasy.cards') }, { value: 'results', label: t('fantasy.results') }]}
            selected={selected}
            onSelect={(tab) => navigate(TAB_PATHS[tab])}
        />
    );
};
