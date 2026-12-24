/** Compétitions suivies. Mêmes identifiants (API-Football) que SUPPORTED_LEAGUES côté serveur. */
export const COMPETITIONS = [
    { id: 200, name: 'Botola Pro', country: 'MA' },
    { id: 39, name: 'Premier League', country: 'EN' },
    { id: 61, name: 'Ligue 1', country: 'FR' },
    { id: 140, name: 'La Liga', country: 'ES' },
    { id: 135, name: 'Serie A', country: 'IT' },
] as const;

export type Competition = typeof COMPETITIONS[number];

/** Compétition mise en avant sur l'accueil et les classements. */
export const MAIN_COMPETITION: Competition = COMPETITIONS[0];

export const competitionById = (id: number | string | null | undefined): Competition | undefined =>
    COMPETITIONS.find((c) => String(c.id) === String(id));
export const competitionByName = (name: string): Competition | undefined => COMPETITIONS.find((c) => c.name === name);
