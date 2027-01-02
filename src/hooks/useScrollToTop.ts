import { useEffect } from 'react';
import { useNavigationType } from 'react-router';

/** Nouvelle page : on repart d'en haut. Retour arrière : le navigateur garde la position. */
export const useScrollToTop = (pathname: string) => {
    const navigationType = useNavigationType();
    useEffect(() => {
        if (navigationType !== 'POP') window.scrollTo(0, 0);
    }, [pathname, navigationType]);
};
