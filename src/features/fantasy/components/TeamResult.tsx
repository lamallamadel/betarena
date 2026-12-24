import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import type { Lineup, LineupPlayer, PointReason } from '../types';
import { Bench } from './Bench';
import { FantasyPitch } from './FantasyPitch';
import { TeamLayout } from './TeamLayout';

const signed = (value: number) => (value < 0 ? `−${-value}` : `${value}`);

interface TeamResultProps {
    /** Journées terminées, de la plus récente à la plus ancienne. */
    lineups: Lineup[];
    lineup: Lineup;
    onSelect: (gameweekId: string) => void;
}

/** Équipe après remplacements, avec les points de chaque joueur. */
export const TeamResult: React.FC<TeamResultProps> = ({ lineups, lineup, onSelect }) => {
    const { t } = useTranslation();
    const starter = (slot: number) => lineup.players.find((p) => p.slot === slot);
    const finalPlayer = (slot: number) => lineup.players.find((p) => p.entered_slot === slot) ?? starter(slot);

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
    const rows = lineup.players.filter((p) => p.state !== 'unused')
        .sort((a, b) => Number(a.state === 'out') - Number(b.state === 'out') || (b.points ?? 0) - (a.points ?? 0) || a.slot - b.slot);

    return (
        <>
            {lineups.length > 1 && (
                <label className="flex min-h-18 items-center justify-between gap-4 border-b border-line px-4 font-semibold">
                    {t('fantasy.chooseGameweek')}
                    <select value={lineup.gameweek_id} onChange={(e) => onSelect(e.target.value)} className="min-h-11 bg-surface-2 px-3 font-display text-xl font-bold">
                        {lineups.map((l) => <option key={l.gameweek_id} value={l.gameweek_id}>{l.gameweek_number}</option>)}
                    </select>
                </label>
            )}
            <TeamLayout
            pitch={<FantasyPitch formation={lineup.formation} playerAt={finalPlayer} captainId={lineup.captain_id} showPoints />}
            side={<Bench playerAt={starter} />}
            panel={
                <>
                    <SectionTitle>{t('fantasy.detail')}</SectionTitle>
                    <ul className="divide-y divide-line border-b border-line">
                        {rows.map((p) => (
                            <li key={p.player.id} className="flex min-h-15 items-center gap-4 px-4 py-2">
                                <span className="min-w-0 flex-1">
                                    <span className="block font-semibold"><bdi>{p.player.name}</bdi></span>
                                    <span className="block text-sm text-muted">{describe(p)}</span>
                                </span>
                                <span className="font-display text-2xl font-extrabold tabular-nums"><bdi dir="ltr">{p.state === 'out' ? '–' : signed(p.points ?? 0)}</bdi></span>
                            </li>
                        ))}
                        {Boolean(lineup.transfer_cost) && (
                            <li className="flex min-h-15 items-center gap-4 px-4 py-2">
                                <span className="flex-1 font-semibold">{t('fantasy.extraTransfers')}</span>
                                <span className="font-display text-2xl font-extrabold tabular-nums"><bdi dir="ltr">{signed(-lineup.transfer_cost!)}</bdi></span>
                            </li>
                        )}
                    </ul>
                </>
            }
            />
        </>
    );
};
