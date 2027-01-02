import { Screen } from '../next/ui/Screen';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageTitle } from '../components/ui/PageTitle';
import { PurchaseDialog } from '../components/ui/PurchaseDialog';
import { SectionTitle } from '../components/ui/SectionTitle';
import { DailyBonus } from '../features/shop/DailyBonus';
import { buyShopItem, equipShopItem, SHOP_ITEMS, type ShopItem } from '../features/shop/shop';
import { useCoins } from '../hooks/useCoins';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { RichUserProfile } from '../types/types';
import { closedErrorKey } from '../utils/closedError';

interface ShopPageProps {
    user: RichUserProfile;
    lastBonusAt: number;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({ user, lastBonusAt, showToast }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('nav.shop'));
    const coins = useCoins();
    const [buying, setBuying] = useState<ShopItem | null>(null);
    const [equipping, setEquipping] = useState(false);
    const owned = (user.inventory ?? []).map(String);

    const equip = async (item: ShopItem) => {
        setEquipping(true);
        try {
            await equipShopItem(item);
            showToast(t('shop.equipDone'));
        } catch (error) {
            console.error('Equip error:', error);
            showToast(t(closedErrorKey(error) ?? 'shop.failed'), 'error');
        } finally {
            setEquipping(false);
        }
    };

    const action = (item: ShopItem) => {
        const button = 'min-h-11 rounded-xs px-4 font-display text-lg font-bold';
        const name = t(`shop.item.${item.id}`);
        if (owned.includes(String(item.id))) {
            const isEquipped = (item.type === 'AVATAR' ? user.avatar : user.frame) === item.asset;
            return isEquipped
                ? <span className="font-semibold text-accent">{t('shop.equipped')}</span>
                : <button type="button" disabled={equipping} onClick={() => equip(item)} aria-label={`${t('shop.equip')} : ${name}`} className={`${button} bg-surface-2 hover:bg-line`}>{t('shop.equip')}</button>;
        }
        if (user.level < item.minLevel) return <span className="text-end text-muted">{t('shop.locked', { level: item.minLevel })}<span className="block font-semibold">{coins(item.price)}</span></span>;
        return <button type="button" onClick={() => setBuying(item)} aria-label={`${name}, ${coins(item.price)}`} className={`${button} bg-button text-on-button hover:brightness-110`}>{coins(item.price)}</button>;
    };

    return (
        <Screen>
            <PageTitle title={t('nav.shop')} intro={t('shop.intro')} />
            <DailyBonus lastBonusAt={lastBonusAt} showToast={showToast} />
            <div className="md:grid md:grid-cols-2">
                {(['AVATAR', 'FRAME'] as const).map((type) => (
                    <section key={type} className="border-line md:border-e">
                        <SectionTitle>{t(`shop.type.${type}`)}</SectionTitle>
                        <ul className="divide-y divide-line border-b border-line">
                            {SHOP_ITEMS.filter((item) => item.type === type).map((item) => (
                                <li key={item.id} className="flex min-h-24 items-center gap-4 px-4 py-3">
                                    <span aria-hidden="true" className={`grid size-16 shrink-0 place-items-center rounded-full border-4 bg-surface-2 text-3xl ${type === 'FRAME' ? item.asset : 'border-line'}`}>{type === 'AVATAR' ? item.asset : user.avatar}</span>
                                    <span className="min-w-0 flex-1 font-display text-2xl leading-tight font-bold">{t(`shop.item.${item.id}`)}</span>
                                    {action(item)}
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
            {buying && (
                <PurchaseDialog
                    title={t(`shop.item.${buying.id}`)} price={buying.price} balance={user.coins} confirmLabel={t('shop.buy')} errorText={(error) => t(closedErrorKey(error) ?? 'shop.failed')} onClose={() => setBuying(null)}
                    onConfirm={async () => { await buyShopItem(buying.id); setBuying(null); showToast(t('shop.bought')); }}
                />
            )}
        </Screen>
    );
};
