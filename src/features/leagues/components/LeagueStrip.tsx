import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { PATHS } from '../../../routes/paths';
import { gapText } from '../gap';
import { useMyLeagues } from '../hooks/useMyLeagues';
import { rankMembers } from '../ranking';

/** Ma place dans ma ligue la plus peuplée, en haut de l'accueil. */
export const LeagueStrip: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    const { leagues, loading } = useMyLeagues(userId);
    if (loading) return null;

    const league = [...leagues].sort((a, b) => b.memberIds.length - a.memberIds.length)[0];
    const members = league ? rankMembers(league) : [];
    const me = members.find((m) => m.uid === userId);
    return (
        <Link to={league ? PATHS.league(league.id) : PATHS.leagues} className="flex min-h-14 items-center gap-3 border-b border-line bg-surface px-4 py-2 hover:bg-surface-2 lg:px-6">
            {me && members.length > 1 && (
                <span className="min-w-8 text-center font-display text-4xl leading-none font-extrabold tabular-nums">
                    <span className="sr-only">{t('league.rankLabel')} </span>{me.rank}
                </span>
            )}
            <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold"><bdi>{league ? league.name : t('league.stripTitle')}</bdi></span>
                <span className="block truncate text-sm text-muted">{league ? gapText(t, members, userId) : t('league.stripText')}</span>
            </span>
            <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />
        </Link>
    );
};
