import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ClosedModule } from '../components/layout/ClosedModule';
import { GameTabs } from '../components/layout/GameTabs';
import { Dialog } from '../components/ui/Dialog';
import { Notice } from '../components/ui/Notice';
import { PageTitle } from '../components/ui/PageTitle';
import { PurchaseDialog } from '../components/ui/PurchaseDialog';
import { SectionTitle } from '../components/ui/SectionTitle';
import { POSITIONS } from '../features/fantasy/team';
import { ALL_CARDS, matchesFilter } from '../features/market/cardFilter';
import { CardFilters, FILTER_SELECT } from '../features/market/components/CardFilters';
import { CardGrid, CardTile } from '../features/market/components/CardTile';
import { buyListing, buyPack, marketErrorKey } from '../features/market/marketActions';
import { useListings, usePacks } from '../features/market/useMarket';
import { useCoins } from '../hooks/useCoins';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useModule } from '../hooks/useModule';
import type { Card, CardScarcity, MarketListing, Pack } from '../types/types';
import { PATHS } from './paths';

interface MarketPageProps {
    user: { uid: string; coins: number };
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const BUY = 'min-h-11 rounded-xs bg-accent px-4 font-display text-lg font-bold text-on-accent hover:brightness-110 disabled:bg-surface-2 disabled:text-muted disabled:brightness-100';

const countByScarcity = (pack: Pack) => {
    const counts = new Map<CardScarcity, number>();
    pack.contents.forEach((c) => counts.set(c.scarcity, (counts.get(c.scarcity) ?? 0) + c.count));
    return [...counts];
};
const hasEveryPosition = (pack: Pack) => POSITIONS.every((position) => pack.contents.some((c) => c.position === position));

/** Packs vendus par la banque, puis cartes vendues par les joueurs. `?tri=prix` : les moins chères d'abord. */
export const MarketPage: React.FC<MarketPageProps> = ({ user, showToast }) => {
    const { t } = useTranslation();
    useDocumentTitle(t('market.title'));
    const coins = useCoins();
    const market = useModule('marketplace');
    const packs = usePacks();
    const listings = useListings();
    const [filter, setFilter] = useState(ALL_CARDS);
    const [searchParams, setSearchParams] = useSearchParams();
    const [pack, setPack] = useState<Pack | null>(null);
    const [listing, setListing] = useState<MarketListing | null>(null);
    const [received, setReceived] = useState<Card[] | null>(null);

    const byPrice = searchParams.get('tri') === 'prix';
    const shown = (listings ?? []).filter((l) => matchesFilter(l.card, filter));
    if (byPrice) shown.sort((a, b) => a.price - b.price);
    const errorText = (error: unknown) => t(marketErrorKey(error));

    const header = (
        <>
            <PageTitle title={t('market.title')} intro={t('market.intro')}>
                <Link to={PATHS.inventory} className="inline-flex min-h-12 items-center rounded-xs bg-surface-2 px-5 font-display text-lg font-bold hover:bg-line">{t('market.seeMine')}</Link>
            </PageTitle>
            <GameTabs selected="cards" />
        </>
    );
    if (!market.isOpen) {
        return (
            <div className="flex flex-1 flex-col bg-surface">
                {header}
                {market.isClosed ? <ClosedModule module="marketplace" /> : <p className="px-4 py-10 text-muted">{t('common.loading')}</p>}
            </div>
        );
    }

    return (
        <div className="flex flex-1 flex-col bg-surface">
            {header}

            <section>
                <SectionTitle>{t('market.packs')}</SectionTitle>
                {packs === null && <p className="border-b border-line px-4 py-6 text-muted">{t('common.loading')}</p>}
                {packs?.length === 0 && <p className="border-b border-line px-4 py-6 text-muted">{t('market.noPacks')}</p>}
                <ul className="grid sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {packs?.map((p) => (
                        <li key={p.id} className="flex flex-col gap-3 border-e border-b border-line p-4">
                            <div>
                                <h3 className="text-2xl font-bold"><bdi>{p.name}</bdi></h3>
                                <p className="text-muted">{countByScarcity(p).map(([scarcity, count]) => t('market.packContent', { count, scarcity: t(`market.scarcity.${scarcity}`) })).join(' · ')}</p>
                                {hasEveryPosition(p) && <p className="text-muted">{t('market.packTeam')}</p>}
                            </div>
                            <div className="mt-auto flex items-center justify-between gap-3">
                                <span className="text-sm text-muted">{p.stock > 0 ? t('market.stock', { count: p.stock }) : t('market.soldOut')}</span>
                                <button type="button" disabled={p.stock <= 0} onClick={() => setPack(p)} aria-label={`${p.name}, ${coins(p.price)}`} className={BUY}>{coins(p.price)}</button>
                            </div>
                        </li>
                    ))}
                </ul>
            </section>

            <section>
                <SectionTitle>{t('market.listings')}</SectionTitle>
                {listings === null && <p className="px-4 py-6 text-muted">{t('common.loading')}</p>}
                {listings?.length === 0 && <Notice title={t('market.noListingsTitle')} text={t('market.noListingsText')} />}
                {listings !== null && listings.length > 0 && (
                    <>
                        <CardFilters filter={filter} onChange={setFilter}>
                            <select aria-label={t('market.sort')} value={byPrice ? 'prix' : ''} onChange={(e) => setSearchParams(e.target.value ? { tri: e.target.value } : {}, { replace: true })} className={FILTER_SELECT}>
                                <option value="">{t('market.sortRecent')}</option>
                                <option value="prix">{t('market.sortPrice')}</option>
                            </select>
                        </CardFilters>
                        {shown.length === 0
                            ? <p className="px-4 py-10 text-muted">{t('market.noMatch')}</p>
                            : (
                                <CardGrid>
                                    {shown.map((l) => (
                                        <CardTile key={l.id} card={l.card}>
                                            <span className="min-w-0 truncate text-sm text-muted">{l.seller_id === user.uid ? t('market.yours') : <>{t('market.soldBy')} <bdi>{l.seller_pseudo}</bdi></>}</span>
                                            {l.seller_id === user.uid
                                                ? <span className="font-display text-lg font-bold text-gold">{coins(l.price)}</span>
                                                : <button type="button" onClick={() => setListing(l)} aria-label={`${l.card.player.name}, ${coins(l.price)}`} className={BUY}>{coins(l.price)}</button>}
                                        </CardTile>
                                    ))}
                                </CardGrid>
                            )}
                    </>
                )}
            </section>

            {pack && (
                <PurchaseDialog
                    title={pack.name} price={pack.price} balance={user.coins} confirmLabel={t('market.buyPack')} errorText={errorText} onClose={() => setPack(null)}
                    onConfirm={async () => { setReceived(await buyPack(pack.id)); setPack(null); }}
                />
            )}
            {listing && (
                <PurchaseDialog
                    title={listing.card.player.name} price={listing.price} balance={user.coins} confirmLabel={t('market.buyCard')} errorText={errorText} onClose={() => setListing(null)}
                    onConfirm={async () => { await buyListing(listing.id); setListing(null); showToast(t('market.bought', { name: listing.card.player.name })); }}
                />
            )}
            {received && <Dialog title={t('market.received')} onClose={() => setReceived(null)}><ul>{received.map((card) => <CardTile key={card.id} card={card} />)}</ul></Dialog>}
        </div>
    );
};
