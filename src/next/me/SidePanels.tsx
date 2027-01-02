import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PredictionLabel } from '../../features/match/components/PredictionLabel';
import { useMatchesByIds } from '../../features/match/hooks/useMatchesByIds';
import { SHOP_ITEMS } from '../../features/shop/shop';
import { useCoins } from '../../hooks/useCoins';
import { useLogout } from '../../hooks/useLogout';
import { NEXT_THEMES, setTheme, useTheme } from '../../hooks/useTheme';
import { LANGUAGES, setLanguage } from '../../i18n';
import { PATHS } from '../../routes/paths';
import type { Prediction, RichUserProfile } from '../../types/types';
import { Block } from '../ui/Block';
import { Card } from '../ui/Card';
import { CoinsChange } from './CoinsChange';

const RESULTS = 3;

/** Derniers résultats, les mêmes que sous la cloche. */
export const LatestResults: React.FC<{ predictions: Prediction[] }> = ({ predictions }) => {
    const { t } = useTranslation();
    const results = predictions.filter((p) => p.status !== 'PENDING' && p.resolvedAt).sort((a, b) => b.resolvedAt! - a.resolvedAt!).slice(0, RESULTS);
    const matches = useMatchesByIds(results.map((p) => p.matchId));
    const title = ({ status, type }: Prediction) => t(status === 'VOID' ? 'bet.refunded' : status === 'LOST' ? 'profile.result.lost' : type === 'EXACT_SCORE' ? 'profile.result.exact' : 'profile.result.won');
    return (
        <Block title={t('header.notifications')}>
            <Card>
                {results.length === 0
                    ? <p className="p-4 text-muted">{t('notifications.empty')}</p>
                    : (
                        <ul className="divide-y divide-line">
                            {results.map((p) => {
                                const match = matches[p.matchId];
                                return (
                                    <li key={p.id}>
                                        <Link to={PATHS.match(p.matchId)} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 hover:bg-surface-2">
                                            <span className="min-w-0">
                                                <span className="block font-semibold">{title(p)}</span>
                                                {match && <span className="block text-sm text-muted"><bdi>{match.home}</bdi> – <bdi>{match.away}</bdi> · <PredictionLabel match={match} prediction={p} /></span>}
                                            </span>
                                            {p.status !== 'VOID' && <CoinsChange prediction={p} />}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
            </Card>
        </Block>
    );
};

/** Vitrine de la boutique : l'achat et l'équipement se font sur sa page. */
export const ShopPreview: React.FC<{ user: RichUserProfile }> = ({ user }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const owned = (user.inventory ?? []).map(String);
    const state = (item: typeof SHOP_ITEMS[number]) => {
        if (owned.includes(String(item.id))) return t((item.type === 'AVATAR' ? user.avatar : user.frame) === item.asset ? 'shop.equipped' : 'profile.owned');
        return user.level < item.minLevel ? t('shop.locked', { level: item.minLevel }) : coins(item.price);
    };
    return (
        <Block title={t('nav.shop')} aside={<Link to={PATHS.shop} className="hover:text-ink">{t('profile.shopAll')}</Link>}>
            <ul className="grid grid-cols-2 gap-2">
                {SHOP_ITEMS.map((item) => (
                    <li key={item.id}>
                        <Card className="h-full">
                            <Link to={PATHS.shop} className="flex h-full min-h-16 items-center gap-2.5 p-2.5 hover:bg-surface-2">
                                <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full border-3 bg-surface-2 text-xl ${item.type === 'FRAME' ? item.asset : 'border-transparent'}`}>{item.type === 'AVATAR' && item.asset}</span>
                                <span className="min-w-0">
                                    <span className="block text-sm leading-tight font-semibold">{t(`shop.item.${item.id}`)}</span>
                                    <span className="block text-xs text-muted">{state(item)}</span>
                                </span>
                            </Link>
                        </Card>
                    </li>
                ))}
            </ul>
            <p className="px-1 pt-2 text-sm text-muted">{t('profile.shopNote')}</p>
        </Block>
    );
};

const Options = <T extends string>({ label, value, options, onChange }: { label: string; value: string; options: readonly { code: T; label: string }[]; onChange: (value: T) => void }) => (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-3 py-2 ps-4 pe-2.5">
        <span className="font-semibold">{label}</span>
        <span className="flex rounded-lg bg-surface-2 p-0.5">
            {options.map((option) => (
                <button key={option.code} type="button" aria-pressed={value === option.code} onClick={() => onChange(option.code)} className={`min-h-9 rounded-lg px-2.5 text-sm font-semibold ${value === option.code ? 'bg-strong text-on-strong' : 'text-muted hover:text-ink'}`}>{option.label}</button>
            ))}
        </span>
    </div>
);

/** Réglages courants ; les autres (suppression du compte, interface actuelle) restent derrière la roue. */
export const QuickSettings: React.FC<{ onOpenSettings: () => void }> = ({ onOpenSettings }) => {
    const { t, i18n } = useTranslation();
    const theme = useTheme();
    const logout = useLogout();
    const { user, isAnonymous } = useAuth();
    const row = 'flex min-h-12 w-full items-center justify-between gap-3 px-4 text-start font-semibold hover:bg-surface-2';
    const arrow = <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted rtl:-scale-x-100" />;
    return (
        <Block title={t('profile.settings')}>
            <Card>
                <div className="divide-y divide-line">
                    <Options label={t('theme.label')} value={theme} options={NEXT_THEMES.map((code) => ({ code, label: t(`theme.${code}`) }))} onChange={setTheme} />
                    <Options label={t('language.label')} value={i18n.language} options={LANGUAGES} onChange={setLanguage} />
                    <button type="button" onClick={onOpenSettings} className={row}>
                        {t('settings.account')}
                        <bdi className="min-w-0 truncate text-sm font-normal text-muted">{isAnonymous ? t('profile.notLinked') : user?.email ?? t('settings.linked')}</bdi>
                    </button>
                    <Link to={PATHS.fantasyRules} className={row}>{t('fantasy.howTitle')}{arrow}</Link>
                    <Link to={PATHS.about} className={row}>{t('about.title')}{arrow}</Link>
                    <button type="button" onClick={logout} className={row}>{t('settings.logout')}{arrow}</button>
                </div>
            </Card>
        </Block>
    );
};
