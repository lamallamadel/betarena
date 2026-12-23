import React, { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PATHS } from '../../routes/paths';
import type { FormResult, StandingZone, TeamStanding } from '../../features/competition/types';
import { TeamLogo } from '../ui/TeamLogo';
import { FormIndicator } from './FormIndicator';

interface StandingsTableProps {
    standings: TeamStanding[];
    /** Colonne latérale : rang, équipe, joués et points seulement. */
    compact?: boolean;
    /** Équipe à mettre en avant. */
    highlightTeamId?: number;
}

const VIEWS = ['total', 'home', 'away', 'form'] as const;
type View = typeof VIEWS[number];

const ZONES: Exclude<StandingZone, 'NONE'>[] = ['CHAMPIONS_LEAGUE', 'EUROPA', 'CONFERENCE', 'RELEGATION'];
const ZONE_COLORS: Record<StandingZone, { text: string; bar: string }> = {
    CHAMPIONS_LEAGUE: { text: 'text-accent', bar: 'bg-accent' },
    EUROPA: { text: 'text-gold', bar: 'bg-gold' },
    CONFERENCE: { text: 'text-ink', bar: 'bg-ink' },
    RELEGATION: { text: 'text-live', bar: 'bg-live' },
    NONE: { text: 'text-muted', bar: '' },
};

/** Domicile ou extérieur : classement recalculé. Le général garde l'ordre du fournisseur (RG-I01). */
const sideTable = (standings: TeamStanding[], side: 'home' | 'away'): TeamStanding[] => standings
    .flatMap((row) => {
        const record = row[side];
        return record ? [{
            ...row, ...record, zone: 'NONE' as const,
            points: record.won * 3 + record.drawn, goal_diff: record.goals_for - record.goals_against,
        }] : [];
    })
    .sort((a, b) => b.points - a.points || b.goal_diff - a.goal_diff || b.goals_for - a.goals_for || a.rank - b.rank)
    .map((row, i) => ({ ...row, rank: i + 1 }));

export const StandingsTable: React.FC<StandingsTableProps> = ({ standings, compact = false, highlightTeamId }) => {
    const { t } = useTranslation();
    const [view, setView] = useState<View>('total');
    const hasSides = standings.some((row) => row.home && row.away);
    const views = VIEWS.filter((v) => hasSides || v === 'total' || v === 'form');
    const rows = view === 'home' || view === 'away' ? sideTable(standings, view) : standings;
    const zones = ZONES.filter((zone) => rows.some((row) => row.zone === zone));

    const full = !compact && view !== 'form';
    const th = 'px-1.5 py-3 text-center text-sm font-semibold text-muted sm:px-2';
    const td = 'px-1.5 py-2 text-center text-muted tabular-nums sm:px-2';
    const wide = 'max-md:hidden';
    const signed = (n: number) => <bdi dir="ltr">{n > 0 ? `+${n}` : n < 0 ? `−${-n}` : 0}</bdi>;
    const head = (key: 'played' | 'won' | 'drawn' | 'lost' | 'goals' | 'diff' | 'points' | 'form', className = '') => (
        <th scope="col" className={`${th} ${className}`}>
            <span aria-hidden="true">{t(`standings.short.${key}`)}</span>
            <span className="sr-only">{t(`standings.long.${key}`)}</span>
        </th>
    );

    return (
        <div>
            {!compact && (
                <div role="group" aria-label={t('standings.views')} className="flex border-b border-line">
                    {views.map((value) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={view === value}
                            onClick={() => setView(value)}
                            className={`min-h-12 px-3 font-display text-lg font-bold sm:px-4 ${view === value ? 'text-ink shadow-[inset_0_-4px_0_var(--accent)]' : 'text-muted hover:text-ink'}`}
                        >
                            {t(`standings.view.${value}`)}
                        </button>
                    ))}
                </div>
            )}

            <table className="w-full">
                <thead>
                    <tr className="border-b border-line">
                        <th scope="col" className={`${th} w-12 ps-4! text-start!`}>#</th>
                        <th scope="col" className={`${th} text-start!`}>{t('standings.team')}</th>
                        {view !== 'form' && head('played')}
                        {full && head('won', wide)}
                        {full && head('drawn', wide)}
                        {full && head('lost', wide)}
                        {full && head('goals', wide)}
                        {full && head('diff')}
                        {!compact && view === 'form' && head('form')}
                        {!compact && view === 'total' && head('form', 'max-lg:hidden')}
                        {head('points', 'pe-4!')}
                    </tr>
                </thead>
                <tbody className="divide-y divide-line">
                    {rows.map((row) => {
                        const zone = row.zone ?? 'NONE';
                        const form = [...(row.form ?? '')].filter((c): c is FormResult => c === 'W' || c === 'D' || c === 'L');
                        return (
                            <tr key={row.team_id} aria-current={row.team_id === highlightTeamId || undefined} className={row.team_id === highlightTeamId ? 'bg-highlight' : 'hover:bg-surface-2'}>
                                <td className={`relative ps-4 font-display text-lg font-bold tabular-nums ${ZONE_COLORS[zone].text}`}>
                                    {zone !== 'NONE' && <span aria-hidden="true" className={`absolute inset-y-1 start-0 w-1 ${ZONE_COLORS[zone].bar}`} />}
                                    {row.rank}
                                    {zone !== 'NONE' && <span className="sr-only"> ({t(`standings.zone.${zone}`)})</span>}
                                </td>
                                <th scope="row" className="w-full max-w-0 px-1.5 text-start font-semibold sm:px-2">
                                    <Link to={PATHS.team(row.team_id)} className="flex min-h-12 items-center gap-2.5 hover:underline">
                                        <span className="grid w-6 shrink-0 place-items-center"><TeamLogo src={row.team_logo} size="sm" /></span>
                                        <bdi className="truncate">{row.team}</bdi>
                                    </Link>
                                </th>
                                {view !== 'form' && <td className={td}>{row.played}</td>}
                                {full && <td className={`${td} ${wide}`}>{row.won}</td>}
                                {full && <td className={`${td} ${wide}`}>{row.drawn}</td>}
                                {full && <td className={`${td} ${wide}`}>{row.lost}</td>}
                                {full && <td className={`${td} ${wide}`}><bdi dir="ltr">{row.goals_for}:{row.goals_against}</bdi></td>}
                                {full && <td className={td}>{signed(row.goal_diff)}</td>}
                                {!compact && (view === 'form' || view === 'total') && (
                                    <td className={`${td} ${view === 'total' ? 'max-lg:hidden' : ''}`}>{form.length > 0 ? <FormIndicator results={form} /> : '–'}</td>
                                )}
                                <td className="px-1.5 pe-4! text-center font-display text-xl font-extrabold tabular-nums sm:px-2">{row.points}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {!compact && zones.length > 0 && (
                <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-4 py-3 text-sm text-muted">
                    {zones.map((zone) => (
                        <li key={zone} className="flex items-center gap-2"><span aria-hidden="true" className={`size-3 ${ZONE_COLORS[zone].bar}`} />{t(`standings.zone.${zone}`)}</li>
                    ))}
                </ul>
            )}
        </div>
    );
};
