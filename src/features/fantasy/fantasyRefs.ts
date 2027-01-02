import { doc } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';

/** Prix corrigés qui attendent le verrouillage, réservés aux admins : { prices: { id: prix } }. */
export const nextPricesRef = () => doc(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy_private', 'next_prices');

/** Tous les packs de départ, en un seul document : { packs: { id: {...} } }. */
export const starterPacksRef = () => doc(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy', 'packs');
