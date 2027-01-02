import React from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';
import { ClosedModule } from '../components/layout/ClosedModule';
import { BannerHero } from '../components/ui/BannerHero';
import { Notice } from '../components/ui/Notice';
import { FantasyTabs } from '../features/fantasy/components/FantasyTabs';
import { LockedTeam } from '../features/fantasy/components/LockedTeam';
import { StartTeam } from '../features/fantasy/components/StartTeam';
import { TeamEditor } from '../features/fantasy/components/TeamEditor';
import { TeamResult } from '../features/fantasy/components/TeamResult';
import { countdown } from '../features/fantasy/countdown';
import { useFantasyTeam } from '../features/fantasy/hooks/useFantasyTeam';
import { useGameweeks } from '../features/fantasy/hooks/useGameweeks';
import { useStarterPacks } from '../features/fantasy/hooks/useStarterPacks';
import { useLineups } from '../features/fantasy/hooks/useLineups';
import { lockTime } from '../features/fantasy/transfers';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useModule } from '../hooks/useModule';
import { usesNextInterface } from '../next/interfaceChoice';
import { TeamHub } from '../next/team/TeamHub';
import { Screen } from '../next/ui/Screen';
import { PATHS } from './paths';

interface FantasyPageProps {
    userId: string;
    showToast: (message: string, type?: 'success' | 'error') => void;
    /** Ouvrir directement l'équipe à composer. */
    composing?: boolean;
    /** Pièces du joueur : la nouvelle interface propose l'inscription à un Blitz depuis l'équipe. */
    coins?: number;
}

export const FantasyPage: React.FC<FantasyPageProps> = ({ userId, showToast, composing = false, coins = 0 }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('nav.fantasy'));
    const [searchParams, setSearchParams] = useSearchParams();
    const gameweeks = useGameweeks();
    const { now, live, next, isMock, loading } = gameweeks;
    const state = useFantasyTeam(userId, gameweeks);
    const lineups = useLineups(userId);
    const packs = useStarterPacks(state.players, isMock);

    const view = searchParams.get('vue');
    const fantasy = useModule('ultimate_fantazia');
    const isNext = usesNextInterface();
    const page = (content: React.ReactNode, tab: 'team' | 'ranking' = 'team') => <Screen><FantasyTabs selected={tab} />{content}</Screen>;
    // Nouvelle interface : l'équipe, figée ou à composer, a son propre écran
    const hub = (locked?: React.ComponentProps<typeof TeamHub>['locked']) => (
        <TeamHub userId={userId} coins={coins} state={state} lineups={lineups ?? []} gameweeks={gameweeks} locked={locked} market={composing} showToast={showToast} />
    );
    // En pause : les résultats passés restent consultables
    if (fantasy.isClosed && view !== 'resultats') return page(<ClosedModule module="ultimate_fantazia" />);
    if ((!fantasy.isOpen && !fantasy.isClosed) || loading || state.loading || lineups === null) return page(<p className="px-4 py-10 text-muted">{t('common.loading')}</p>, view === 'resultats' ? 'ranking' : 'team');

    if (view === 'resultats') {
        const finished = lineups.filter((l) => l.status === 'FINISHED');
        const result = finished.find((l) => l.gameweek_id === searchParams.get('journee')) ?? finished[0];
        if (!result) return page(<Notice title={t('fantasy.noResultsTitle')} text={t('fantasy.noResultsText')} />, 'ranking');
        const gain = (value: number, label: string) => <div><dd className="font-display text-4xl leading-none font-extrabold md:text-5xl"><bdi dir="ltr">+{value}</bdi></dd><dt className="pt-1">{label}</dt></div>;
        return page(
            <>
                <Link to={PATHS.fantasyRanking} className="inline-flex min-h-11 items-center gap-1.5 self-start px-4 font-semibold hover:underline"><ChevronLeft size={20} aria-hidden="true" className="rtl:-scale-x-100" />{t('fantasy.ranking')}</Link>
                <BannerHero title={t('fantasy.points', { value: result.score_total ?? 0 })} subtitle={t('fantasy.resultOf', { number: result.gameweek_number })}>
                    <dl className="flex gap-8 [&>div]:flex [&>div]:flex-col">
                        {gain(result.coins_won ?? 0, t('fantasy.coins'))}
                        {gain(result.xp_won ?? 0, 'XP')}
                    </dl>
                </BannerHero>
                <TeamResult lineups={finished} lineup={result} onSelect={(journee) => setSearchParams({ vue: 'resultats', journee }, { replace: true })} />
            </>, 'ranking'
        );
    }

    const { team, draft } = state;
    const isComposing = composing || view === 'composer';
    if ((view === 'packs' && !state.season) || (!team && draft.ids.length === 0 && !isComposing)) return page(<StartTeam packs={packs} players={state.players} />);

    if (live && !isComposing) {
        // Le serveur copie l'équipe peu après l'heure limite : en attendant, on montre celle qui sera figée
        const lineup = lineups.find((l) => l.gameweek_id === live.id)
            ?? (team && team.updated_at <= lockTime(live) ? team : undefined);
        if (lineup) return isNext ? hub({ gameweek: live, lineup }) : page(<LockedTeam gameweek={live} lineup={lineup} state={state} />);
        return page(
            <Notice title={t('fantasy.noLineupTitle')} text={t('fantasy.noLineupText')}>
                <Link to={PATHS.fantasyEdit} className="mt-6 inline-flex min-h-12 items-center rounded-xs bg-button px-5 font-display text-lg font-bold text-on-button hover:brightness-110">{t('fantasy.prepareNext', { number: live.number + 1 })}</Link>
            </Notice>
        );
    }
    if (isNext) return hub();
    const upcoming = next?.number ?? (live ? live.number + 1 : undefined);
    return page(
        <TeamEditor
            state={state} showToast={showToast}
            title={upcoming === undefined ? t('fantasy.team') : t('fantasy.gameweek', { number: upcoming })}
            subtitle={next ? t('fantasy.lockIn', { delay: countdown(t, next.deadline_at - now) }) : t('fantasy.noneText')}
        />
    );
};
