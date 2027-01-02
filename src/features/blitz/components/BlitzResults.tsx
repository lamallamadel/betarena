import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { SectionTitle } from '../../../components/ui/SectionTitle';
import { useCoins } from '../../../hooks/useCoins';
import { intlLocale } from '../../../i18n';
import { PATHS } from '../../../routes/paths';
import type { BlitzEntry, BlitzTournament } from '../../../types/types';

export interface BlitzResult { tournament: BlitzTournament; entry: BlitzEntry }

/** Mes tournois terminés : rang, points et gain, du plus récent au plus ancien. */
export const BlitzResults: React.FC<{ results: BlitzResult[] }> = ({ results }) => {
    const { t, i18n } = useTranslation();
    const coins = useCoins();
    const date = new Intl.DateTimeFormat(intlLocale(i18n.language), { day: 'numeric', month: 'long' });
    return (
        <section>
            <SectionTitle>{t('blitz.myResults')}</SectionTitle>
            <ul className="divide-y divide-line border-b border-line">
                {results.map(({ tournament, entry }) => (
                    <li key={tournament.id}>
                        <Link to={PATHS.blitzTournament(tournament.id)} className="flex min-h-18 items-center gap-4 px-4 py-2 hover:bg-surface-2">
                            <span className="min-w-10 font-display text-4xl leading-none font-extrabold tabular-nums">
                                <span className="sr-only">{t('league.rankLabel')} </span>{entry.rank}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold"><bdi>{tournament.name}</bdi></span>
                                <span className="block text-sm text-muted">{date.format(tournament.start_time)} · {t('league.players', { value: tournament.participant_count })}</span>
                                {entry.win_amount > 0 && <span className="block text-sm font-semibold text-gold">{t('blitz.won', { amount: coins(entry.win_amount) })}</span>}
                            </span>
                            <span className="shrink-0 font-display text-xl font-bold tabular-nums">{t('fantasy.points', { value: entry.total_score })}</span>
                            <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
};
