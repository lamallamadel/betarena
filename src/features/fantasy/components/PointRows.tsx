import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Lineup, LineupPlayer, PointReason } from '../types';

const signed = (value: number) => (value < 0 ? `−${-value}` : `${value}`);

/** Joueurs qui ont compté, du plus de points au moins de points ; ceux qui n'ont pas joué à la fin. */
const scoredPlayers = (lineup: Pick<Lineup, 'players'>) => lineup.players.filter((p) => p.state !== 'unused')
    .sort((a, b) => Number(a.state === 'out') - Number(b.state === 'out') || (b.points ?? 0) - (a.points ?? 0) || a.slot - b.slot);

/** Points de chaque joueur d'une journée terminée, avec leur raison. `limit` : seulement les premiers. */
export const PointRows: React.FC<{ lineup: Lineup; limit?: number; className?: string }> = ({ lineup, limit, className = 'divide-y divide-line border-b border-line' }) => {
    const { t } = useTranslation();
    const starter = (slot: number) => lineup.players.find((p) => p.slot === slot);
    const describe = (p: LineupPlayer) => {
        if (p.state === 'out') return t('fantasy.didNotPlay');
        const replaced = p.entered_slot ? starter(p.entered_slot) : undefined;
        const reasons = Object.entries(p.detail ?? {}) as [PointReason, number][];
        return [
            ...(reasons.length ? reasons.map(([reason, value]) => `${t(`fantasy.point.${reason}`)} ${signed(value)}`) : [t('fantasy.noPoints')]),
            reasons.length > 0 && p.player.id === lineup.captain_id && t('fantasy.doubled'),
            replaced && t('fantasy.replaces', { name: replaced.player.name }),
        ].filter(Boolean).join(', ');
    };
    const rows = scoredPlayers(lineup);
    const row = 'flex min-h-15 items-center gap-4 px-4 py-2';
    const figure = 'font-display text-2xl font-extrabold tabular-nums';

    return (
        <ul className={className}>
            {(limit === undefined ? rows : rows.slice(0, limit)).map((p) => (
                <li key={p.player.id} className={row}>
                    <span className="min-w-0 flex-1">
                        <span className="block font-semibold"><bdi>{p.player.name}</bdi></span>
                        <span className="block text-sm text-muted">{describe(p)}</span>
                    </span>
                    <span className={figure}><bdi dir="ltr">{p.state === 'out' ? '–' : signed(p.points ?? 0)}</bdi></span>
                </li>
            ))}
            {Boolean(lineup.transfer_cost) && (
                <li className={row}>
                    <span className="flex-1 font-semibold">{t('fantasy.extraTransfers')}</span>
                    <span className={figure}><bdi dir="ltr">{signed(-lineup.transfer_cost!)}</bdi></span>
                </li>
            )}
        </ul>
    );
};
