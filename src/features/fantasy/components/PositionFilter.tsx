import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PlayerPosition } from '../../../types/types';
import { POSITIONS, SQUAD, SQUAD_SIZE } from '../team';

interface PositionFilterProps {
    selected: PlayerPosition | null;
    /** Joueurs déjà choisis à un poste. */
    countOf: (position: PlayerPosition) => number;
    onSelect: (position: PlayerPosition | null) => void;
}

/** Filtre par poste qui montre aussi les places prises. Même règle que TabStrip : trait neutre, pas de vert. */
export const PositionFilter: React.FC<PositionFilterProps> = ({ selected, countOf, onSelect }) => {
    const { t } = useTranslation();
    const total = POSITIONS.reduce((sum, position) => sum + countOf(position), 0);
    const tabs = [
        { value: null, label: t('fantasy.allPositions'), figure: `${total}/${SQUAD_SIZE}` },
        ...POSITIONS.map((p) => ({ value: p, label: t(`fantasy.short.${p}`), figure: `${countOf(p)}/${SQUAD[p]}` })),
    ];
    return (
        <div role="group" aria-label={t('market.position')} className="grid grid-cols-5 border-b border-line">
            {tabs.map(({ value, label, figure }) => (
                <button
                    key={value ?? 'ALL'} type="button" aria-pressed={value === selected} onClick={() => onSelect(value)}
                    className={`flex min-h-13 flex-col items-center justify-center border-e border-line last:border-e-0 ${value === selected ? 'text-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'text-muted hover:bg-surface-2 hover:text-ink'}`}
                >
                    <span className="font-display text-lg leading-5 font-bold">{label}</span>
                    <bdi dir="ltr" className="text-sm leading-4 tabular-nums">{figure}</bdi>
                </button>
            ))}
        </div>
    );
};
