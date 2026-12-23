import React from 'react';
import { useTranslation } from 'react-i18next';
import { CHOICES, votePercents } from '../status';
import type { Match } from '../types';

const BAR = { '1': 'bg-accent', N: 'bg-muted', '2': 'bg-live' } as const;

/** Votes 1N2 de la communauté (RG-A04 : % public, jamais les choix des amis). */
export const PredictionTrends: React.FC<{ match: Pick<Match, 'home' | 'away' | 'votes'> }> = ({ match }) => {
    const { t } = useTranslation();
    const percents = votePercents(match.votes);
    if (!percents) return <p className="px-4 py-4 text-muted">{t('match.noVotes')}</p>;

    const labels = { '1': match.home, N: t('match.draw'), '2': match.away };
    return (
        <ul className="space-y-3 px-4 py-5">
            {CHOICES.map((choice) => (
                <li key={choice} className="grid grid-cols-[5.5rem_1fr_3.25rem] items-center gap-3">
                    <bdi className="truncate font-semibold">{labels[choice]}</bdi>
                    <span className="h-3.5 bg-surface-2"><span className={`block h-full ${BAR[choice]}`} style={{ width: `${percents[choice]}%` }} /></span>
                    <bdi dir="ltr" className="text-end font-display text-xl font-bold rtl:text-start">{percents[choice]} %</bdi>
                </li>
            ))}
        </ul>
    );
};
