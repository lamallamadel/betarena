/**
 * Nouvelle interface, en construction : elle ne s'affiche qu'après un passage par l'adresse d'essai.
 * Le choix reste sur l'appareil, jusqu'au retour par l'adresse de l'interface actuelle.
 */
const STORAGE_KEY = 'fantazia_interface';
const PARAM = 'interface';
const NEXT = 'nouvelle';
const CURRENT = 'ancienne';

export const NEXT_INTERFACE_URL = `/?${PARAM}=${NEXT}`;
export const CURRENT_INTERFACE_URL = `/?${PARAM}=${CURRENT}`;

/** À appeler avant le premier affichage : lit le choix dans l'adresse, le garde, puis le retire de l'adresse. */
export const applyInterfaceChoice = () => {
    const url = new URL(window.location.href);
    const asked = url.searchParams.get(PARAM);
    if (asked !== NEXT && asked !== CURRENT) return;
    if (asked === NEXT) localStorage.setItem(STORAGE_KEY, NEXT);
    else localStorage.setItem(STORAGE_KEY, CURRENT);
    url.searchParams.delete(PARAM);
    window.history.replaceState(window.history.state, '', url);
};

export const usesNextInterface = () => (localStorage.getItem(STORAGE_KEY) ?? (import.meta.env.VITE_FANTAZIA_DEFAULT === 'true' ? NEXT : CURRENT)) === NEXT;
