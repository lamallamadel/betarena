import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { InvitePanel } from '../../features/leagues/components/InvitePanel';
import { gapText } from '../../features/leagues/gap';
import { useMyLeagues } from '../../features/leagues/hooks/useMyLeagues';
import { rankMembers } from '../../features/leagues/ranking';
import { PATHS } from '../../routes/paths';
import { Card } from '../ui/Card';

/** Joueurs montrés autour du joueur : le podium tient sans défiler. */
const MAX_ROWS = 5;

/** Ma ligue la plus peuplée : qui est devant, qui est derrière, et de quoi inviter un ami. */
export const FriendsCard: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    const { leagues, loading } = useMyLeagues(userId);
    if (loading) return null;

    const league = [...leagues].sort((a, b) => b.memberIds.length - a.memberIds.length)[0];
    const action = 'flex min-h-12 items-center px-4 font-semibold text-accent hover:bg-surface-2';
    if (!league) {
        return (
            <Card title={t('league.stripTitle')}>
                <p className="px-4 pb-2 text-muted">{t('league.intro')}</p>
                <Link to={PATHS.leagues} className={`${action} border-t border-line`}>{t('direct.friendsAction')}</Link>
            </Card>
        );
    }

    const members = rankMembers(league);
    const mine = members.findIndex((member) => member.uid === userId);
    // Le joueur reste visible même loin du podium
    const start = Math.max(0, Math.min(mine - Math.floor(MAX_ROWS / 2), members.length - MAX_ROWS));
    return (
        <Card title={league.name}>
            <p className="px-4 pb-2 text-sm text-muted">{gapText(t, members, userId)}</p>
            <ol aria-label={t('league.standings')} className="divide-y divide-line border-y border-line">
                {members.slice(start, start + MAX_ROWS).map((member) => (
                    <li key={member.uid} className={`flex min-h-11 items-center gap-3 px-4 ${member.uid === userId ? 'bg-highlight font-bold' : ''}`}>
                        <span className="w-6 text-center font-display text-lg font-bold tabular-nums">{member.rank}</span>
                        <bdi className="min-w-0 flex-1 truncate">{member.pseudo}</bdi>
                        <span className="tabular-nums">
                            <span className="sr-only">{t('league.points', { value: member.points })}</span>
                            <span aria-hidden="true">{member.points} {t('standings.short.points')}</span>
                        </span>
                    </li>
                ))}
            </ol>
            <Link to={PATHS.league(league.id)} className={action}>{t('direct.seeLeague')}</Link>
            <div className="border-t border-line">
                <h3 className="px-4 pt-3 font-sans text-sm font-semibold text-muted">{t('league.invite')}</h3>
                <InvitePanel league={league} />
            </div>
        </Card>
    );
};
