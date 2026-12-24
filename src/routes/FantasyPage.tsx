import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { GameTabs } from '../components/layout/GameTabs';
import { BannerHero } from '../components/ui/BannerHero';
import { Notice } from '../components/ui/Notice';
import { LockedTeam } from '../features/fantasy/components/LockedTeam';
import { TeamEditor } from '../features/fantasy/components/TeamEditor';
import { TeamResult } from '../features/fantasy/components/TeamResult';
import { countdown } from '../features/fantasy/countdown';
import { useFantasyData } from '../features/fantasy/hooks/useFantasyData';
import { useNow } from '../features/fantasy/hooks/useNow';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { intlLocale } from '../i18n';
import { PATHS } from './paths';

interface FantasyPageProps {
    userId: string;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

export const FantasyPage: React.FC<FantasyPageProps> = ({ userId, showToast }) => {
    const { t, i18n } = useTranslation();
    useDocumentTitle(t('nav.fantasy'));
    const [searchParams, setSearchParams] = useSearchParams();
    const now = useNow();
    const { gameweeks, lineups, cards, loading } = useFantasyData(userId);
    const [preparingNext, setPreparingNext] = useState(false);

    const showResults = searchParams.get('vue') === 'resultats';
    const isOpen = (g: { status: string; deadline_at: number }) => g.status === 'OPEN' && g.deadline_at > now;
    // Après l'heure limite, la journée est en cours même si le serveur n'a pas encore changé son statut
    const live = gameweeks.find((g) => g.status !== 'FINISHED' && !isOpen(g));
    const next = gameweeks.filter(isOpen).at(-1);
    const editing = live && !preparingNext ? undefined : next;
    const finished = lineups.filter((l) => l.status === 'FINISHED');
    const result = finished.find((l) => l.gameweek_id === searchParams.get('journee')) ?? finished[0];
    const lineupOf = (id: string) => lineups.find((l) => l.gameweek_id === id);

    const tabs = <GameTabs selected={showResults ? 'results' : 'team'} />;
    const page = (hero: React.ReactNode, content: React.ReactNode) => <div className="flex flex-1 flex-col bg-surface">{hero}{tabs}{content}</div>;
    const heroLink = (label: string, preparing: boolean) => (
        <button type="button" onClick={() => setPreparingNext(preparing)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline">{label}</button>
    );

    if (loading) return page(<BannerHero title={t('nav.fantasy')} />, <p className="px-4 py-10 text-muted">{t('common.loading')}</p>);

    if (showResults) {
        if (!result) return page(<BannerHero title={t('fantasy.results')} />, <Notice title={t('fantasy.noResultsTitle')} text={t('fantasy.noResultsText')} />);
        const gain = (value: number, label: string) => <div><dd className="font-display text-4xl leading-none font-extrabold md:text-5xl"><bdi dir="ltr">+{value}</bdi></dd><dt className="pt-1">{label}</dt></div>;
        return page(
            <BannerHero title={t('fantasy.points', { value: result.score_total ?? 0 })} subtitle={t('fantasy.resultOf', { number: result.gameweek_number })}>
                <dl className="flex gap-8 [&>div]:flex [&>div]:flex-col">
                    {gain(result.coins_won ?? 0, t('fantasy.coins'))}
                    {gain(result.xp_won ?? 0, 'XP')}
                </dl>
            </BannerHero>,
            <TeamResult lineups={finished} lineup={result} onSelect={(journee) => setSearchParams({ vue: 'resultats', journee }, { replace: true })} />
        );
    }

    if (editing) {
        const deadline = new Intl.DateTimeFormat(intlLocale(i18n.language), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(editing.deadline_at);
        return page(
            <BannerHero
                title={t('fantasy.gameweek', { number: editing.number })}
                subtitle={<><p>{t('fantasy.deadline', { date: deadline })}</p>{live && heroLink(t('fantasy.backToLive'), false)}</>}
            >
                <div>
                    <p>{t('fantasy.lockIn')}</p>
                    <p className="font-display text-4xl leading-tight font-extrabold text-[#ffd21f] md:text-6xl">
                        {countdown(t, editing.deadline_at - now)}
                    </p>
                </div>
            </BannerHero>,
            <TeamEditor
                key={editing.id} gameweek={editing} cards={cards} showToast={showToast}
                saved={lineupOf(editing.id)}
                previous={lineups.find((l) => l.gameweek_number < editing.number && l.is_mock === Boolean(editing.is_mock))}
            />
        );
    }

    if (live) {
        const lineup = lineupOf(live.id);
        return page(
            <BannerHero
                title={t('fantasy.gameweek', { number: live.number })}
                subtitle={<><p>{t('fantasy.live')}</p>{next && heroLink(t('fantasy.prepareNext', { number: next.number }), true)}</>}
            >
                {lineup && <p className="flex items-center gap-3 font-display text-2xl font-bold"><Lock size={20} aria-hidden="true" />{t('fantasy.locked')}</p>}
            </BannerHero>,
            lineup ? <LockedTeam gameweek={live} lineup={lineup} /> : <Notice title={t('fantasy.noLineupTitle')} text={t('fantasy.noLineupText')} />
        );
    }

    // Entre deux journées, l'annonce suffit ; avant la toute première, on présente le jeu
    if (gameweeks.length > 0) return page(<BannerHero title={t('nav.fantasy')} />, <Notice title={t('fantasy.noneTitle')} text={t('fantasy.noneText')} />);
    return page(
        <BannerHero title={t('nav.fantasy')} />,
        <Notice title={t('fantasy.soonTitle')} text={t('fantasy.soonText')}>
            <h3 className="pt-8 text-2xl font-bold">{t('fantasy.howTitle')}</h3>
            <ol className="mt-3 max-w-2xl divide-y divide-line border-y border-line">
                {(['cards', 'team', 'points'] as const).map((step, index) => (
                    <li key={step} className="flex gap-4 py-4">
                        <span aria-hidden="true" className="w-6 shrink-0 font-display text-3xl leading-none font-extrabold text-muted">{index + 1}</span>
                        <p><strong className="block">{t(`fantasy.how.${step}.title`)}</strong><span className="text-muted">{t(`fantasy.how.${step}.text`)}</span></p>
                    </li>
                ))}
            </ol>
            <Link to={PATHS.home} className="mt-6 inline-flex min-h-12 items-center rounded-xs bg-accent px-5 font-display text-lg font-bold text-on-accent hover:brightness-110">{t('fantasy.soonAction')}</Link>
        </Notice>
    );
};
