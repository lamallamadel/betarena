import { Screen } from '../next/ui/Screen';
import { Friends } from '../next/Friends';
import { usesNextInterface } from '../next/interfaceChoice';
import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MessagePage } from '../components/layout/MessagePage';
import { PageHero } from '../components/layout/PageHero';
import { ChatPanel } from '../components/social/ChatPanel';
import { PHOTOS } from '../components/ui/photos';
import { SectionTitle } from '../components/ui/SectionTitle';
import { TabStrip } from '../components/ui/TabStrip';
import { useMyPredictions } from '../features/betting/hooks/useMyPredictions';
import { InvitePanel } from '../features/leagues/components/InvitePanel';
import { LeagueForms } from '../features/leagues/components/LeagueForms';
import { LeagueList } from '../features/leagues/components/LeagueList';
import { LeagueTable } from '../features/leagues/components/LeagueTable';
import { useMyLeagues } from '../features/leagues/hooks/useMyLeagues';
import { leaveLeague } from '../features/leagues/leagueActions';
import { gapText } from '../features/leagues/gap';
import { rankMembers } from '../features/leagues/ranking';
import type { League } from '../features/leagues/types';
import { MatchRow, useMatchFeed } from '../features/match';
import { is1N2Open } from '../features/match/status';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { dayKey } from '../utils/dates';
import { PATHS } from './paths';

interface LeaguePageProps {
    user: { uid: string; username: string };
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const TODAY_ROWS = 5;
const TABS = ['standings', 'matches', 'chat'] as const;

/** Matchs du jour encore ouverts aux pronostics. */
const NextMatches: React.FC<{ userId: string; className: string }> = ({ userId, className }) => {
    const { t } = useTranslation();
    const [today] = useState(() => dayKey(new Date()));
    const { matches, loading } = useMatchFeed(today);
    const predictions = useMyPredictions(userId);
    const open = matches.filter((m) => is1N2Open(m)).slice(0, TODAY_ROWS);
    return (
        <section className={`border-line md:border-t ${className}`}>
            <SectionTitle>{t('league.nextMatches')}</SectionTitle>
            {open.length === 0
                ? <p className="px-4 py-4 text-muted">{t(loading ? 'common.loading' : 'league.noMatches')}</p>
                : <ul className="divide-y divide-line">{open.map((match) => <li key={match.id}><MatchRow match={match} hideScore={false} predictions={predictions[match.id]} /></li>)}</ul>}
            <Link to={PATHS.home} className="flex min-h-12 items-center border-y border-line px-4 font-semibold text-accent hover:bg-surface-2">{t('common.backHome')}</Link>
        </section>
    );
};

const LoadedLeague: React.FC<LeaguePageProps & { league: League; leagues: League[] }> = ({ league, leagues, user, showToast }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [leaving, setLeaving] = useState(false);
    // Mobile : un onglet à la fois. À partir de 768 px, tout est visible.
    const [tab, setTab] = useState<typeof TABS[number]>('standings');
    const only = (value: typeof tab) => (tab === value ? '' : 'max-md:hidden');
    useDocumentTitle(league.name);

    const members = rankMembers(league);
    const me = members.find((m) => m.uid === user.uid);
    const isAlone = members.length === 1;

    const leave = async () => {
        if (!window.confirm(t(isAlone ? 'league.leaveLastConfirm' : 'league.leaveConfirm', { name: league.name }))) return;
        setLeaving(true);
        try {
            await leaveLeague(league.id);
            navigate(PATHS.leagues, { replace: true });
            showToast(t('league.left', { name: league.name }));
        } catch (error) {
            console.error('Leave league error:', error);
            showToast(t('league.error.other'), 'error');
            setLeaving(false);
        }
    };

    const standings = <>
        <LeagueTable members={members} userId={user.uid} />
        <p className="border-t border-line px-4 py-3 text-sm text-muted">{t('league.rule')}</p>
    </>;

    return (
        <Screen>
            <PageHero
                photo={PHOTOS.derby}
                title={league.name}
                subtitle={[
                    t('league.players', { value: members.length }),
                    me && !isAlone && t('league.rankIs', { rank: me.rank }),
                    !isAlone && gapText(t, members, user.uid),
                ].filter(Boolean).join(' · ')}
            />
            <div className="sticky top-[var(--bar-top)] z-20 bg-surface md:hidden">
                <TabStrip label={t('match.sections')} selected={tab} onSelect={setTab} tabs={TABS.map((value) => ({ value, label: t(`league.tab.${value}`) }))} />
            </div>
            <div className="flex flex-1 flex-col md:grid md:grid-cols-[1fr_20rem] md:grid-rows-[auto_1fr] xl:grid-cols-[15rem_1fr_21rem] xl:grid-rows-none">
                <div className="min-w-0 md:row-span-2 xl:order-2 xl:row-span-1 xl:border-x xl:border-line">
                    <section className={only('standings')}>
                        {usesNextInterface() ? <Friends league={league} userId={user.uid}>{standings}</Friends> : <>
                        <SectionTitle>{t('league.standings')}</SectionTitle>
                        {standings}
                        <Link to={PATHS.fantasyLeagueRanking(league.id)} className="flex min-h-12 items-center border-t border-line px-4 font-semibold hover:bg-surface-2">{t('league.fantasyRanking')}</Link>
                        </>}
                    </section>
                    <NextMatches userId={user.uid} className={only('matches')} />
                </div>
                <aside className={`border-line md:border-s xl:order-3 xl:border-s-0 ${usesNextInterface() ? 'xl:sticky xl:top-[var(--bar-top)] xl:self-start' : ''}`}>
                    <div className={`border-line max-md:border-t ${only('standings')}`}>
                        <SectionTitle>{t('league.invite')}</SectionTitle>
                        <InvitePanel league={league} />
                    </div>
                    <div className={`border-line md:border-t ${only('chat')}`}>
                        <SectionTitle>{t('league.chat')}</SectionTitle>
                        <ChatPanel leagueId={league.id} roomId={`league-${league.id}`} label={t('league.chat')} user={user} />
                    </div>
                </aside>
                <aside className={`border-t border-line md:border-s ${only('standings')} xl:order-1 xl:border-s-0 xl:border-t-0`}>
                    <SectionTitle>{t('league.mine')}</SectionTitle>
                    <LeagueList leagues={leagues} userId={user.uid} currentId={league.id} />
                    <LeagueForms />
                    <button type="button" onClick={leave} disabled={leaving} className="min-h-12 w-full border-y border-line px-4 text-start font-semibold text-live hover:bg-surface-2 disabled:text-muted">{t('league.leave')}</button>
                </aside>
            </div>
        </Screen>
    );
};

export const LeaguePage: React.FC<LeaguePageProps> = (props) => {
    const { t } = useTranslation();
    const { id } = useParams();
    const { leagues, loading } = useMyLeagues(props.user.uid);
    const league = leagues.find((l) => l.id === id);
    if (loading) return <p className="p-6 text-muted">{t('common.loading')}</p>;
    if (!league) return <MessagePage title={t('league.notFoundTitle')} text={t('league.notFoundText')} />;
    return <LoadedLeague key={league.id} league={league} leagues={leagues} {...props} />;
};
