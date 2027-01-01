import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import { useCoins } from '../../../hooks/useCoins';
import { intlLocale } from '../../../i18n';
import { BLITZ_REWARDS } from '../../../utils/rewards';
import { PATHS } from '../../../routes/paths';
import type { BlitzEntry, BlitzTournament } from '../../../types/types';
import { countdown } from '../../fantasy/countdown';
import { phaseOf, type BlitzPhase } from '../blitz';

interface BlitzListProps {
    tournaments: BlitzTournament[];
    entries: BlitzEntry[];
    now: number;
    phases: BlitzPhase[];
}

/** Tournois groupés : ouverts (le plus proche d'abord), en cours, terminés. */
export const BlitzList: React.FC<BlitzListProps> = ({ tournaments, entries, now, phases }) => {
    const { t, i18n } = useTranslation();
    const coins = useCoins();
    const date = new Intl.DateTimeFormat(intlLocale(i18n.language), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

    const stateOf = (tournament: BlitzTournament, phase: BlitzPhase) => {
        const entry = entries.find((e) => e.tournament_id === tournament.id);
        if (!entry) return phase === 'open' ? t('blitz.state.join') : '';
        if (entry.settled) return t('blitz.state.rank', { rank: entry.rank });
        if (entry.selected_lineup.length === 0) return t(phase === 'open' ? 'blitz.state.compose' : 'blitz.state.noTeam');
        return t('blitz.state.ready');
    };

    return phases.map((phase) => {
        const list = tournaments.filter((tournament) => phaseOf(tournament, now) === phase);
        if (phase === 'open') list.reverse();
        if (list.length === 0) return null;
        return (
            <section key={phase}>
                <SectionTitle>{t(`blitz.phase.${phase}`)}</SectionTitle>
                <ul className="divide-y divide-line border-b border-line">
                    {list.map((tournament) => (
                        <li key={tournament.id}>
                            <Link to={PATHS.blitzTournament(tournament.id)} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-4 hover:bg-surface-2">
                                <span className="min-w-0 grow basis-64">
                                    <span className="block truncate font-display text-2xl font-bold"><bdi>{tournament.name}</bdi></span>
                                    <span className="text-muted">
                                        {phase === 'open' ? t('blitz.startsIn', { delay: countdown(t, tournament.start_time - now) }) : date.format(tournament.start_time)}
                                        {' · '}{t('league.players', { value: tournament.participant_count })}
                                    </span>
                                </span>
                                <span className="basis-32"><span className="block text-sm text-muted">{t('blitz.firstReward')}</span><span className="font-display text-xl font-bold text-gold">{coins(BLITZ_REWARDS[0])}</span></span>
                                <span className="basis-32"><span className="block text-sm text-muted">{t('blitz.fee')}</span><span className="font-display text-xl font-bold">{t('blitz.free')}</span></span>
                                <span className="basis-36 font-semibold text-accent sm:text-end">{stateOf(tournament, phase)}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        );
    });
};
