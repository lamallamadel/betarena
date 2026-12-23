/** Adresses de l'app. Toujours passer par ici plutôt que d'écrire un chemin en dur. */
export const PATHS = {
    home: '/',
    match: (id: string) => `/match/${encodeURIComponent(id)}`,
    competition: (id: number | string) => `/competition/${id}`,
    team: (id: number | string) => `/equipe/${id}`,
    news: '/actualites',
    article: (slug: string) => `/actualites/${slug}`,
    standings: '/classements',
    fantasy: '/fantazia',
    leagues: '/ligues',
    league: (id: string) => `/ligues/${id}`,
    blitz: '/blitz',
    profile: '/profil',
    shop: '/boutique',
    market: '/marche',
    inventory: '/inventaire',
} as const;

/** Anciens noms de vues, encore utilisés par la prop onNavigate des écrans non refaits. */
const VIEW_PATHS: Record<string, string> = {
    HOME: PATHS.home,
    SOCIAL: PATHS.leagues,
    LEADERBOARD: PATHS.standings,
    PROFILE: PATHS.profile,
    SHOP: PATHS.shop,
    MARKETPLACE: PATHS.market,
    INVENTORY: PATHS.inventory,
    FANTASY: PATHS.fantasy,
    BLITZ: PATHS.blitz,
};

export const viewToPath = (view: string): string => VIEW_PATHS[view] ?? PATHS.home;
