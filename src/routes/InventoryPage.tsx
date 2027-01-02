import React, { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { GameTabs } from '../components/layout/GameTabs';
import { Notice } from '../components/ui/Notice';
import { PageTitle } from '../components/ui/PageTitle';
import { ALL_CARDS, matchesFilter } from '../features/market/cardFilter';
import { CardFilters } from '../features/market/components/CardFilters';
import { CardGrid, CardTile } from '../features/market/components/CardTile';
import { SellDialog } from '../features/market/components/SellDialog';
import { cancelListing, marketErrorKey } from '../features/market/marketActions';
import { useListings, useMyCards } from '../features/market/useMarket';
import { useCoins } from '../hooks/useCoins';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useModule } from '../hooks/useModule';
import type { Card } from '../types/types';
import { Screen } from '../next/ui/Screen';
import { PATHS } from './paths';

interface InventoryPageProps {
    userId: string;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

/** Mes cartes : filtrer, mettre en vente, retirer de la vente. */
export const InventoryPage: React.FC<InventoryPageProps> = ({ userId, showToast }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('fantasy.cards'));
    const coins = useCoins();
    const cards = useMyCards(userId);
    const listings = useListings();
    const market = useModule('marketplace');
    const [filter, setFilter] = useState(ALL_CARDS);
    const [selling, setSelling] = useState<Card | null>(null);
    const [withdrawing, setWithdrawing] = useState<string | null>(null);

    const shown = cards?.filter((card) => matchesFilter(card, filter)) ?? [];
    const withdraw = async (listingId: string) => {
        setWithdrawing(listingId);
        try {
            await cancelListing(listingId);
            showToast(t('market.withdrawn'));
        } catch (error) {
            console.error('Withdraw error:', error);
            showToast(t(marketErrorKey(error)), 'error');
        } finally {
            setWithdrawing(null);
        }
    };

    const action = (card: Card) => {
        const button = 'min-h-11 rounded-xs bg-surface-2 px-4 font-semibold hover:bg-line disabled:text-muted';
        if (card.is_mock) return <span className="text-sm text-muted">{t('market.testCard')}</span>;
        if (!card.is_locked && !market.isOpen) return null;
        if (!card.is_locked) return <button type="button" onClick={() => setSelling(card)} aria-label={t('market.sellTitle', { name: card.player.name })} className={button}>{t('market.sell')}</button>;
        const listing = listings?.find((l) => l.card_id === card.id && l.seller_id === userId);
        return (
            <>
                <span className="font-semibold">{listing ? t('market.onSaleAt', { price: coins(listing.price) }) : t('fantasy.forSale')}</span>
                {listing && <button type="button" disabled={withdrawing === listing.id} onClick={() => withdraw(listing.id)} className={button}>{t('market.withdraw')}</button>}
            </>
        );
    };

    return (
        <Screen>
            <PageTitle title={t('fantasy.cards')} intro={t('market.cardsIntro')}>
                {/* Sans carte, le message de la page porte déjà ce lien */}
                {market.isOpen && cards !== null && cards.length > 0 && <Link to={PATHS.market} className="inline-flex min-h-12 items-center rounded-xs bg-surface-2 px-5 font-display text-lg font-bold hover:bg-line">{t('market.title')}</Link>}
            </PageTitle>
            <GameTabs selected="cards" />
            {market.isClosed && <p className="border-b border-line px-4 py-4 lg:px-6"><strong>{t('closed.marketplace.title')}.</strong> {t('closed.marketplace.text')}</p>}
            {cards === null && <p className="px-4 py-10 text-muted">{t('common.loading')}</p>}
            {cards?.length === 0 && (
                <Notice title={t('market.noCardsTitle')} text={t('market.noCardsText')}>
                    {market.isOpen && <Link to={PATHS.market} className="mt-5 inline-flex min-h-12 items-center rounded-xs bg-accent px-5 font-display text-lg font-bold text-on-accent hover:brightness-110">{t('fantasy.getCards')}</Link>}
                </Notice>
            )}
            {cards !== null && cards.length > 0 && (
                <>
                    <CardFilters filter={filter} onChange={setFilter} />
                    {shown.length === 0
                        ? <p className="px-4 py-10 text-muted">{t('market.noMatch')}</p>
                        : <CardGrid>{shown.map((card) => <CardTile key={card.id} card={card}>{action(card)}</CardTile>)}</CardGrid>}
                </>
            )}
            {selling && market.isOpen && <SellDialog card={selling} onClose={() => setSelling(null)} onSold={() => { setSelling(null); showToast(t('market.listed')); }} />}
        </Screen>
    );
};
