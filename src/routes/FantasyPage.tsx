import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { TabStrip } from '../components/ui/TabStrip';
import { LockedTeam } from '../features/fantasy/components/LockedTeam';
import { TeamEditor } from '../features/fantasy/components/TeamEditor';
import { TeamResult } from '../features/fantasy/components/TeamResult';
import { useFantasyData } from '../features/fantasy/hooks/useFantasyData';
import { useNow } from '../features/fantasy/hooks/useNow';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { intlLocale } from '../i18n';
import { PATHS } from './paths';

interface FantasyPageProps {
    userId: string;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const MINUTE = 60_000;
const DAY_MINUTES = 24 * 60;

/** Bandeau vert ; reste sombre dans les deux thèmes. */
const Hero: React.FC<{ title: string; subtitle?: React.ReactNode; children?: React.ReactNode }> = ({ title, subtitle, children }) => (
    <section data-theme="dark" className="flex min-h-42 flex-wrap items-end justify-between gap-x-8 gap-y-4 bg-[#0b5a3c] px-4 py-6 text-white lg:px-6">
        <div>
            <h1 className="text-5xl leading-none font-extrabold md:text-7xl">{title}</h1>
            {subtitle && <div className="pt-2 md:text-lg">{subtitle}</div>}
        </div>
        {children}
    </section>
);

const Notice: React.FC<{ title: string; text: string }> = ({ title, text }) => (
    <div className="px-4 py-14 lg:px-6">
        <h2 className="text-3xl font-extrabold">{title}</h2>
        <p className="pt-1 text-muted">{text}</p>
    </div>
);

export const FantasyPage: React.FC<FantasyPageProps> = ({ userId, showToast }) => {
    const { t, i18n } = useTranslation();
    useDocumentTitle(t('nav.fantasy'));
    const navigate = useNavigate();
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

    const tabs = (
        <TabStrip
            label={t('fantasy.sections')}
            tabs={[
                { value: 'team', label: t('fantasy.team') }, { value: 'results', label: t('fantasy.results') },
                { value: 'cards', label: t('fantasy.cards') }, { value: 'blitz', label: t('nav.blitz') },
            ]}
            selected={showResults ? 'results' : 'team'}
            onSelect={(value) => {
                if (value === 'cards') navigate(PATHS.inventory);
                else if (value === 'blitz') navigate(PATHS.blitz);
                else setSearchParams(value === 'results' ? { vue: 'resultats' } : {}, { replace: true });
            }}
        />
    );
    const page = (hero: React.ReactNode, content: React.ReactNode) => <div className="flex flex-1 flex-col bg-surface">{hero}{tabs}{content}</div>;
    const heroLink = (label: string, preparing: boolean) => (
        <button type="button" onClick={() => setPreparingNext(preparing)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline">{label}</button>
    );

    if (loading) return page(<Hero title={t('nav.fantasy')} />, <p className="px-4 py-10 text-muted">{t('common.loading')}</p>);

    if (showResults) {
        if (!result) return page(<Hero title={t('fantasy.results')} />, <Notice title={t('fantasy.noResultsTitle')} text={t('fantasy.noResultsText')} />);
        const gain = (value: number, label: string) => <div><dd className="font-display text-4xl leading-none font-extrabold md:text-5xl"><bdi dir="ltr">+{value}</bdi></dd><dt className="pt-1">{label}</dt></div>;
        return page(
            <Hero title={t('fantasy.points', { value: result.score_total ?? 0 })} subtitle={t('fantasy.resultOf', { number: result.gameweek_number })}>
                <dl className="flex gap-8 [&>div]:flex [&>div]:flex-col">
                    {gain(result.coins_won ?? 0, t('fantasy.coins'))}
                    {gain(result.xp_won ?? 0, 'XP')}
                </dl>
            </Hero>,
            <TeamResult lineups={finished} lineup={result} onSelect={(journee) => setSearchParams({ vue: 'resultats', journee }, { replace: true })} />
        );
    }

    if (editing) {
        const minutes = Math.ceil((editing.deadline_at - now) / MINUTE);
        const deadline = new Intl.DateTimeFormat(intlLocale(i18n.language), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(editing.deadline_at);
        return page(
            <Hero
                title={t('fantasy.gameweek', { number: editing.number })}
                subtitle={<><p>{t('fantasy.deadline', { date: deadline })}</p>{live && heroLink(t('fantasy.backToLive'), false)}</>}
            >
                <div>
                    <p>{t('fantasy.lockIn')}</p>
                    <p className="font-display text-4xl leading-tight font-extrabold text-[#ffd21f] md:text-6xl">
                        {minutes >= DAY_MINUTES
                            ? t('fantasy.days', { d: Math.floor(minutes / DAY_MINUTES), h: Math.floor((minutes % DAY_MINUTES) / 60) })
                            : t('fantasy.hours', { h: Math.floor(minutes / 60), m: minutes % 60 })}
                    </p>
                </div>
            </Hero>,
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
            <Hero
                title={t('fantasy.gameweek', { number: live.number })}
                subtitle={<><p>{t('fantasy.live')}</p>{next && heroLink(t('fantasy.prepareNext', { number: next.number }), true)}</>}
            >
                {lineup && <p className="flex items-center gap-3 font-display text-2xl font-bold"><Lock size={20} aria-hidden="true" />{t('fantasy.locked')}</p>}
            </Hero>,
            lineup ? <LockedTeam gameweek={live} lineup={lineup} /> : <Notice title={t('fantasy.noLineupTitle')} text={t('fantasy.noLineupText')} />
        );
    }

    return page(<Hero title={t('nav.fantasy')} />, <Notice title={t('fantasy.noneTitle')} text={t('fantasy.noneText')} />);
};
