import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PATHS } from '../../../routes/paths';
import type { Prediction } from '../../../types/types';
import type { Match } from '../types';
import { PredictionLabel } from './PredictionLabel';

/** Pronostics du joueur sur les matchs du jour affiché, avec leur résultat. */
interface DayPredictionsProps {
    matches: Match[];
    byMatch: Record<string, Prediction[]>;
    /** Aide affichée tant qu'aucun pronostic n'est donné ; par défaut, celle de l'accueil actuel. */
    emptyText?: string;
}

export const DayPredictions: React.FC<DayPredictionsProps> = ({ matches, byMatch, emptyText }) => {
    const { t } = useTranslation();
    const items = matches.flatMap((match) => (byMatch[match.id] ?? []).map((prediction) => ({ match, prediction })));
    if (items.length === 0) return <p className="px-4 py-4 text-muted">{emptyText ?? t('home.noPredictions')}</p>;
    return (
        <ul className="divide-y divide-line">
            {items.map(({ match, prediction: p }) => (
                <li key={p.id}>
                    <Link to={PATHS.match(match.id)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
                        <span className="min-w-0">
                            <span className="block truncate text-sm text-muted"><bdi>{match.home}</bdi> – <bdi>{match.away}</bdi></span>
                            <span className="font-semibold"><PredictionLabel match={match} prediction={p} /></span>
                        </span>
                        <span className={`font-display text-lg font-bold whitespace-nowrap ${p.status === 'WON' ? 'text-accent' : 'text-muted'}`}>
                            {p.status === 'WON' ? t('match.won', { amount: p.gain ?? 0 })
                                : p.status === 'LOST' ? t('bet.lost')
                                : p.status === 'VOID' ? t('bet.refunded')
                                : t('bet.stakeOf', { amount: p.amount })}
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
};
