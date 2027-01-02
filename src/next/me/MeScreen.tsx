import React, { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Settings } from 'lucide-react';
import { SettingsModal } from '../../components/profile/SettingsModal';
import { useMyPredictions } from '../../features/betting/hooks/useMyPredictions';
import { countdown } from '../../features/fantasy/countdown';
import { predictionStats } from '../../features/profile/stats';
import { useDailyBonus } from '../../features/shop/useDailyBonus';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import { intlLocale, LANGUAGES, setLanguage } from '../../i18n';
import { PATHS } from '../../routes/paths';
import type { RichUserProfile } from '../../types/types';
import { levelProgress } from '../../utils/levels';
import { Block } from '../ui/Block';
import { Card } from '../ui/Card';
import { MyPredictions } from './MyPredictions';
import { LatestResults, QuickSettings, ShopPreview } from './SidePanels';

interface MeScreenProps {
    user: RichUserProfile;
    lastBonusAt: number;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Parrainage : l'ami reçoit les pièces à son inscription. */
const Referral: React.FC<{ code: string; className: string }> = ({ code, className }) => {
    const { t } = useTranslation();
    const [message, setMessage] = useState('');
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setMessage(t('league.codeCopied'));
        } catch {
            setMessage(t('profile.copyFailed'));
        }
    };
    return (
        <section className={`rounded-xl bg-action px-4 py-3 text-on-action ${className}`}>
            <h2 className="label-caps font-sans font-semibold">{t('profile.referralLabel')}</h2>
            <p className="pb-2.5 font-display text-xl leading-tight font-extrabold">{t('profile.referralPitch')}</p>
            <button type="button" onClick={copy} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border-2 border-current px-3 font-semibold">
                <bdi dir="ltr">{code}</bdi>{t('profile.copy')}
            </button>
            <p role="status" className="pt-1.5 text-sm empty:hidden">{message}</p>
        </section>
    );
};

/**
 * « Moi » : le joueur et ses chiffres, ses pronostics, puis résultats, boutique et réglages.
 * Téléphone : l'essentiel, le reste derrière la roue et trois raccourcis. Trois colonnes à partir de 1280 px.
 */
export const MeScreen: React.FC<MeScreenProps> = ({ user, lastBonusAt, showToast }) => {
    const { t, i18n } = useTranslation();
    useDocumentTitle(t('nav.profile'));
    const { format } = new Intl.NumberFormat(intlLocale(i18n.language));
    const [showSettings, setShowSettings] = useState(false);
    const predictions = Object.values(useMyPredictions(user.uid)).flat();
    const { myRank } = useLeaderboard(user.uid);
    const bonus = useDailyBonus({ lastBonusAt, showToast });
    const { level, current, needed } = levelProgress(user.xp);
    const percent = Math.floor((current / needed) * 100);
    const { total, winRate, exactWon } = predictionStats(predictions);
    const otherLanguage = LANGUAGES.find(({ code }) => code !== i18n.language) ?? LANGUAGES[0];

    const stats = [
        ['total', format(total)],
        ['winRate', winRate === null ? '–' : t('profile.percent', { value: winRate })],
        ['exactWon', format(exactWon)],
        ['rank', myRank === null ? '–' : t(myRank === 1 ? 'profile.rankFirst' : 'profile.rankNth', { rank: format(myRank) })],
    ] as const;
    // Sur téléphone, les blocs des colonnes se suivent dans une seule liste
    const column = 'max-md:contents md:flex md:min-w-0 md:flex-col md:gap-4';
    const shortcut = 'flex min-h-12 min-w-0 flex-1 items-center justify-center rounded-xl border border-line bg-surface px-2 text-center text-sm leading-tight font-semibold text-ink hover:bg-surface-2 disabled:text-muted';
    return (
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-3 py-3 text-ink md:grid md:max-w-[92rem] md:grid-cols-[17rem_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-5 xl:grid-cols-[18rem_minmax(0,1fr)_20rem] xl:grid-rows-none xl:px-5 xl:py-5">
            <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} userUid={user.uid} />

            <div className={`${column} md:row-span-2 xl:row-span-1`}>
                <header className="relative flex flex-col items-center gap-2 pt-1">
                    <button type="button" onClick={() => setShowSettings(true)} aria-label={t('settings.title')} data-tone="card" className="absolute start-0 top-0 grid size-11 place-items-center rounded-full border border-line bg-surface text-ink hover:bg-surface-2"><Settings size={20} /></button>
                    <span aria-hidden="true" className="relative">
                        <span className={`grid size-22 place-items-center rounded-full border-4 bg-surface-2 font-display text-4xl leading-none font-extrabold ${user.frame === 'border-line' ? 'border-action' : user.frame}`}>
                            {user.avatar === '👤' ? [...user.username.trim()][0]?.toUpperCase() : user.avatar}
                        </span>
                        <span className="absolute -end-0.5 -bottom-0.5 grid h-6 min-w-6 place-items-center rounded-lg bg-action px-1.5 text-sm font-bold text-on-action">{level}</span>
                    </span>
                    <h1 className="max-w-full text-center text-2xl leading-tight font-extrabold wrap-break-word"><bdi>{user.username}</bdi></h1>
                </header>
                <Card>
                    <div className="px-4 py-3">
                        <p className="label-caps flex justify-between gap-3 pb-2 font-semibold"><span>{t('profile.level', { level })}</span><span className="text-accent">{t('profile.toNext', { percent, level: level + 1 })}</span></p>
                        <div role="progressbar" aria-label={t('profile.level', { level })} aria-valuetext={t('profile.xp', { current: format(current), needed: format(needed) })} aria-valuenow={current} aria-valuemin={0} aria-valuemax={needed} className="h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full bg-accent" style={{ width: `${percent}%` }} /></div>
                    </div>
                </Card>
                <dl className="grid grid-cols-2 gap-2.5">
                    {stats.map(([key, value]) => (
                        <Card key={key}>
                            <div className="flex flex-col-reverse justify-end px-3 py-3">
                                <dd className="font-display text-2xl font-extrabold tabular-nums">{value}</dd>
                                <dt className="label-caps whitespace-nowrap text-muted">{t(`profile.stat.${key}`)}</dt>
                            </div>
                        </Card>
                    ))}
                </dl>
                {user.referralCode && <Referral code={user.referralCode} className="" />}
                <Block title={t('shop.bonusTitle')} aside={bonus.wait > 0 && t('profile.bonusNext', { delay: countdown(t, bonus.wait) })} className="max-md:hidden">
                    <Card>
                        <div className="flex flex-col gap-3 px-4 py-3">
                            <div>
                                {bonus.wait > 0 && <p className="font-bold">{t('profile.bonusTaken')}</p>}
                                <p className="text-sm text-muted">{t('shop.bonusText')}</p>
                            </div>
                            {bonus.wait === 0 && <button type="button" onClick={bonus.claim} disabled={bonus.pending} className="min-h-11 rounded-xs bg-button px-4 font-display font-bold text-on-button hover:brightness-110 disabled:bg-surface-2 disabled:text-muted">{t('shop.bonusClaim')}</button>}
                        </div>
                    </Card>
                </Block>
            </div>

            <MyPredictions predictions={predictions} coins={user.coins} />

            <div data-tone="card" className="flex gap-2 md:hidden">
                <Link to={PATHS.shop} className={shortcut}>{t('nav.shop')}</Link>
                <button type="button" onClick={bonus.claim} disabled={bonus.pending || bonus.wait > 0} className={shortcut}>{bonus.wait > 0 ? t('profile.bonusIn', { delay: countdown(t, bonus.wait) }) : t('shop.bonusTitle')}</button>
                <button type="button" onClick={() => setLanguage(otherLanguage.code)} className={shortcut}><span className="sr-only">{t('language.label')} : </span><bdi>{otherLanguage.label}</bdi></button>
            </div>
            <Link to={PATHS.about} className="flex min-h-11 items-center justify-center text-sm text-muted hover:text-ink md:hidden">{t('about.title')}</Link>

            <div className="grid min-w-0 gap-5 max-md:hidden">
                <LatestResults predictions={predictions} />
                <ShopPreview user={user} />
                <QuickSettings onOpenSettings={() => setShowSettings(true)} />
            </div>
        </div>
    );
};
