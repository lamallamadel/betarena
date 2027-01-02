import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Lock } from 'lucide-react';
import { countdown } from '../../features/fantasy/countdown';
import type { Gameweek, Lineup } from '../../features/fantasy/types';
import { useCoins } from '../../hooks/useCoins';
import { PATHS } from '../../routes/paths';
import { Card } from '../ui/Card';

interface PointsCardProps {
    /** Dernière journée terminée : ses points sont ceux que le serveur a comptés. */
    last?: Lineup;
    /** Journée en cours, si l'équipe est figée. */
    locked?: Gameweek;
    next?: Gameweek;
    now: number;
    /** Matchs de tes joueurs qui se jouent en ce moment. */
    liveMatches: number;
}

/**
 * En tête de « Mon équipe » : les points de la dernière journée comptée, et l'état de l'équipe.
 * Pendant une journée, aucun point n'est affiché avant que le serveur ne les ait calculés.
 */
export const PointsCard: React.FC<PointsCardProps> = ({ last, locked, next, now, liveMatches }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    return (
        <Card tone="featured">
            <div className="flex items-center gap-4 px-4 pt-4 pb-3">
                {last && (
                    <p className="shrink-0">
                        <bdi dir="ltr" className="block font-display text-6xl leading-none font-extrabold tabular-nums">{last.score_total ?? 0}</bdi>
                        <span className="block text-sm text-muted">{t('myTeam.pointsUnit')} · {t('fantasy.gameweek', { number: last.gameweek_number })}</span>
                        {Boolean(last.coins_won) && <span className="block text-sm font-semibold text-gold">{t('myTeam.coinsWon', { amount: coins(last.coins_won!) })}</span>}
                    </p>
                )}
                <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-display text-xl leading-tight font-bold">
                        {locked && <Lock size={18} aria-hidden="true" className="shrink-0" />}
                        {t(locked ? 'fantasy.locked' : 'myTeam.editable')}
                    </p>
                    <p className="text-sm text-muted">
                        {locked ? t('fantasy.liveGameweek', { number: locked.number })
                            : next ? t('fantasy.lockIn', { delay: countdown(t, next.deadline_at - now) }) : t('fantasy.noneText')}
                    </p>
                    {locked && liveMatches > 0 && <p className="text-sm font-semibold text-live">{t('myTeam.liveMatches', { value: liveMatches })}</p>}
                </div>
            </div>
            {locked && <p className="px-4 pb-3 text-sm text-muted">{t('myTeam.countedAtEnd')}</p>}
            {!last && !locked && <p className="px-4 pb-3 text-sm text-muted">{t('fantasy.noResultsText')}</p>}
            {/* Sur ordinateur, « Détail des points » est juste en dessous et porte ce lien */}
            {last && (
                <Link to={PATHS.fantasyResults} className="flex min-h-12 items-center justify-between gap-3 border-t border-line px-4 font-semibold hover:bg-surface-2 xl:hidden">
                    {t('fantasy.seeResults')}<ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />
                </Link>
            )}
        </Card>
    );
};
