import React, { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';
import { doc } from 'firebase/firestore';
import { db, APP_ID } from '../config/firebase';
import { MessagePage } from '../components/layout/MessagePage';
import { SectionTitle } from '../components/ui/SectionTitle';
import { BudgetBar, BudgetStrip } from '../features/fantasy/components/BudgetBar';
import { Jersey } from '../features/fantasy/components/Jersey';
import { useClubMatches } from '../features/fantasy/hooks/useClubMatches';
import { useFantasyTeam } from '../features/fantasy/hooks/useFantasyTeam';
import { useGameweeks } from '../features/fantasy/hooks/useGameweeks';
import { ACTION, QUIET_ACTION, WIDE } from '../features/fantasy/layout';
import { formatPrice } from '../features/fantasy/prices';
import { refusalText } from '../features/fantasy/refusalText';
import { addPlayer, arrange, refusalOf, removePlayer, STARTERS } from '../features/fantasy/team';
import { entryRefusal } from '../features/fantasy/transfers';
import type { Gameweek, GameweekScore } from '../features/fantasy/types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLiveDoc } from '../hooks/useLiveDoc';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { intlLocale } from '../i18n';
import { Screen } from '../next/ui/Screen';
import { PATHS } from './paths';

const SHOWN_GAMEWEEKS = 5;

const NextMatch: React.FC<{ gameweek: Gameweek; club: string }> = ({ gameweek, club }) => {
    const { t, i18n } = useTranslation();
    const [match] = useClubMatches(gameweek.deadline_at, [club]);
    const kickoff: Date | undefined = match?.kickoff_at?.toDate?.();
    return (
        <div className="border-b border-line px-4 py-3">
            <p className="text-sm text-muted">{t('fantasy.nextMatch', { number: gameweek.number })}</p>
            {match
                ? <><Link to={PATHS.match(match.id)} className="block font-semibold hover:underline"><bdi>{match.home}</bdi> – <bdi>{match.away}</bdi></Link>
                    {kickoff && <p className="text-muted">{new Intl.DateTimeFormat(intlLocale(i18n.language), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(kickoff)}</p>}</>
                : <p className="font-semibold">{t('fantasy.noNextMatch')}</p>}
        </div>
    );
};

/** Fiche d'un joueur : prix, points par journée, prochain match, et ajout ou retrait. */
export const FantasyPlayerPage: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    const { id = '' } = useParams();
    const from: string = (useLocation().state as { from?: string } | null)?.from ?? PATHS.fantasyMarket;
    const isWide = useMediaQuery(WIDE);
    const [showAll, setShowAll] = useState(false);
    const gameweeks = useGameweeks();
    const { next, loading } = gameweeks;
    const state = useFantasyTeam(userId, gameweeks);
    const saved = useLiveDoc<{ gameweeks?: Record<string, GameweekScore> }>(
        () => doc(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy_scores', id), `fantasy_scores/${id}`);
    const { players, draft, setDraft, rest, season } = state;
    const player = players.get(id);
    useDocumentTitle(player?.name ?? t('nav.market'));

    if (loading || state.loading || saved === undefined) return <p className="flex-1 bg-surface px-4 py-10 text-muted">{t('common.loading')}</p>;
    if (!player) return <MessagePage title={t('fantasy.noPlayerTitle')} text={t('fantasy.error.player')} />;

    const scores = Object.values(saved?.gameweeks ?? {}).sort((a, b) => b.number - a.number);
    const inTeam = draft.ids.includes(id);
    const isStarter = [...arrange(draft, players).slots].some(([slot, other]) => other === id && slot <= STARTERS);
    const refusal = inTeam ? null : (season ? entryRefusal : refusalOf)(draft, player, players);
    const addLabel = t('fantasy.addFor', { price: formatPrice(player.price) });
    const action = season && refusal === null
        ? <Link to={inTeam ? PATHS.fantasyTransferOut(id) : PATHS.fantasyTransferIn(id)} className={`${inTeam ? QUIET_ACTION : ACTION} grid place-items-center`}>{inTeam ? t('fantasy.replace') : addLabel}</Link>
        : inTeam
        ? <button type="button" onClick={() => setDraft(removePlayer(draft, id, players))} className={QUIET_ACTION}>{t('fantasy.remove')}</button>
        : <button type="button" disabled={refusal !== null} onClick={() => setDraft(addPlayer(draft, id))} className={`${ACTION} leading-tight`}>{refusal ? refusalText(t, refusal) : addLabel}</button>;
    const back = <Link to={from} className="inline-flex min-h-11 items-center gap-1.5 font-semibold hover:underline"><ChevronLeft size={20} aria-hidden="true" className="rtl:-scale-x-100" />{t(from.startsWith(PATHS.fantasyTransfers) ? 'fantasy.transfers' : from.startsWith(PATHS.fantasyMarket) && !isWide ? 'nav.market' : 'fantasy.team')}</Link>;
    const figures = { rest, count: draft.ids.length };
    const facts = [
        [t('fantasy.price'), formatPrice(player.price)],
        [t('fantasy.pointsLabel'), scores.length ? String(scores.reduce((sum, s) => sum + s.points, 0)) : '–'],
        ...(scores.length ? [[t('fantasy.gameweek', { number: scores[0].number }), String(scores[0].points)]] : []),
    ];
    const describe = (s: GameweekScore) => (s.minutes === 0 ? t('fantasy.didNotPlay') : [
        t('fantasy.minutes', { value: s.minutes }),
        s.goals > 0 && t('fantasy.goals', { count: s.goals }),
        s.assists > 0 && t('fantasy.assists', { count: s.assists }),
    ].filter(Boolean).join(t('fantasy.listSeparator')));

    return (
        <Screen>
            {isWide && <BudgetStrip {...figures} start={back}>{action}</BudgetStrip>}
            <div className="xl:grid xl:grid-cols-[35rem_1fr]">
                <section className="border-line xl:border-e">
                    <div className="border-b border-line px-4 pb-3.5 xl:py-6">
                        {!isWide && back}
                        <div className="flex items-center gap-3.5">
                            <Jersey club={player.club} className="size-16 xl:size-22" />
                            <div className="min-w-0">
                                <h1 className="text-3xl leading-9 font-extrabold xl:text-5xl"><bdi>{player.name}</bdi></h1>
                                <p className="text-muted">{t(`fantasy.position.${player.position}`)} · <bdi>{player.club}</bdi></p>
                                {inTeam && <p className="font-semibold">{t('fantasy.inTeam')}{t('fantasy.listSeparator')}{t(isStarter ? 'fantasy.asStarter' : 'fantasy.asBench')}</p>}
                            </div>
                        </div>
                    </div>
                    <dl className="grid grid-cols-3 border-b border-line">
                        {facts.map(([label, value]) => (
                            <div key={label} className="flex flex-col-reverse border-e border-line px-4 py-2.5 last:border-e-0">
                                <dt className="text-sm text-muted">{label}</dt>
                                <dd className="font-display text-3xl leading-8 font-extrabold tabular-nums"><bdi dir="ltr">{value}</bdi></dd>
                            </div>
                        ))}
                    </dl>
                    {next && <NextMatch gameweek={next} club={player.club} />}
                </section>
                <section>
                    <SectionTitle>{t('fantasy.scoresTitle')}</SectionTitle>
                    {scores.length === 0 && <div className="px-4 py-6"><h3 className="text-xl font-bold">{t('fantasy.noScoresTitle')}</h3><p className="text-muted">{t('fantasy.noScoresText')}</p></div>}
                    <ul className="divide-y divide-line border-line [&:not(:empty)]:border-b">
                        {(showAll ? scores : scores.slice(0, SHOWN_GAMEWEEKS)).map((s) => (
                            <li key={s.number} className="flex min-h-15 items-center gap-3 px-4 py-1.5">
                                <span className="w-10 shrink-0 font-display text-xl font-bold text-muted">{t('fantasy.gameweekShort', { number: s.number })}</span>
                                <span className="min-w-0 flex-1">
                                    {s.opponent && <span className="block font-semibold">{t('fantasy.against')} <bdi>{s.opponent}</bdi></span>}
                                    <span className={s.opponent ? 'block text-sm text-muted' : 'font-semibold'}>{describe(s)}</span>
                                </span>
                                <bdi dir="ltr" className="font-display text-2xl font-extrabold tabular-nums">{s.points}</bdi>
                            </li>
                        ))}
                    </ul>
                    {!showAll && scores.length > SHOWN_GAMEWEEKS && <button type="button" onClick={() => setShowAll(true)} className="min-h-13 w-full font-semibold hover:bg-surface-2">{t('fantasy.seeAllGameweeks', { value: scores.length })}</button>}
                </section>
            </div>
            {!isWide && <BudgetBar {...figures}>{action}</BudgetBar>}
        </Screen>
    );
};
