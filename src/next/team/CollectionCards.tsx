import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Jersey } from '../../features/fantasy/components/Jersey';
import { SCARCITY_COLORS } from '../../features/market/scarcity';
import { useListings, useMyCards, usePacks } from '../../features/market/useMarket';
import { useCoins } from '../../hooks/useCoins';
import { useModule } from '../../hooks/useModule';
import { PATHS } from '../../routes/paths';
import { Card } from '../ui/Card';

const SHOWN_CARDS = 6;
const SHOWN_LISTINGS = 3;
const TITLE = 'px-4 pt-3 text-lg leading-tight font-bold';
const COUNT = 'px-4 pb-1 font-display text-3xl leading-tight font-extrabold tabular-nums';
const MORE = 'mt-auto flex min-h-12 items-center border-t border-line px-4 font-semibold text-accent hover:bg-surface-2';
const surname = (name: string) => name.replace(/^\S+\s+/, '');

/**
 * Mes cartes et le marché des cartes. Téléphone : deux repères côte à côte, chacun ouvre sa page.
 * Ordinateur : les premières cartes et les premières offres sont visibles sans changer d'écran.
 */
export const CollectionCards: React.FC<{ userId: string }> = ({ userId }) => {
    const { t } = useTranslation();
    const coins = useCoins();
    const market = useModule('marketplace');
    const cards = useMyCards(userId);
    const packs = usePacks();
    const listings = useListings();
    const inStock = (packs ?? []).filter((pack) => pack.stock > 0);
    const row = 'flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-surface-2';

    return (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-1 xl:gap-4">
            <Card className={`flex flex-col ${market.isOpen ? '' : 'col-span-full'}`}>
                <h2 className={TITLE}>{t('fantasy.cards')}</h2>
                <p className={COUNT}>{cards?.length ?? '–'}</p>
                {cards?.length === 0 && <p className="px-4 pb-3 text-sm text-muted max-xl:hidden">{t('market.noCardsText')}</p>}
                {cards !== null && cards.length > 0 && (
                    <ul className="grid grid-cols-3 gap-2 px-4 pb-3 max-xl:hidden">
                        {cards.slice(0, SHOWN_CARDS).map((card) => (
                            <li key={card.id} className="flex min-w-0 flex-col items-center rounded-lg bg-surface-2 px-1.5 py-2 text-center">
                                <Jersey club={card.player.club} className="size-9" />
                                <bdi className="max-w-full truncate text-sm font-semibold">{surname(card.player.name)}</bdi>
                                <span className={`text-xs font-semibold ${SCARCITY_COLORS[card.scarcity]}`}>{t(`market.scarcity.${card.scarcity}`)}</span>
                            </li>
                        ))}
                    </ul>
                )}
                <Link to={PATHS.inventory} className={MORE}>{t('myTeam.seeAll')}<span className="sr-only"> : {t('fantasy.cards')}</span></Link>
            </Card>

            {market.isOpen && (
                <Card className="flex flex-col">
                    <h2 className={TITLE}>{t('market.title')}</h2>
                    <p className={COUNT}>{listings && packs ? listings.length + inStock.length : '–'}</p>
                    {listings?.length === 0 && inStock.length === 0 && <p className="px-4 pb-3 text-sm text-muted max-xl:hidden">{t('market.noListingsTitle')}</p>}
                    <ul className="divide-y divide-line border-t border-line empty:hidden max-xl:hidden">
                        {inStock.slice(0, 1).map((pack) => (
                            <li key={pack.id}>
                                <Link to={PATHS.market} className={row}>
                                    <span className="min-w-0 flex-1">
                                        <bdi className="block truncate font-semibold">{pack.name}</bdi>
                                        <span className="block text-sm text-muted">{t('myTeam.packLabel')} · {t('market.stock', { count: pack.stock })}</span>
                                    </span>
                                    <span className="shrink-0 font-display text-lg font-bold text-gold">{coins(pack.price)}</span>
                                </Link>
                            </li>
                        ))}
                        {(listings ?? []).slice(0, SHOWN_LISTINGS).map((listing) => (
                            <li key={listing.id}>
                                <Link to={PATHS.market} className={row}>
                                    <Jersey club={listing.card.player.club} className="size-9" />
                                    <span className="min-w-0 flex-1">
                                        <bdi className="block truncate font-semibold">{listing.card.player.name}</bdi>
                                        <span className="block truncate text-sm text-muted">
                                            <span className={SCARCITY_COLORS[listing.card.scarcity]}>{t(`market.scarcity.${listing.card.scarcity}`)}</span>
                                            {' · '}{listing.seller_id === userId ? t('market.yours') : <>{t('market.soldBy')} <bdi>{listing.seller_pseudo}</bdi></>}
                                        </span>
                                    </span>
                                    <span className="shrink-0 font-display text-lg font-bold text-gold">{coins(listing.price)}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Link to={PATHS.market} className={MORE}>{t('myTeam.seeAll')}<span className="sr-only"> : {t('market.title')}</span></Link>
                </Card>
            )}
        </div>
    );
};
