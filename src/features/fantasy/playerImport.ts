import type { PlayerPosition, PlayerReference } from '../../types/types';

/** Lecture de la liste de footballeurs collée dans le panneau admin (sans accès à la base). */

export type NewPlayer = Pick<PlayerReference, 'name' | 'club' | 'position'>;

export interface ParsedPlayers {
    players: NewPlayer[];
    errors: { line: number; reason: string }[];
    /** Clubs réécrits comme sur le site. */
    renamedClubs: { from: string; to: string }[];
}

const simplify = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f.]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const SHORT_POSITIONS: Record<PlayerPosition, string[]> = {
    GK: ['gk', 'g', 'gb', 'gar'],
    DEF: ['def', 'd'],
    MID: ['mid', 'm', 'mil'],
    FWD: ['fwd', 'f', 'a', 'att'],
};
/** Le milieu passe avant la défense : « milieu défensif » est un milieu. */
const LONG_POSITIONS: [PlayerPosition, RegExp][] = [
    ['GK', /^(gardien|goalkeeper)/],
    ['MID', /^milieu|midfield/],
    ['DEF', /^(defenseur|arriere|lateral|libero|stoppeur|piston|defender)|\bback$/],
    ['FWD', /^(attaquant|avant|ailier|buteur|second attaquant|striker|attacker|second striker)|\b(winger|forward)$/],
];

export const toPosition = (text: string): PlayerPosition | undefined => {
    const word = simplify(text);
    return (Object.keys(SHORT_POSITIONS) as PlayerPosition[]).find((position) => SHORT_POSITIONS[position].includes(word))
        ?? LONG_POSITIONS.find(([, pattern]) => pattern.test(word))?.[0];
};

/** Clubs de Botola Pro 2026-2027, écrits comme dans les matchs, et leurs autres noms courants. */
const CLUBS: Record<string, string[]> = {
    'Amal Tiznit': [],
    'CODM Meknès': ['CODM', 'COD Meknès'],
    'CR Khemis Zemamra': ['RCA Zemamra', 'Renaissance Zemamra', 'RC Zemamra'],
    'Difaa EL Jadida': ['DH El Jadida', 'DHJ', 'Difaâ Hassani El Jadida'],
    'FAR Rabat': ['AS FAR', 'AS FAR Rabat', 'ASFAR', 'FAR'],
    'FUS Rabat': ['FUS', 'Fath Union Sport', 'FUS de Rabat'],
    'Hassania Agadir': ['HUS Agadir', 'HUSA', "Hassania d'Agadir"],
    'Ittihad Tanger': ['IR Tanger', 'IRT', 'Ittihad Riadi Tanger'],
    'Kawkab Marrakech': ['KAC Marrakech', 'KACM'],
    'Maghreb Fès': ['MAS Fès', 'MAS', 'Maghreb de Fès'],
    'Moghreb Tetouan': ['MA Tétouan', 'MAT', 'Moghreb Atlético Tétouan'],
    'Raja Casablanca': ['Raja CA', 'Raja', 'Raja Club Athletic', 'RCA'],
    'Renaissance Berkane': ['RS Berkane', 'RSB', 'RSB Berkane'],
    'UTS Rabat': ['US Touarga', 'UTS', 'Union Touarga', 'Touarga'],
    'Widad Témara': ['Wydad Témara', 'WA Témara'],
    'Wydad AC': ['Wydad Casablanca', 'Wydad', 'WAC', 'Wydad Athletic Club'],
};
const CLUB_BY_NAME = new Map(Object.entries(CLUBS).flatMap(([club, others]) => [club, ...others].map((name) => [simplify(name), club])));
export const BOTOLA_CLUBS = Object.keys(CLUBS);

const isHeader = (position: string) => ['poste', 'position'].includes(simplify(position));

/**
 * Lit « Nom ; Club ; Poste », une ligne par footballeur. Accepte aussi les colonnes d'un tableur et leur ligne de titre.
 * Un club de `siteClubs` est gardé tel quel, les autres sont réécrits s'ils sont reconnus.
 */
export const parsePlayers = (text: string, siteClubs: ReadonlySet<string> = new Set()): ParsedPlayers => {
    const result: ParsedPlayers = { players: [], errors: [], renamedClubs: [] };
    text.split('\n').forEach((raw, index) => {
        if (!raw.trim()) return;
        const line = index + 1;
        const [name, clubText = '', positionText = '', ...rest] = raw.split(/[;\t]/).map((part) => part.trim());
        const isFirst = result.players.length === 0 && result.errors.length === 0;
        if (isFirst && isHeader(positionText)) return;

        const position = toPosition(positionText);
        if (!name || !clubText || !positionText || rest.some(Boolean)) {
            result.errors.push({ line, reason: 'il faut un nom, un club et un poste, séparés par « ; »' });
        } else if (!position) {
            result.errors.push({ line, reason: `poste « ${positionText} » inconnu` });
        } else {
            const club = siteClubs.has(clubText) ? clubText : CLUB_BY_NAME.get(simplify(clubText)) ?? clubText;
            if (club !== clubText && !result.renamedClubs.some((c) => c.from === clubText)) result.renamedClubs.push({ from: clubText, to: club });
            result.players.push({ name, club, position });
        }
    });
    return result;
};
