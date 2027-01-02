import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import type { Lineup } from '../types';
import { Bench } from './Bench';
import { FantasyPitch } from './FantasyPitch';
import { PointRows } from './PointRows';
import { TeamLayout } from './TeamLayout';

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

    return (
        <>
            {lineup.joker_applied !== undefined && <p className="p-4 font-bold">{lineup.joker_applied ? t('finish.joker')+' · '+lineup.joker_price+' '+t('fantasy.coins') : t('finish.refused')}</p>}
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
                    <PointRows lineup={lineup} />
                </>
            }
            />
        </>
    );
};
