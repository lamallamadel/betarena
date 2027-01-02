import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { FixtureLine } from '../../features/competition/components/FixtureLine';
import { PointRows } from '../../features/fantasy/components/PointRows';
import { useSeasonRanking } from '../../features/fantasy/hooks/useSeasonRanking';
import { rankingGap, seasonOf } from '../../features/fantasy/ranking';
import type { Gameweek, Lineup } from '../../features/fantasy/types';
import type { Match } from '../../features/match';
import { PATHS } from '../../routes/paths';
import { Card } from '../ui/Card';
import { playersIn, shortList } from './hub';

const MORE = 'flex min-h-12 items-center justify-between gap-3 border-t border-line px-4 font-semibold hover:bg-surface-2';
const Chevron: React.FC = () => <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />;

/** Sans l'initiale ni le prénom, plusieurs noms tiennent sur une ligne. */
const surname = (name: string) => name.replace(/^\S+\s+/, '');

/** Matchs de la journée où jouent des joueurs de l'équipe, avec leurs noms. */
export const PlayerMatchesCard: React.FC<{ matches: Match[]; players: { name: string; club: string }[] }> = ({ matches, players }) => {
    const { t } = useTranslation();
    return (
        <Card title={t('fantasy.matches')}>
            {matches.length === 0
                ? <p className="px-4 pb-3 text-muted">{t('fantasy.noMatches')}</p>
                : (
                    <ul className="divide-y divide-line">
                        {matches.map((match) => {
                            const { names, others } = shortList(playersIn(match, players).map(surname));
                            return (
                                <li key={match.id}>
                                    <FixtureLine match={match} />
                                    <p className="truncate px-4 pb-2 text-sm text-muted">
                                        {names.map((name, i) => <React.Fragment key={name + i}>{i > 0 && t('fantasy.listSeparator')}<bdi>{name}</bdi></React.Fragment>)}
                                        {others > 0 && <> <bdi dir="ltr">+{others}</bdi></>}
                                    </p>
                                </li>
                            );
                        })}
                    </ul>
                )}
        </Card>
    );
};

/** Place du joueur au classement général de la saison, et l'écart avec son voisin. */
export const SeasonRankCard: React.FC<{ userId: string; reference?: Gameweek }> = ({ userId, reference }) => {
    const { t } = useTranslation();
    const ranking = useSeasonRanking(userId, reference ? seasonOf(reference) : null, undefined);
    // Pendant le chargement ou sans réseau, la carte ne s'affiche pas : le classement a sa page
    if (!ranking) return null;
    const rows = [...ranking.top, ...ranking.near];
    const me = rows.find((row) => row.userId === userId);
    const at = (rank: number) => rows.find((row) => row.rank === rank);
    return (
        <Card title={t('fantasy.rankingTitle')}>
            <div className="px-4 pb-3">
                {me && (
                    <p className="flex items-baseline gap-2">
                        <strong className="font-display text-4xl leading-none font-extrabold tabular-nums">{t(me.rank === 1 ? 'fantasy.rankFirst' : 'fantasy.rankNth', { rank: me.rank })}</strong>
                        <span className="text-muted">{t('fantasy.rankOf', { value: ranking.total })}</span>
                    </p>
                )}
                <p className={me ? 'pt-1 text-sm font-semibold' : 'text-muted'}>{me ? rankingGap(t, me, at(me.rank - 1), at(me.rank + 1)) ?? t('league.alone') : t('fantasy.notRanked')}</p>
            </div>
            <Link to={PATHS.fantasyRanking} className={MORE}>{t('myTeam.seeRanking')}<Chevron /></Link>
        </Card>
    );
};

/** Les joueurs qui ont le plus rapporté à la dernière journée comptée. */
export const PointsDetailCard: React.FC<{ last: Lineup }> = ({ last }) => {
    const { t } = useTranslation();
    return (
        <Card title={t('fantasy.detail')} aside={t('fantasy.gameweek', { number: last.gameweek_number })}>
            <PointRows lineup={last} limit={4} className="divide-y divide-line" />
            <Link to={PATHS.fantasyResults} className={MORE}>{t('fantasy.seeResults')}<Chevron /></Link>
        </Card>
    );
};
