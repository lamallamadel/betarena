import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Match } from '../types';
import { SoccerPitch } from './SoccerPitch';

/** Compositions : une équipe à la fois sur le terrain, puis ses remplaçants. */
export const MatchLineups: React.FC<{ match: Match }> = ({ match }) => {
    const { t } = useTranslation();
    const [side, setSide] = useState<'home' | 'away'>('home');
    const lineup = match.lineups?.[side];
    if (!match.lineups) return <p className="px-4 py-4 text-muted">{t('match.noLineups')}</p>;

    return (
        <>
            <div role="group" aria-label={t('match.lineups')} className="flex border-b border-line">
                {(['home', 'away'] as const).map((value) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={side === value}
                        onClick={() => setSide(value)}
                        className={`min-h-13 border-e border-line px-5 font-display text-lg font-bold ${side === value ? 'text-ink shadow-[inset_0_-4px_0_var(--ink)]' : 'text-muted hover:text-ink'}`}
                    >
                        <bdi>{match[value]}</bdi>
                    </button>
                ))}
                {lineup?.formation && <span className="ms-auto self-center px-4 font-display text-lg font-bold text-muted"><bdi dir="ltr">{lineup.formation}</bdi></span>}
            </div>
            {!match.lineups.confirmed && <p className="border-b border-line px-4 py-3 text-muted">{t('match.probableLineup')}</p>}
            {lineup?.starters?.length ? <SoccerPitch starters={lineup.starters} isHome={side === 'home'} /> : <p className="px-4 py-4 text-muted">{t('match.noLineups')}</p>}
            {lineup?.bench && lineup.bench.length > 0 && (
                <p className="px-4 py-4"><strong>{t('match.bench')}</strong> <span className="text-muted">{lineup.bench.join(', ')}</span></p>
            )}
        </>
    );
};
