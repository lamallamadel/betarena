import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoccerPitch } from '../../features/match/components/SoccerPitch';
import type { Match, MatchEvent } from '../../features/match/types';
import { Block } from '../ui/Block';
import { Card } from '../ui/Card';

/** Compositions : une équipe à la fois, les buteurs en jaune, puis le choix de l'équipe et les remplaçants. */
export const LineupsBlock: React.FC<{ match: Match; events: MatchEvent[] }> = ({ match, events }) => {
    const { t } = useTranslation();
    const [side, setSide] = useState<'home' | 'away'>('home');
    const { lineups } = match;
    const lineup = lineups?.[side];
    const scorers = events.flatMap((e) => (e.type === 'GOAL' && !e.is_cancelled && e.team === side && e.player_main ? [e.player_main] : []));
    return (
        <Block title={t('match.lineups')} aside={lineup && <><bdi>{match[side]}</bdi>{lineup.formation && <> · <bdi dir="ltr">{lineup.formation}</bdi></>}</>}>
            {!lineups && <Card><p className="p-4 text-muted">{t('match.noLineups')}</p></Card>}
            {lineups && <>
                {!lineups.confirmed && <p className="px-1 pb-2 text-sm text-muted">{t('match.probableLineup')}</p>}
                {lineup?.starters?.length
                    ? <div className="overflow-clip rounded-xl"><SoccerPitch starters={lineup.starters} isHome={side === 'home'} scorers={scorers} /></div>
                    : <Card><p className="p-4 text-muted">{t('match.noLineups')}</p></Card>}
                <div role="group" aria-label={t('match.lineups')} data-tone="card" className="mt-2 flex rounded-xl border border-line bg-surface p-1 text-ink">
                    {(['home', 'away'] as const).map((value) => (
                        <button key={value} type="button" aria-pressed={side === value} onClick={() => setSide(value)} className={`min-h-11 min-w-0 flex-1 rounded-lg px-2 font-semibold ${side === value ? 'bg-surface-2' : 'text-muted hover:text-ink'}`}>
                            <bdi className="block truncate">{match[value]}</bdi>
                        </button>
                    ))}
                </div>
                {lineup?.bench && lineup.bench.length > 0 && <p className="px-1 pt-2.5 text-sm"><strong>{t('match.bench')}</strong> <span className="text-muted">{lineup.bench.join(', ')}</span></p>}
            </>}
        </Block>
    );
};
