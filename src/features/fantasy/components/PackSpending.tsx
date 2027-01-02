import React from 'react';
import { useTranslation } from 'react-i18next';
import { lineCost, packCost } from '../packs';
import { formatPrice } from '../prices';
import { BUDGET, POSITIONS, type Players } from '../team';

/** Budget dépensé à chaque poste, puis ce qui reste. Le poste le plus cher ressort. */
export const PackSpending: React.FC<{ ids: string[]; players: Players; className?: string }> = ({ ids, players, className = '' }) => {
    const { t } = useTranslation();
    const spent = POSITIONS.map((position) => ({ label: t(`fantasy.short.${position}`), value: lineCost(ids, players, position) }));
    const top = Math.max(...spent.map((s) => s.value));
    return (
        <span className={`grid grid-cols-5 ${className}`}>
            {[...spent, { label: t('fantasy.left'), value: BUDGET - packCost(ids, players) }].map(({ label, value }, index) => (
                <span key={label} className="flex flex-col">
                    <span className="text-sm text-muted">{label}</span>
                    <bdi dir="ltr" className={`font-display text-xl leading-6 font-extrabold tabular-nums rtl:text-end ${value === top || index === spent.length ? 'text-ink' : 'text-muted'}`}>{formatPrice(value)}</bdi>
                </span>
            ))}
        </span>
    );
};
