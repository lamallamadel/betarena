import { Card } from '../next/ui/Card';
import { usesNextInterface } from '../next/interfaceChoice';
import React, { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Settings } from 'lucide-react';
import { SettingsModal } from '../components/profile/SettingsModal';
import { SectionTitle } from '../components/ui/SectionTitle';
import { useMyPredictions } from '../features/betting/hooks/useMyPredictions';
import { PredictionHistory } from '../features/profile/components/PredictionHistory';
import { ReferralPanel } from '../features/profile/components/ReferralPanel';
import { predictionStats } from '../features/profile/stats';
import { DailyBonus } from '../features/shop/DailyBonus';
import { useCoins } from '../hooks/useCoins';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLeaderboard } from '../hooks/useLeaderboard';
import { intlLocale } from '../i18n';
import type { RichUserProfile } from '../types/types';
import { levelProgress } from '../utils/levels';
import { PATHS } from './paths';

interface ProfilePageProps {
    user: RichUserProfile;
    lastBonusAt: number;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Écrans absents de la barre de navigation mobile. */
const LINKS = [['nav.shop', PATHS.shop], ['market.title', PATHS.market], ['fantasy.cards', PATHS.inventory], ['nav.standings', PATHS.standings]] as const;

export const ProfilePage: React.FC<ProfilePageProps> = ({ user, lastBonusAt, showToast }) => {
    const { t, i18n } = useTranslation();
    useDocumentTitle(t('nav.profile'));
    const coins = useCoins();
    const { format } = new Intl.NumberFormat(intlLocale(i18n.language));
    const [showSettings, setShowSettings] = useState(false);
    const predictions = Object.values(useMyPredictions(user.uid)).flat();
    const { myRank } = useLeaderboard(user.uid);
    const { level, current, needed } = levelProgress(user.xp);
    const { total, winRate, exactRate } = predictionStats(predictions);
    const rate = (value: number | null) => value === null ? '–' : t('profile.percent', { value });

    const next = usesNextInterface();
    const identity = (<section data-theme={next ? undefined : 'dark'} className={`flex flex-wrap items-center gap-x-6 gap-y-5 border-b border-line px-4 py-7 text-ink lg:px-6 ${next ? 'bg-surface' : 'bg-app'}`}>
                <span aria-hidden="true" className={`grid size-20 shrink-0 place-items-center rounded-full border-4 bg-surface-2 text-4xl ${next ? 'md:max-xl:size-28 md:max-xl:text-6xl xl:size-14 xl:text-3xl' : 'md:size-28 md:text-6xl'} ${user.frame}`}>{user.avatar}</span>
                <div className="min-w-0 flex-1">
                    <h1 className={`leading-tight font-extrabold ${next ? 'break-words text-3xl md:max-xl:text-6xl xl:text-2xl' : 'truncate text-4xl md:text-6xl'}`}><bdi>{user.username}</bdi></h1>
                    <p className="font-display text-xl font-bold text-gold">{coins(user.coins)}</p>
                </div>
                <button type="button" onClick={() => setShowSettings(true)} aria-label={t('settings.title')} className="grid size-12 shrink-0 place-items-center self-start text-muted hover:text-ink"><Settings size={24} /></button>
                <div className="basis-full">
                    <div className="flex justify-between gap-4 pb-2"><span className="font-semibold">{t('profile.level', { level })}</span><span className="text-muted">{t('profile.xp', { current: format(current), needed: format(needed) })}</span></div>
                    <div role="progressbar" aria-label={t('profile.level', { level })} aria-valuenow={current} aria-valuemin={0} aria-valuemax={needed} className="h-2 bg-surface-2"><div className="h-full bg-accent" style={{ width: `${(current / needed) * 100}%` }} /></div>
                </div>
            </section>);
    const stats = (<dl className={`grid grid-cols-2 gap-px border-b border-line bg-line ${next ? 'md:max-xl:grid-cols-4' : 'md:grid-cols-4'}`}>
                {([['total', format(total)], ['winRate', rate(winRate)], ['exactRate', rate(exactRate)], ['rank', myRank === null ? '–' : format(myRank)]] as const).map(([key, value]) => (
                    <div key={key} className="flex flex-col-reverse justify-end bg-surface px-4 py-4"><dt className="label-caps text-muted">{t(`profile.stat.${key}`)}</dt><dd className="font-display text-4xl font-extrabold tabular-nums">{value}</dd></div>
                ))}
            </dl>);
    const links = (<nav aria-label={t('profile.links')} className={`grid grid-cols-2 gap-px border-b border-line bg-line ${next ? 'sm:max-xl:grid-cols-4' : 'sm:grid-cols-4'}`}>
                {LINKS.map(([label, to]) => <Link key={to} to={to} className="flex min-h-14 items-center justify-center bg-surface font-display text-lg font-bold hover:bg-surface-2">{t(label)}</Link>)}
            </nav>);
    const settings = <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} userUid={user.uid} />;
    if (usesNextInterface()) return (
        <div className="mx-auto grid w-full max-w-[92rem] items-start gap-4 p-3 xl:grid-cols-[22rem_minmax(0,1fr)_19rem] xl:p-5">
            {settings}
            <div className="grid min-w-0 gap-4">
                <Card tone="featured">{identity}</Card>
                <Card>{stats}</Card>
                <Card><DailyBonus lastBonusAt={lastBonusAt} showToast={showToast}/></Card>
            </div>
            <Card className="min-w-0" title={t('home.myPredictions')}><PredictionHistory predictions={predictions}/></Card>
            <div className="grid min-w-0 gap-4">
                <Card>{links}</Card>
                {user.referralCode && <Card title={t('profile.referral')}><ReferralPanel code={user.referralCode}/></Card>}
                <Link to={PATHS.about} className="min-h-11 py-2.5 text-center text-sm text-muted hover:text-ink">{t('about.title')}</Link>
            </div>
        </div>
    );
    return (
        <div className="flex flex-1 flex-col bg-surface">
            {settings}{identity}{stats}
            <DailyBonus lastBonusAt={lastBonusAt} showToast={showToast} />
            {links}
            <div className="flex-1 md:grid md:grid-cols-[1fr_20rem] xl:grid-cols-[1fr_26rem]">
                <section className="md:border-e md:border-line"><SectionTitle>{t('home.myPredictions')}</SectionTitle><PredictionHistory predictions={predictions} /></section>
                {user.referralCode && <section><SectionTitle>{t('profile.referral')}</SectionTitle><ReferralPanel code={user.referralCode} /></section>}
            </div>
        </div>
    );
};
