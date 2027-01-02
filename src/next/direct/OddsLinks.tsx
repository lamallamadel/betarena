import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CHOICES, multiplierOf } from '../../features/match/status';
import type { Match } from '../../features/match/types';
import { intlLocale } from '../../i18n';
import { PATHS } from '../../routes/paths';

const CHOICE_LABEL = { '1': '1', N: 'N', '2': '2' } as const;

/**
 * Vainqueur, nul ou visiteur, chacun avec ce qu'il rapporte en multiple de la mise.
 * Chaque case ouvre le match avec ce choix, prêt à valider.
 */
export const OddsLinks: React.FC<{ match: Match; selected?: string; wide?: boolean }> = ({ match, selected, wide = false }) => {
    const { t, i18n } = useTranslation();
    const { format } = new Intl.NumberFormat(intlLocale(i18n.language), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (
        <div className={`grid grid-cols-3 ${wide ? 'gap-2' : 'shrink-0 gap-1'}`}>
            {CHOICES.map((choice) => {
                const isMine = choice === selected;
                const odd = format(multiplierOf(match, choice));
                const label = choice === 'N' ? t('match.draw') : t('match.teamWins', { team: choice === '1' ? match.home : match.away });
                return (
                    <Link
                        key={choice}
                        to={`${PATHS.match(match.id)}?choix=${choice}`}
                        aria-label={[label, t('direct.multiplier', { value: odd }), isMine && t('match.myPick')].filter(Boolean).join(', ')}
                        className={`flex min-h-12 flex-col items-center justify-center rounded-lg leading-tight ${wide ? '' : 'w-12 sm:w-14'} ${isMine ? 'bg-accent text-on-accent' : 'bg-surface-2 hover:bg-line'}`}
                    >
                        <span className={`text-xs font-semibold ${isMine ? '' : 'text-muted'}`}>{CHOICE_LABEL[choice]}</span>
                        <bdi dir="ltr" className={`font-display font-bold tabular-nums ${wide ? 'text-lg' : 'text-sm sm:text-base'}`}>× {odd}</bdi>
                    </Link>
                );
            })}
        </div>
    );
};
