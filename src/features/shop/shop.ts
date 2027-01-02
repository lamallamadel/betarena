import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';

/** Articles en vente ; prix et niveaux à garder alignés sur SHOP_CATALOG (functions/src/economy.ts), qui fait foi. */
export const SHOP_ITEMS = [
    { id: 1, type: 'AVATAR', price: 500, minLevel: 1, asset: '🦁' },
    { id: 2, type: 'AVATAR', price: 1200, minLevel: 3, asset: '🥷' },
    { id: 3, type: 'FRAME', price: 800, minLevel: 2, asset: 'border-emerald-500' },
    { id: 4, type: 'FRAME', price: 3000, minLevel: 8, asset: 'border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]' },
] as const;
export type ShopItem = typeof SHOP_ITEMS[number];

/** DAILY_BONUS_COOLDOWN_MS du serveur. */
export const BONUS_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export const buyShopItem = async (itemId: number) => { await httpsCallable(functions, 'buyShopItem')({ itemId }); };
export const equipShopItem = async ({ type, asset }: ShopItem) => { await httpsCallable(functions, 'equipShopItem')({ type, asset }); };
export const claimDailyBonus = async () => (await httpsCallable<void, { bonus: number }>(functions, 'claimDailyBonus')()).data.bonus;
