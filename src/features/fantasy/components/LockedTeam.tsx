import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import { FixtureLine } from '../../competition/components/FixtureLine';
import { useClubMatches } from '../hooks/useClubMatches';
import type { Gameweek, Lineup } from '../types';
import { Bench } from './Bench';
import { FantasyPitch } from './FantasyPitch';
import { TeamLayout } from './TeamLayout';

/** Équipe figée pendant la journée, avec les matchs de ses joueurs. */
export const LockedTeam: React.FC<{ gameweek: Gameweek; lineup: Lineup }> = ({ gameweek, lineup }) => {
    const { t } = useTranslation();
    const matches = useClubMatches(gameweek.deadline_at, lineup.players.map((p) => p.player.club));
    const playerAt = (slot: number) => lineup.players.find((p) => p.slot === slot);
    return (
        <TeamLayout
            top={<p className="flex min-h-15 items-center justify-between border-b border-line px-4 font-semibold">{t('fantasy.formation')} <bdi dir="ltr" className="font-display text-xl font-bold">{lineup.formation}</bdi></p>}
            pitch={<FantasyPitch formation={lineup.formation} playerAt={playerAt} captainId={lineup.captain_id} />}
            side={<Bench playerAt={playerAt} />}
            panel={
                <>
                    <SectionTitle>{t('fantasy.matches')}</SectionTitle>
                    {matches.length === 0
                        ? <p className="px-4 py-4 text-muted">{t('fantasy.noMatches')}</p>
                        : <ul className="divide-y divide-line border-b border-line">{matches.map((match) => <li key={match.id}><FixtureLine match={match} /></li>)}</ul>}
                </>
            }
        />
    );
};
