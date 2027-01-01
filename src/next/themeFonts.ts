import type { NextTheme } from '../hooks/useTheme';

/**
 * Polices latines de chaque thème, servies par l'app et chargées seulement pour le thème affiché.
 * L'arabe garde Cairo et Changa (src/fonts.ts), qui suivent dans la liste de polices de chaque thème.
 */
const plexSans = () => [
    import('@fontsource/ibm-plex-sans/400.css'),
    import('@fontsource/ibm-plex-sans/500.css'),
    import('@fontsource/ibm-plex-sans/600.css'),
    import('@fontsource/ibm-plex-sans/700.css'),
];

const FONTS: Record<NextTheme, () => Promise<unknown>[]> = {
    // wdth : les titres se resserrent, comme la police condensée de l'interface actuelle
    jeu: () => [import('@fontsource-variable/bricolage-grotesque/wdth.css'), import('@fontsource-variable/dm-sans/wght.css')],
    jour: () => [import('@fontsource-variable/source-serif-4/wght.css'), ...plexSans()],
    nuit: plexSans,
};

/** Sans réseau, le thème s'affiche avec la police du système : rien à signaler au joueur. */
export const loadThemeFonts = (theme: NextTheme) => {
    Promise.all(FONTS[theme]()).catch(() => undefined);
};
