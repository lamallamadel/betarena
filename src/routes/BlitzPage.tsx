import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ClosedModule } from '../components/layout/ClosedModule';
import { GameTabs, type GameTab } from '../components/layout/GameTabs';
import { BannerHero } from '../components/ui/BannerHero';
import { Notice } from '../components/ui/Notice';
import { PurchaseDialog } from '../components/ui/PurchaseDialog';
import { SectionTitle } from '../components/ui/SectionTitle';
import { blitzErrorKey, joinBlitz, phaseOf } from '../features/blitz/blitz';
import { BlitzDraft } from '../features/blitz/components/BlitzDraft';
import { BlitzList } from '../features/blitz/components/BlitzList';
import { BlitzPitch } from '../features/blitz/components/BlitzPitch';
import { BlitzRanking } from '../features/blitz/components/BlitzRanking';
import { BlitzResults } from '../features/blitz/components/BlitzResults';
import { useBlitz } from '../features/blitz/useBlitz';
import { countdown } from '../features/fantasy/countdown';
import { useNow } from '../features/fantasy/hooks/useNow';
import { useCoins } from '../hooks/useCoins';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useModule } from '../hooks/useModule';
import { Screen } from '../next/ui/Screen';
import { PATHS } from './paths';

interface BlitzPageProps {
    user: { uid: string; coins: number };
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const Rules: React.FC = () => {
    const { t } = useTranslation();
    return (
        <ul className="max-w-2xl list-disc space-y-2 ps-5 pt-3">
            {(['draw', 'team', 'points', 'prizes'] as const).map((rule) => <li key={rule}>{t(`blitz.rule.${rule}`)}</li>)}
        </ul>
    );
};

/** Tournois Blitz ouverts et en cours ; `?vue=resultats` : les terminés ; `?tournoi=` ouvre l'un d'eux. */
export const BlitzPage: React.FC<BlitzPageProps> = ({ user, showToast }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('nav.blitz'));
    const coins = useCoins();
    const now = useNow();
    const [searchParams] = useSearchParams();
    const { tournaments, entries } = useBlitz(user.uid);
    const blitz = useModule('blitz_mode');
    const [joining, setJoining] = useState(false);
    const id = searchParams.get('tournoi');

    const showsResults = searchParams.get('vue') === 'resultats';

    const page = (hero: React.ReactNode, content: React.ReactNode, tab: GameTab = showsResults ? 'results' : 'blitz') => (
        <Screen>{hero}<GameTabs selected={tab} />{content}</Screen>
    );
    if (!tournaments || !entries || (!blitz.isOpen && !blitz.isClosed)) return page(<BannerHero title={t('nav.blitz')} />, <p className="px-4 py-10 text-muted lg:px-6">{t('common.loading')}</p>);

    if (!id && showsResults) {
        const done = tournaments.filter((item) => phaseOf(item, now) === 'done');
        const mine = done.flatMap((tournament) => {
            const entry = entries.find((e) => e.tournament_id === tournament.id && e.settled);
            return entry ? [{ tournament, entry }] : [];
        });
        const others = done.filter((item) => !mine.some(({ tournament }) => tournament.id === item.id));
        return page(
            <BannerHero title={t('nav.blitz')} subtitle={t('blitz.intro')} />,
            <>
                {mine.length > 0 ? <BlitzResults results={mine} /> : <Notice title={t('fantasy.noResultsTitle')} text={t('blitz.noResultsText')} />}
                <BlitzList tournaments={others} entries={entries} now={now} phases={['done']} />
            </>
        );
    }
    if (!id) {
        if (blitz.isClosed) return page(<BannerHero title={t('nav.blitz')} subtitle={t('blitz.intro')} />, <ClosedModule module="blitz_mode" />);
        return page(
            <BannerHero title={t('nav.blitz')} subtitle={t('blitz.intro')} />,
            tournaments.every((item) => phaseOf(item, now) === 'done')
                ? (
                    <Notice title={t('blitz.noneTitle')} text={t('blitz.noneText')}>
                        <h3 className="pt-8 text-2xl font-bold">{t('blitz.rulesTitle')}</h3>
                        <Rules />
                        <Link to={PATHS.home} className="mt-6 inline-flex min-h-12 items-center rounded-xs bg-button px-5 font-display text-lg font-bold text-on-button hover:brightness-110">{t('fantasy.soonAction')}</Link>
                    </Notice>
                )
                : <BlitzList tournaments={tournaments} entries={entries} now={now} phases={['open', 'live']} />
        );
    }

    const allLink = <Link to={PATHS.blitz} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline">{t('blitz.all')}</Link>;
    const tournament = tournaments.find((item) => item.id === id);
    if (!tournament) return page(<BannerHero title={t('nav.blitz')} subtitle={allLink} />, <Notice title={t('blitz.notFoundTitle')} text={t('blitz.notFoundText')} />);

    const phase = phaseOf(tournament, now);
    const entry = entries.find((item) => item.tournament_id === id);
    const lineup = entry?.selected_lineup ?? [];
    const figure = (label: string, value: string) => (
        <div className="flex flex-col-reverse"><dt>{label}</dt><dd className="font-display text-3xl leading-tight font-extrabold text-[#ffd21f] md:text-4xl">{value}</dd></div>
    );
    const hero = (
        <BannerHero title={<bdi>{tournament.name}</bdi>} subtitle={allLink}>
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
                {phase === 'open' && figure(t('blitz.start'), countdown(t, tournament.start_time - now))}
                {entry?.settled && figure(t('fantasy.yourRank'), String(entry.rank))}
                {entry?.settled && figure(t('blitz.myScore'), t('fantasy.points', { value: entry.total_score }))}
                {figure(t('blitz.pot'), coins(tournament.prize_pool))}
            </dl>
        </BannerHero>
    );

    if (phase === 'open') {
        // Un tournoi en cours ou terminé reste consultable ; seules l'inscription et l'équipe sont suspendues
        if (blitz.isClosed) return page(hero, <ClosedModule module="blitz_mode" />);
        if (entry) return page(hero, <BlitzDraft key={entry.id} entry={entry} showToast={showToast} />);
        return page(hero, (
            <div className="max-w-2xl px-4 py-8 lg:px-6">
                <h2 className="text-3xl font-extrabold">{t('blitz.rulesTitle')}</h2>
                <Rules />
                <button type="button" onClick={() => setJoining(true)} className="mt-6 min-h-12 rounded-xs bg-button px-6 font-display text-lg font-bold text-on-button hover:brightness-110">
                    {t('blitz.join', { price: coins(tournament.entry_fee) })}
                </button>
                {joining && (
                    <PurchaseDialog
                        title={tournament.name} price={tournament.entry_fee} balance={user.coins} confirmLabel={t('blitz.joinConfirm')}
                        errorText={(error) => t(blitzErrorKey(error))} onClose={() => setJoining(false)}
                        onConfirm={async () => { await joinBlitz(tournament.id); setJoining(false); }}
                    >
                        <p className="pb-4 text-muted">{t('blitz.joinHint')}</p>
                    </PurchaseDialog>
                )}
            </div>
        ));
    }

    const team = lineup.length > 0 && <BlitzPitch lineup={lineup} />;
    if (phase === 'live') {
        return page(hero, (
            <>
                <Notice title={t('blitz.liveTitle')} text={t(team ? 'blitz.liveText' : entry ? 'blitz.liveNoTeam' : 'blitz.liveNotJoined')} />
                {team && <div className="w-full max-w-2xl">{team}</div>}
            </>
        ));
    }
    return page(hero, (
        <div className={`flex-1 ${team ? 'md:grid md:grid-cols-2' : ''}`}>
            <section className="md:border-e md:border-line"><SectionTitle>{t('blitz.ranking')}</SectionTitle><BlitzRanking tournamentId={id} userId={user.uid} /></section>
            {team && <section><SectionTitle>{t('fantasy.team')}</SectionTitle>{team}</section>}
        </div>
    ), 'results');
};
