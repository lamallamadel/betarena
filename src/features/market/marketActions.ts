import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';
import type { Card } from '../../types/types';
import { closedErrorKey } from '../../utils/closedError';

/** Taxe prélevée sur le vendeur (RG-L02), comme dans functions/src/marketplace.ts. */
export const MARKET_TAX_RATE = 0.1;
export const netForSeller = (price: number) => Math.floor(price * (1 - MARKET_TAX_RATE));

export const buyPack = async (packId: string) =>
    (await httpsCallable<{ packId: string }, { cards: Card[] }>(functions, 'buyPack')({ packId })).data.cards;

export const buyListing = async (listingId: string) => { await httpsCallable(functions, 'buyMarketListing')({ listingId }); };
export const listCard = async (cardId: string, price: number) => { await httpsCallable(functions, 'listCard')({ cardId, price }); };
export const cancelListing = async (listingId: string) => { await httpsCallable(functions, 'cancelListing')({ listingId }); };

/** Clé de traduction du refus renvoyé par le serveur, dont les messages sont en anglais. */
export const marketErrorKey = (error: unknown) => {
    const closed = closedErrorKey(error);
    if (closed) return closed;
    const { code = '', message = '' } = error as { code?: string; message?: string };
    if (code === 'functions/resource-exhausted') return 'market.error.tooMany';
    if (message.includes('Insufficient')) return 'purchase.notEnough';
    if (message.includes('Pack')) return 'market.error.soldOut';
    if (/active|longer|Listing not found/.test(message)) return 'market.error.gone';
    if (message.includes('locked')) return 'market.error.locked';
    return 'market.error.other';
};
