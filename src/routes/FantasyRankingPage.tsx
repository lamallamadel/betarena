import { usesNextInterface } from '../next/interfaceChoice';
import { Screen } from '../next/ui/Screen';
import React from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { Notice } from '../components/ui/Notice';
import { FantasyTabs } from '../features/fantasy/components/FantasyTabs';
import { RankingTable } from '../features/fantasy/components/RankingTable';
import { useGameweeks } from '../features/fantasy/hooks/useGameweeks';
import { useSeasonRanking } from '../features/fantasy/hooks/useSeasonRanking';
import { rankingGap, seasonOf } from '../features/fantasy/ranking';
import { useMyLeagues } from '../features/leagues/hooks/useMyLeagues';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { PATHS } from './paths';

const LINK = 'flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 font-semibold hover:bg-surface-2 xl:px-6';

/** Classement de la saison Fantazia, général ou dans une ligue privée. */
export const FantasyRankingPage: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('fantasy.rankingTitle'));
    const [params, setParams] = useSearchParams();
    const { reference, loading } = useGameweeks();
    const { leagues, loading: leaguesLoading } = useMyLeagues(userId);
    const league = leagues.find((l) => l.id === params.get('ligue'));
    const ranking = useSeasonRanking(userId, reference && !leaguesLoading ? seasonOf(reference) : null, league);

    const board = leagues.length > 0 ? (
        <label className="flex min-w-0 flex-col text-sm text-muted">
            {t('fantasy.ranking')}
            <select
                value={league?.id ?? ''}
                onChange={(e) => setParams(e.target.value ? { ligue: e.target.value } : {}, { replace: true })}
                className="h-11 w-43 truncate bg-surface-2 px-3 text-base font-semibold text-ink"
            >
                <option value="">{t('fantasy.rankingGeneral')}</option>
                {leagues.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
        </label>
    ) : null;
    const page = (content: React.ReactNode) => (
        <Screen>
            <h1 className={usesNextInterface() ? 'px-4 py-3 text-2xl font-bold' : 'sr-only'}>{t('fantasy.rankingTitle')}</h1>
            <FantasyTabs selected="ranking" />
            {content}
        </Screen>
    );

    if (loading || leaguesLoading || (reference && ranking === undefined)) return page(<p className="px-4 py-10 text-muted">{t('common.loading')}</p>);
    if (ranking === null) return page(<Notice title={t('fantasy.rankingErrorTitle')} text={t('fantasy.rankingErrorText')} />);
    if (!ranking?.started) {
        return page(
            <>
                {board && <div className="border-b border-line px-4 py-3 xl:px-6">{board}</div>}
                <Notice title={t(league ? 'fantasy.rankingLeagueSoonTitle' : 'fantasy.rankingSoonTitle')} text={t(league ? 'fantasy.rankingLeagueSoonText' : 'fantasy.rankingSoonText')}>
                    <Link to={PATHS.fantasy} className="mt-6 inline-flex min-h-12 items-center rounded-xs bg-button px-5 font-display text-lg font-bold text-on-button hover:brightness-110">{t('fantasy.seeMyTeam')}</Link>
                </Notice>
            </>
        );
    }

    const { top, near, total } = ranking;
    const rows = [...top, ...near];
    const gameweek = Math.max(...rows.flatMap((row) => [...row.byGameweek.keys()]));
    const me = rows.find((row) => row.userId === userId);
    const at = (rank: number) => rows.find((row) => row.rank === rank);
    const lastPoints = me?.byGameweek.get(gameweek);

    return page(
        <div className="flex flex-col xl:grid xl:flex-1 xl:grid-cols-[27.5rem_1fr]">
            <section className="border-line xl:border-e xl:sticky xl:top-[var(--bar-top)] xl:self-start">
                <div className="border-b border-line px-4 py-3 xl:px-6 xl:py-5">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-sm text-muted">{t('fantasy.yourRank')}</p>
                            <p className="flex items-baseline gap-2">
                                <strong className="font-display text-5xl leading-none font-extrabold tabular-nums">{me ? t(me.rank === 1 ? 'fantasy.rankFirst' : 'fantasy.rankNth', { rank: me.rank }) : '–'}</strong>
                                <span className="text-muted">{t('fantasy.rankOf', { value: total })}</span>
                            </p>
                        </div>
                        {board}
                    </div>
                    <p className="pt-2 font-semibold">{me ? rankingGap(t, me, at(me.rank - 1), at(me.rank + 1)) ?? t('league.alone') : t('fantasy.notRanked')}</p>
                </div>
                {me && (
                    <dl className="hidden grid-cols-2 border-b border-line xl:grid">
                        {[[t('fantasy.seasonPoints'), me.points], [t('fantasy.gameweek', { number: gameweek }), lastPoints ?? '–']].map(([label, value]) => (
                            <div key={label} className="flex flex-col px-6 py-4 first:border-e first:border-line">
                                <dt className="text-sm text-muted">{label}</dt>
                                <dd className="font-display text-4xl font-extrabold tabular-nums"><bdi dir="ltr">{value}</bdi></dd>
                            </div>
                        ))}
                    </dl>
                )}
                {me && <Link to={PATHS.fantasyResults} className={LINK}>{t('fantasy.seeResults')}<ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" /></Link>}
                {leagues.length === 0 && <Link to={PATHS.leagues} className={LINK}>{t('league.stripTitle')}<ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" /></Link>}
            </section>
            <section aria-label={t('fantasy.ranking')}>
                {usesNextInterface() && me && <div className="sticky top-[var(--bar-top)] z-10 flex justify-between bg-highlight px-4 py-3 font-semibold xl:hidden">
                    <span>{t('league.rankIs',{rank:me.rank})}</span><span>{t('finish.points')} : {me.points}</span>
                </div>}
                <RankingTable top={top} near={near} userId={userId} gameweek={gameweek} />
                {league && <p className="px-4 py-3 text-sm text-muted xl:px-6">{t('fantasy.rankingLeagueRule')}</p>}
            </section>
        </div>
    );
};
