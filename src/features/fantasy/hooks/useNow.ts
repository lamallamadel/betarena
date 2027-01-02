import { useEffect, useState } from 'react';

const REFRESH_MS = 5000;

/** Heure actuelle, rafraîchie pour le compte à rebours et le verrouillage à l'heure limite. */
export const useNow = () => {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), REFRESH_MS);
        return () => window.clearInterval(timer);
    }, []);
    return now;
};
