import React from 'react';
import { useTranslation } from 'react-i18next';
import { CHOICES, votePercents } from '../../features/match/status';
import type { Match } from '../../features/match/types';
import { intlLocale } from '../../i18n';
import { Card } from '../ui/Card';

const BAR = { '1': 'bg-accent', N: 'bg-muted', '2': 'bg-live' } as const;
const TEXT = { '1': 'text-accent', N: 'text-muted', '2': 'text-live' } as const;

/** Tendance globale : la part de chaque pronostic chez tous les joueurs (RG-A04 : jamais les choix des amis). */
export const TrendCard: React.FC<{ match: Pick<Match, 'home' | 'away' | 'votes'> }> = ({ match }) => {
    const { t, i18n } = useTranslation();
    const percents = votePercents(match.votes);
    const total = (match.votes?.h ?? 0) + (match.votes?.n ?? 0) + (match.votes?.a ?? 0);
    const labels = { '1': match.home, N: t('match.draw'), '2': match.away };
    return (
        <Card title={t('matchScreen.trend')} aside={percents && t('matchScreen.votes', { value: new Intl.NumberFormat(intlLocale(i18n.language)).format(total) })}>
            {percents ? (
                <div className="px-4 pt-1 pb-3">
                    <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
                        {CHOICES.map((choice) => percents[choice] > 0 && <span key={choice} className={BAR[choice]} style={{ width: `${percents[choice]}%` }} />)}
                    </div>
                    <ul className="grid grid-cols-3 gap-2 pt-2 text-sm font-semibold">
                        {CHOICES.map((choice) => (
                            <li key={choice} className={`min-w-0 ${TEXT[choice]} ${choice === 'N' ? 'text-center' : choice === '2' ? 'text-end' : ''}`}>
                                <bdi className="block truncate">{labels[choice]}</bdi>
                                <bdi dir="ltr" className="font-display text-lg font-bold tabular-nums">{percents[choice]} %</bdi>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : <p className="px-4 pb-3 text-muted">{t('match.noVotes')}</p>}
        </Card>
    );
};
