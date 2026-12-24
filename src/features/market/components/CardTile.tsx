import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Card, CardScarcity } from '../../../types/types';
import { Jersey } from '../../fantasy/components/Jersey';

const SCARCITY_COLORS: Record<CardScarcity, string> = {
    COMMON: 'text-muted', RARE: 'text-[#2a7fd4]', EPIC: 'text-[#a35be0]', LEGENDARY: 'text-gold',
};

/** Grille de cartes à bords collés. */
export const CardGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <ul className="grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{children}</ul>
);

/** Une carte de joueur ; `children` : prix, état ou action. */
export const CardTile: React.FC<{ card: Card; children?: React.ReactNode }> = ({ card, children }) => {
    const { t } = useTranslation();
    const { player, scarcity, serial_number: serial, max_supply: supply } = card;
    return (
        <li className="flex min-w-0 flex-col gap-3 border-e border-b border-line p-4">
            <div className="flex items-center gap-4">
                <Jersey club={player.club} className="size-14" />
                <div className="min-w-0">
                    <p className="truncate font-display text-2xl leading-tight font-bold"><bdi>{player.name}</bdi></p>
                    <p className="truncate text-muted">{t(`fantasy.position.${player.position}`)} · <bdi>{player.club}</bdi></p>
                    <p className="text-sm font-semibold">
                        <span className={SCARCITY_COLORS[scarcity]}>{t(`market.scarcity.${scarcity}`)}</span>
                        <span className="text-muted"> · <bdi dir="ltr">{supply ? `${serial}/${supply}` : serial}</bdi></span>
                    </p>
                </div>
            </div>
            {children && <div className="mt-auto flex min-h-11 flex-wrap items-center justify-between gap-2">{children}</div>}
        </li>
    );
};
