import { PATHS } from '../routes/paths';

/**
 * Rangement de la nouvelle interface : cinq entrées, les mêmes sur téléphone et sur ordinateur,
 * et les rubriques de chacune. Les adresses ne changent pas : un lien déjà partagé ouvre la même page.
 */
/** La première rubrique d'une entrée est celle qu'ouvre le menu. Les libellés sont des clés de traduction. */
export const SECTIONS = [
    {
        id: 'direct', label: 'menu.direct',
        entries: [
            { id: 'matches', label: 'menu.matches', to: PATHS.home },
            { id: 'standings', label: 'nav.standings', to: PATHS.standings },
            { id: 'news', label: 'nav.newsShort', to: PATHS.news },
        ],
    },
    {
        id: 'team', label: 'menu.team',
        entries: [
            { id: 'fantasy', label: 'menu.squad', to: PATHS.fantasy },
            { id: 'blitz', label: 'nav.blitz', to: PATHS.blitz },
            { id: 'cards', label: 'fantasy.cards', to: PATHS.inventory },
            { id: 'market', label: 'menu.market', to: PATHS.market },
        ],
    },
    {
        id: 'rankings', label: 'menu.rankings',
        entries: [
            { id: 'fantasy', label: 'nav.fantasy', to: PATHS.fantasyRanking },
            { id: 'blitz', label: 'nav.blitz', to: PATHS.blitzResults },
            { id: 'richest', label: 'menu.richest', to: PATHS.richest },
        ],
    },
    {
        id: 'friends', label: 'menu.friends',
        entries: [{ id: 'leagues', label: 'nav.leagues', to: PATHS.leagues }],
    },
    {
        id: 'me', label: 'menu.me',
        entries: [
            { id: 'profile', label: 'nav.profile', to: PATHS.profile },
            { id: 'shop', label: 'nav.shop', to: PATHS.shop },
        ],
    },
] as const;

export type Section = typeof SECTIONS[number];
export type SectionId = Section['id'];
export interface Place { section: SectionId; entry: string }

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/** Entrée et rubrique d'une adresse ; null pour une adresse inconnue. */
export const placeOf = (pathname: string, search = ''): Place | null => {
    const view = new URLSearchParams(search).get('vue');
    if (pathname === '/' || under(pathname, '/match')) return { section: 'direct', entry: 'matches' };
    if (under(pathname, '/competition') || under(pathname, '/equipe')) return { section: 'direct', entry: 'standings' };
    if (under(pathname, PATHS.standings)) return view === 'joueurs' ? { section: 'rankings', entry: 'richest' } : { section: 'direct', entry: 'standings' };
    if (under(pathname, PATHS.news)) return { section: 'direct', entry: 'news' };
    // Le classement Fantazia et le détail de ses points sont des classements, pas la composition de l'équipe
    if (under(pathname, PATHS.fantasyRanking) || (pathname === PATHS.fantasy && view === 'resultats')) return { section: 'rankings', entry: 'fantasy' };
    if (under(pathname, PATHS.fantasy)) return { section: 'team', entry: 'fantasy' };
    if (under(pathname, PATHS.blitz)) return view === 'resultats' ? { section: 'rankings', entry: 'blitz' } : { section: 'team', entry: 'blitz' };
    if (under(pathname, PATHS.inventory)) return { section: 'team', entry: 'cards' };
    if (under(pathname, PATHS.market)) return { section: 'team', entry: 'market' };
    if (under(pathname, PATHS.leagues)) return { section: 'friends', entry: 'leagues' };
    if (under(pathname, PATHS.profile) || under(pathname, PATHS.about)) return { section: 'me', entry: 'profile' };
    if (under(pathname, PATHS.shop)) return { section: 'me', entry: 'shop' };
    return null;
};
