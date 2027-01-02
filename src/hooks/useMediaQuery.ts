import { useCallback, useSyncExternalStore } from 'react';

export const useMediaQuery = (media: string) => {
    const subscribe = useCallback((onChange: () => void) => {
        const list = window.matchMedia(media);
        list.addEventListener('change', onChange);
        return () => list.removeEventListener('change', onChange);
    }, [media]);
    return useSyncExternalStore(subscribe, () => window.matchMedia(media).matches);
};
