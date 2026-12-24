import type { TFunction } from 'i18next';
import type { League } from '../leagues/types';
import type { Gameweek } from './types';

/** Document `public/data/fantasy_rankings/{saison}_{uid}`, écrit seulement par le serveur (functions/src/fantasyRanking.ts). */
export interface RankingEntry {
    season: string;
    userId: string;
    pseudo: string;
    avatar: string | null;
    points: number;
    gameweeks: Record<string, { number: number; points: number; locked_at: number }>;
}

export interface RankingRow {
    userId: string;
    pseudo: string;
    avatar: string | null;
    rank: number;
    points: number;
    /** Points par numéro de journée. */
    byGameweek: Map<number, number>;
}

/** Une saison va de juillet à juin et porte l'année de son début. Doit rester identique à seasonOf côté serveur. */
export const seasonOf = (gameweek: Pick<Gameweek, 'deadline_at' | 'is_mock'>): string => {
    if (gameweek.is_mock) return 'mock';
    const date = new Date(gameweek.deadline_at);
    return String(date.getUTCMonth() >= 6 ? date.getUTCFullYear() : date.getUTCFullYear() - 1);
};

export const toRow = (entry: RankingEntry, rank: number): RankingRow => ({
    userId: entry.userId, pseudo: entry.pseudo, avatar: entry.avatar, rank, points: entry.points,
    byGameweek: new Map(Object.values(entry.gameweeks).map((g) => [g.number, g.points])),
});

/** Classement d'une ligue : seules comptent les journées verrouillées après l'arrivée du membre. À égalité, ordre alphabétique (RG-B05). */
export const rankLeague = (league: League, entries: RankingEntry[]): RankingRow[] =>
    league.memberIds
        .flatMap((userId) => {
            const member = league.members[userId];
            if (!member) return [];
            const gameweeks = Object.values(entries.find((e) => e.userId === userId)?.gameweeks ?? {}).filter((g) => g.locked_at > member.joinedAt);
            return [{
                userId, pseudo: member.pseudo, avatar: member.avatar, rank: 0,
                points: gameweeks.reduce((sum, g) => sum + g.points, 0),
                byGameweek: new Map(gameweeks.map((g) => [g.number, g.points])),
            }];
        })
        .sort((a, b) => b.points - a.points || a.pseudo.localeCompare(b.pseudo))
        .map((row, i) => ({ ...row, rank: i + 1 }));

/** Isolat Unicode : un pseudo latin garde sa place dans une phrase arabe. */
const isolate = (name: string) => `\u2068${name}\u2069`;

/** Écart avec l'utilisateur juste devant ; pour le premier, avec celui qui le suit. */
export const rankingGap = (t: TFunction, me: RankingRow, ahead: RankingRow | undefined, behind: RankingRow | undefined): string | null => {
    const other = ahead ?? behind;
    if (!other) return null;
    const count = Math.abs(other.points - me.points);
    const name = isolate(other.pseudo);
    if (count === 0) return t('league.level', { name });
    return ahead ? t('fantasy.rankBehind', { count, name }) : t('fantasy.rankAhead', { count, name });
};
