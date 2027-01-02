import React from 'react';
import { useTranslation } from 'react-i18next';
import { POSITIONS } from '../../fantasy/team';
import { SCARCITIES, type CardFilter } from '../cardFilter';

interface CardFiltersProps {
    filter: CardFilter;
    onChange: (filter: CardFilter) => void;
    children?: React.ReactNode;
}

export const FILTER_SELECT = 'min-h-11 bg-surface-2 px-3 font-semibold';

/** Poste et rareté ; `children` ajoute un tri. */
export const CardFilters: React.FC<CardFiltersProps> = ({ filter, onChange, children }) => {
    const { t } = useTranslation();
    return (
        <div className="flex flex-wrap gap-2 border-b border-line p-4">
            <select aria-label={t('market.position')} value={filter.position} onChange={(e) => onChange({ ...filter, position: e.target.value as CardFilter['position'] })} className={FILTER_SELECT}>
                <option value="">{t('market.allPositions')}</option>
                {POSITIONS.map((position) => <option key={position} value={position}>{t(`fantasy.position.${position}`)}</option>)}
            </select>
            <select aria-label={t('market.scarcityLabel')} value={filter.scarcity} onChange={(e) => onChange({ ...filter, scarcity: e.target.value as CardFilter['scarcity'] })} className={FILTER_SELECT}>
                <option value="">{t('market.allScarcities')}</option>
                {SCARCITIES.map((scarcity) => <option key={scarcity} value={scarcity}>{t(`market.scarcity.${scarcity}`)}</option>)}
            </select>
            {children}
        </div>
    );
};
