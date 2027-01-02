import { useEffect, useState } from 'react';
import { onSnapshot, type DocumentReference } from 'firebase/firestore';

/** Écoute un document. undefined tant que rien n'est arrivé, null s'il n'existe pas. */
export const useLiveDoc = <T,>(build: () => DocumentReference, key: string): T | null | undefined => {
    const [state, setState] = useState<{ key: string; value: T | null } | null>(null);
    useEffect(() => onSnapshot(
        build(),
        (snapshot) => setState({ key, value: snapshot.exists() ? snapshot.data() as T : null }),
        (error) => {
            console.error(`Error fetching ${key}:`, error);
            setState({ key, value: null });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    ), [key]);
    return state?.key === key ? state.value : undefined;
};
