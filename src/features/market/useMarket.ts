import { collection, orderBy, query, where } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import { useLiveList } from '../../hooks/useLiveList';
import type { Card, MarketListing, Pack } from '../../types/types';

const shared = (name: string) => collection(db, 'artifacts', APP_ID, 'public', 'data', name);

export const usePacks = () => useLiveList<Pack>('packs', () => query(shared('packs')));

/** Annonces en cours, de la plus récente à la plus ancienne. */
export const useListings = () => useLiveList<MarketListing>('market_listings', () =>
    query(shared('market_listings'), where('status', '==', 'ACTIVE'), orderBy('created_at', 'desc')));

export const useMyCards = (userId: string) => useLiveList<Card>(`cards/${userId}`, () =>
    query(collection(db, 'artifacts', APP_ID, 'users', userId, 'cards')));
