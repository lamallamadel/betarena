import { usesNextInterface } from '../next/interfaceChoice';
import { useEffect } from 'react';

export const useDocumentTitle = (title?: string) => {
    useEffect(() => {
        const brand = usesNextInterface() ? 'Fantazia' : 'BetArena';
        document.title = title ? `${title} · ${brand}` : brand;
    }, [title]);
};
