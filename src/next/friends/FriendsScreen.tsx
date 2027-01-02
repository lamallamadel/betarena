import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Copy } from 'lucide-react';
import { Dialog } from '../../components/ui/Dialog';
import { useMyPredictions } from '../../features/betting/hooks/useMyPredictions';
import { RankingTable } from '../../features/fantasy/components/RankingTable';
import { useGameweeks } from '../../features/fantasy/hooks/useGameweeks';
import { useSeasonRanking } from '../../features/fantasy/hooks/useSeasonRanking';
import { seasonOf } from '../../features/fantasy/ranking';
import { LeagueDialog, type LeagueFormKind } from '../../features/leagues/components/LeagueForms';
import { LeagueTable } from '../../features/leagues/components/LeagueTable';
import { chaseText, gapText } from '../../features/leagues/gap';
import { useInvite } from '../../features/leagues/hooks/useInvite';
import { useLeaveLeague } from '../../features/leagues/hooks/useLeaveLeague';
import { rankMembers } from '../../features/leagues/ranking';
import type { League } from '../../features/leagues/types';
import { useMatchFeed } from '../../features/match';
import { is1N2Open } from '../../features/match/status';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PATHS } from '../../routes/paths';
import { dayKey } from '../../utils/dates';
import { OpenMatchRow } from '../direct/OpenMatchRow';
import { Card } from '../ui/Card';
import { ChatBubbles } from './ChatBubbles';
import { Podium } from './Podium';

interface FriendsScreenProps {
    league: League;
    leagues: League[];
    user: { uid: string; username: string };
    showToast: (message: string, type?: 'success' | 'error') => void;
    /** Code reçu par un lien d'invitation : ouvre « Rejoindre ». */
    inviteCode?: string | null;
    onInviteClosed?: () => void;
}

const MATCH_ROWS = 5;

/** Titre posé sur le fond, au-dessus de ses cartes. */
const Block: React.FC<{ title: string; aside?: string; className?: string; children: React.ReactNode }> = ({ title, aside, className = '', children }) => (
    <section className={`min-w-0 ${className}`}>
        <header className="flex items-baseline justify-between gap-3 px-1 pb-2">
            <h2 className="text-lg leading-tight font-bold">{title}</h2>
            {aside && <span className="text-end text-sm text-muted">{aside}</span>}
        </header>
        {children}
    </section>
);

const pill = 'min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-2';
const row = 'flex min-h-12 w-full items-center justify-between gap-3 px-4 text-start font-semibold hover:bg-surface-2 disabled:text-muted';

const InviteBlock: React.FC<{ league: League }> = ({ league }) => {
    const { t } = useTranslation();
    const { message, share, copyCode, copyLink } = useInvite(league);
    return (
        <Block title={t('league.invite')}>
            <Card>
                <div className="flex items-center justify-between gap-3 py-2.5 ps-4 pe-3">
                    <div className="min-w-0">
                        <bdi dir="ltr" className="font-display text-xl font-extrabold tracking-wider">{league.code}</bdi>
                        <p className="text-sm text-muted">{t('league.code')}</p>
                    </div>
                    <div className="flex items-center">
                        <button type="button" onClick={copyCode} aria-label={t('league.copyCode')} className="grid size-11 place-items-center text-muted hover:text-ink md:hidden"><Copy size={18} /></button>
                        <button type="button" onClick={share} className="min-h-11 rounded-xs bg-button px-4 font-display font-bold text-on-button hover:brightness-110">{t('league.shareShort')}</button>
                    </div>
                </div>
            </Card>
            <div data-tone="card" className="mt-2 flex gap-2 max-md:hidden">
                <button type="button" onClick={copyCode} className={pill}>{t('league.copyCode')}</button>
                <button type="button" onClick={copyLink} className={pill}>{t('league.copyLink')}</button>
            </div>
            <p role="status" className="px-1 pt-1.5 text-sm break-all text-muted empty:hidden">{message}</p>
        </Block>
    );
};

/** Matchs du jour encore ouverts aux pronostics. */
const NextMatches: React.FC<{ userId: string; className: string }> = ({ userId, className }) => {
    const { t } = useTranslation();
    const [today] = useState(() => dayKey(new Date()));
    const { matches, loading } = useMatchFeed(today);
    const predictions = useMyPredictions(userId);
    const open = matches.filter((match) => is1N2Open(match)).slice(0, MATCH_ROWS);
    return (
        <Block title={t('league.nextMatches')} aside={open.length ? t('league.beforeKickoff') : undefined} className={className}>
            {open.length === 0
                ? <Card><p className="p-4 text-muted">{t(loading ? 'common.loading' : 'league.noMatches')}</p></Card>
                : (
                    <ul className="flex flex-col gap-2">
                        {open.map((match) => (
                            <li key={match.id}><Card><OpenMatchRow match={match} selected={predictions[match.id]?.find((p) => p.type === '1N2')?.selection} /></Card></li>
                        ))}
                    </ul>
                )}
        </Block>
    );
};

const FantasyBlock: React.FC<{ league: League; userId: string; className: string }> = ({ league, userId, className }) => {
    const { t } = useTranslation();
    const { reference, loading } = useGameweeks();
    const board = useSeasonRanking(userId, reference ? seasonOf(reference) : null, league);
    const week = Math.max(...(board?.top ?? []).flatMap((entry) => [...entry.byGameweek.keys()]));
    return (
        <Block title={t('finish.season')} className={className}>
            <Card>
                {board?.started
                    ? <RankingTable {...board} gameweek={week} userId={userId} />
                    : <p className="p-4 text-muted">{t(loading || (reference && board === undefined) ? 'common.loading' : board === null ? 'fantasy.rankingErrorTitle' : 'fantasy.rankingLeagueSoonText')}</p>}
            </Card>
        </Block>
    );
};

/** Téléphone : mes ligues côte à côte, puis « + Ligue ». */
const LeaguePicker: React.FC<{ leagues: League[]; currentId: string; onAdd: () => void }> = ({ leagues, currentId, onAdd }) => {
    const { t } = useTranslation();
    const ref = useRef<HTMLElement>(null);
    // La ligue ouverte peut être hors de l'écran quand il y en a beaucoup. On défile la barre
    // elle-même : scrollIntoView peut aussi faire défiler la page.
    useEffect(() => {
        const strip = ref.current;
        const item = strip?.querySelector('[aria-current="page"]');
        if (!strip || !item) return;
        const [outer, inner] = [strip.getBoundingClientRect(), item.getBoundingClientRect()];
        if (inner.right > outer.right) strip.scrollLeft += inner.right - outer.right;
        else if (inner.left < outer.left) strip.scrollLeft += inner.left - outer.left;
    }, [currentId]);
    return (
        <nav ref={ref} aria-label={t('league.mine')} className="segments order-1 overflow-x-auto no-scrollbar md:hidden">
            {leagues.map((league) => (
                <Link key={league.id} to={PATHS.league(league.id)} aria-current={league.id === currentId ? 'page' : undefined}>
                    <bdi className="max-w-40 truncate px-2">{league.name}</bdi>
                </Link>
            ))}
            <button type="button" onClick={onAdd}>{t('league.add')}</button>
        </nav>
    );
};

/**
 * « Mes amis » : une ligue, avec son podium, son classement et son chat.
 * Téléphone : tout se suit. À partir de 768 px, deux colonnes ; trois à partir de 1280 px.
 */
export const FriendsScreen: React.FC<FriendsScreenProps> = ({ league, leagues, user, showToast, inviteCode, onInviteClosed }) => {
    const { t } = useTranslation();
    const { leave, leaving } = useLeaveLeague(league, showToast);
    const [dialog, setDialog] = useState<LeagueFormKind | 'add' | 'chat' | null>(inviteCode ? 'join' : null);
    useDocumentTitle(league.name);

    const members = rankMembers(league);
    const me = members.find((member) => member.uid === user.uid);
    const rankOf = (rank: number, total: number) => t(rank === 1 ? 'league.firstOf' : 'league.nthOf', { rank, total });
    const chase = chaseText(t, members, user.uid);
    // Sur téléphone, les blocs des colonnes se suivent dans une seule liste
    const column = 'max-md:contents md:flex md:min-w-0 md:flex-col md:gap-5';
    const close = () => { setDialog(null); onInviteClosed?.(); };

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-3 py-3 text-ink md:grid md:max-w-[92rem] md:grid-cols-[minmax(0,1fr)_20rem] md:grid-rows-[auto_1fr] md:items-start md:gap-5 xl:grid-cols-[17rem_minmax(0,1fr)_21rem] xl:grid-rows-none xl:px-5 xl:py-5">
            <LeaguePicker leagues={leagues} currentId={league.id} onAdd={() => setDialog('add')} />

            <div className={`${column} md:col-start-2 md:row-start-1 xl:col-start-1`}>
                <Block title={t('league.mine')} className="max-md:hidden">
                    <Card>
                        <ul className="divide-y divide-line">
                            {leagues.map((item) => {
                                const mine = rankMembers(item).find((member) => member.uid === user.uid);
                                const isCurrent = item.id === league.id;
                                return (
                                    <li key={item.id}>
                                        <Link to={PATHS.league(item.id)} aria-current={isCurrent ? 'page' : undefined} className={row}>
                                            <bdi className={`truncate ${isCurrent ? 'text-accent' : ''}`}>{item.name}</bdi>
                                            {mine && <span className="shrink-0 text-sm font-normal text-muted">{rankOf(mine.rank, item.memberIds.length)}</span>}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </Card>
                    <div data-tone="card" className="mt-2 flex gap-2">
                        <button type="button" onClick={() => setDialog('create')} className={pill}>{t('league.createOne')}</button>
                        <button type="button" onClick={() => setDialog('join')} className={pill}>{t('league.enterCode')}</button>
                    </div>
                </Block>
                <div className="order-3 md:order-none"><InviteBlock league={league} /></div>
                <Block title={t('league.ruleTitle')} className="order-7 md:order-none">
                    <p className="px-1 text-sm text-muted">{t('league.rule')}</p>
                </Block>
                <Block title={t('league.also')} className="order-8 md:order-none">
                    <Card>
                        <div className="divide-y divide-line">
                            <button type="button" onClick={() => setDialog('chat')} className={row}>{t('chat.global')}<ChevronRight size={16} aria-hidden="true" className="text-muted rtl:-scale-x-100" /></button>
                            <button type="button" onClick={leave} disabled={leaving} className={row}>{t('league.leave')}<ChevronRight size={16} aria-hidden="true" className="text-muted rtl:-scale-x-100" /></button>
                        </div>
                    </Card>
                </Block>
            </div>

            <div className={`${column} md:col-start-1 md:row-span-2 md:row-start-1 xl:col-start-2 xl:row-span-1`}>
                <header className="flex flex-wrap items-baseline gap-x-3 px-1 max-md:sr-only">
                    <h1 className="min-w-0 text-3xl font-extrabold wrap-break-word"><bdi>{league.name}</bdi></h1>
                    <p className="text-muted">{[t('league.playerCount', { count: members.length }), me && members.length > 1 && t(me.rank === 1 ? 'league.youFirst' : 'league.youNth', { rank: me.rank })].filter(Boolean).join(' · ')}</p>
                </header>
                <div className="@container order-2 min-w-0 md:order-none">
                    <Card>
                        <h2 className="sr-only">{t('finish.league')}</h2>
                        <div className="@2xl:grid @2xl:grid-cols-[18rem_minmax(0,1fr)]">
                            <div className="flex flex-col justify-end border-line @2xl:border-e">
                                <Podium members={members} userId={user.uid} />
                                <div className="border-t border-line px-4 py-3">
                                    <p className="font-bold">{gapText(t, members, user.uid)}</p>
                                    {chase && <p className="text-sm text-muted">{chase}</p>}
                                </div>
                            </div>
                            <div className={`border-t border-line @2xl:border-t-0 ${members.length > 3 ? '' : 'max-md:hidden'}`}>
                                <LeagueTable members={members} userId={user.uid} afterPodium />
                            </div>
                        </div>
                    </Card>
                </div>
                <NextMatches userId={user.uid} className="order-5 md:order-none" />
                <FantasyBlock league={league} userId={user.uid} className="order-6 md:order-none" />
            </div>

            <div className="order-4 min-w-0 md:col-start-2 md:row-start-2 xl:sticky xl:top-[calc(var(--bar-top)+1.25rem)] xl:col-start-3 xl:row-start-1">
                <Block title={t('league.chat')}>
                    <ChatBubbles leagueId={league.id} roomId={`league-${league.id}`} label={t('league.chat')} user={user} />
                </Block>
            </div>

            {(dialog === 'create' || dialog === 'join') && (
                <LeagueDialog key={dialog} kind={dialog} initialValue={dialog === 'join' ? inviteCode ?? '' : ''} onClose={close} />
            )}
            {dialog === 'add' && (
                <Dialog title={t('league.add')} onClose={close}>
                    <div className="flex flex-col gap-2 p-4">
                        <button type="button" onClick={() => setDialog('create')} className="min-h-12 rounded-xs bg-button px-4 font-bold text-on-button hover:brightness-110">{t('league.createOne')}</button>
                        <button type="button" onClick={() => setDialog('join')} className="min-h-12 rounded-xs bg-surface-2 px-4 font-bold hover:bg-line">{t('league.enterCode')}</button>
                    </div>
                </Dialog>
            )}
            {dialog === 'chat' && (
                <Dialog title={t('chat.global')} onClose={close}>
                    <div className="p-4"><ChatBubbles roomId="GLOBAL" label={t('chat.global')} user={user} /></div>
                </Dialog>
            )}
        </div>
    );
};
