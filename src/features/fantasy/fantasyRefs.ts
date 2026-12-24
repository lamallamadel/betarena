import { doc } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';

/** Tous les packs de départ, en un seul document : { packs: { id: {...} } }. */
export const starterPacksRef = () => doc(db, 'artifacts', APP_ID, 'public', 'data', 'fantasy', 'packs');
