import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { PATHS } from '../../../routes/paths';
import { FixtureLine } from '../../competition/components/FixtureLine';
import type { FantasyTeamState } from '../hooks/useFantasyTeam';
import { useClubMatches } from '../hooks/useClubMatches';
import { ACTION, STRIP_HEIGHT, WIDE } from '../layout';
import type { Gameweek, Lineup } from '../types';
import { Bench } from './Bench';
import { BlitzLink } from './BlitzLink';
import { RulesLink } from './RulesLink';
import { BudgetBar, BudgetStrip } from './BudgetBar';
import { FantasyPitch } from './FantasyPitch';
import { TeamHeading } from './TeamHeading';
import { TeamLayout } from './TeamLayout';

interface LockedTeamProps {
    gameweek: Gameweek;
    lineup: Pick<Lineup, 'formation' | 'captain_id' | 'players'>;
    state: FantasyTeamState;
}

/** Équipe figée pendant la journée, avec les matchs de ses joueurs. La suivante se prépare en parallèle. */
export const LockedTeam: React.FC<LockedTeamProps> = ({ gameweek, lineup, state }) => {
    const { t } = useTranslation();
    const isWide = useMediaQuery(WIDE);
    const matches = useClubMatches(gameweek.deadline_at, lineup.players.map((p) => p.player.club));
    const playerAt = (slot: number) => lineup.players.find((p) => p.slot === slot);
    const heading = (
        <TeamHeading title={t('fantasy.locked')} subtitle={t('fantasy.liveGameweek', { number: gameweek.number })} icon={<Lock size={22} aria-hidden="true" className="shrink-0" />}>
            <bdi dir="ltr" className="font-display text-xl font-bold">{lineup.formation}</bdi>
        </TeamHeading>
    );
    const action = <Link to={PATHS.fantasyEdit} className={`${ACTION} grid place-items-center`}>{t('fantasy.prepareNext', { number: gameweek.number + 1 })}</Link>;
    const figures = { rest: state.rest, count: state.draft.ids.length };
    return (
        <>
            {isWide
                ? <BudgetStrip {...figures} start={heading}>{action}</BudgetStrip>
                : <div className="min-h-14 border-b border-line px-4 py-1.5">{heading}</div>}
            <TeamLayout
                stripHeight={STRIP_HEIGHT}
                pitch={<FantasyPitch formation={lineup.formation} playerAt={playerAt} captainId={lineup.captain_id} />}
                side={<Bench playerAt={playerAt} />}
                panel={
                    <>
                        <SectionTitle>{t('fantasy.matches')}</SectionTitle>
                        {matches.length === 0
                            ? <p className="border-b border-line px-4 py-4 text-muted">{t('fantasy.noMatches')}</p>
                            : <ul className="divide-y divide-line border-b border-line">{matches.map((match) => <li key={match.id}><FixtureLine match={match} /></li>)}</ul>}
                    </>
                }
            />
            {!isWide && <><RulesLink /><BlitzLink /><BudgetBar {...figures}>{action}</BudgetBar></>}
        </>
    );
};
