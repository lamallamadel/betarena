import type { PlayerPosition } from '../../types/types';
import { BUDGET, FORMATIONS, MAX_PER_CLUB, POSITIONS, SQUAD, SQUAD_SIZE, STARTERS, type Players } from './team';
import type { FantasyPlayer, Formation, StarterPack } from './types';

/** Packs de départ : des équipes de 15 toutes prêtes, chacune avec son style. Rien à voir avec les packs de cartes. */

export interface PackStyle {
    name: string;
    style: string;
    name_ar: string;
    style_ar: string;
    formation: Formation;
    /** Budget visé à chaque poste. */
    target: Record<PlayerPosition, number>;
}

export const PACK_STYLES: PackStyle[] = [
    { name: 'Le Verrou', style: 'Défendre d’abord', name_ar: 'القفل', style_ar: 'الدفاع أولًا', formation: '5-3-2', target: { GK: 12, DEF: 36, MID: 28, FWD: 22 } },
    { name: 'Tiki-taka', style: 'Le jeu au milieu', name_ar: 'تيكي تاكا', style_ar: 'اللعب في الوسط', formation: '4-3-3', target: { GK: 9, DEF: 24, MID: 42, FWD: 24 } },
    { name: 'Contre-attaque', style: 'Deux attaquants chers, un bloc solide', name_ar: 'الهجوم المرتد', style_ar: 'مهاجمان غاليان وكتلة متماسكة', formation: '4-4-2', target: { GK: 10, DEF: 28, MID: 31, FWD: 29 } },
    { name: 'Tout pour l’attaque', style: 'Trois attaquants, plus de risque derrière', name_ar: 'كل شيء للهجوم', style_ar: 'ثلاثة مهاجمين ومخاطرة أكبر في الخلف', formation: '3-4-3', target: { GK: 9, DEF: 22, MID: 33, FWD: 35 } },
    { name: 'Les Pépites', style: 'Joueurs peu chers, budget de reste', name_ar: 'الجواهر', style_ar: 'لاعبون بأسعار منخفضة وميزانية باقية', formation: '4-4-2', target: { GK: 9, DEF: 26, MID: 28, FWD: 20 } },
];

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const known = (ids: string[], players: Players) => ids.flatMap((id) => players.get(id) ?? []);

export const packCost = (ids: string[], players: Players) => sum(known(ids, players).map((p) => p.price));
export const lineCost = (ids: string[], players: Players, position: PlayerPosition) =>
    sum(known(ids, players).filter((p) => p.position === position).map((p) => p.price));

/** Contrôle les règles de l'équipe : les prix et la liste des joueurs changent après la création d'un pack. */
export const checkPack = (ids: string[], players: Players) => {
    const squad = known(ids, players);
    const clubs = new Map<string, number>();
    squad.forEach(({ club }) => clubs.set(club, (clubs.get(club) ?? 0) + 1));
    const crowded = [...clubs].find(([, count]) => count > MAX_PER_CLUB);
    const checks = {
        isComplete: squad.length === SQUAD_SIZE && POSITIONS.every((position) => squad.filter((p) => p.position === position).length === SQUAD[position]),
        isInBudget: packCost(ids, players) <= BUDGET,
        isUnique: new Set(ids).size === ids.length,
        crowded: crowded && { club: crowded[0], count: crowded[1] },
    };
    return { ...checks, isValid: checks.isComplete && checks.isInBudget && checks.isUnique && !crowded };
};

export const optionsOf = (pack: Pick<StarterPack, 'options'>, id: string) => pack.options.find((o) => o.id === id)?.alternatives ?? [];

/** Ordre stable propre à chaque tirage, pour départager les joueurs au même prix. */
const orderKey = (seed: number, id: string) => [...id].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0, (2166136261 ^ Math.imul(seed + 1, 2654435761)) >>> 0);

/** Du titulaire le plus cher au moins cher d'une ligne. */
const STAR_WEIGHT = 1.5;
const LAST_WEIGHT = 0.7;
const OPTION_PLAYERS = 2;

/**
 * Propose 15 joueurs dans l'esprit d'un style : l'argent va aux titulaires, le banc reste au prix le plus bas.
 * Renvoie null si la liste des joueurs ne permet pas une équipe valide.
 */
export const suggestPack = ({ formation, target }: Pick<PackStyle, 'formation' | 'target'>, players: Players, seed: number): Pick<StarterPack, 'ids' | 'options'> | null => {
    const pool = [...players.values()].map((p) => ({ ...p, order: orderKey(seed, p.id) }));
    const chosen: FantasyPlayer[] = [];
    const canJoin = (player: FantasyPlayer, squad: FantasyPlayer[]) =>
        !squad.some((p) => p.id === player.id) && squad.filter((p) => p.club === player.club).length < MAX_PER_CLUB;
    const closest = (position: PlayerPosition, price: number, squad: FantasyPlayer[], max = Infinity) => pool
        .filter((p) => p.position === position && p.price <= max && canJoin(p, squad))
        .sort((a, b) => Math.abs(a.price - price) - Math.abs(b.price - price) || a.order - b.order);

    const starters = new Map<PlayerPosition, FantasyPlayer[]>();
    const bench = new Map<PlayerPosition, FantasyPlayer[]>();
    // Le poste le plus important du style choisit en premier, avant que des clubs soient complets
    for (const position of [...POSITIONS].sort((a, b) => target[b] - target[a])) {
        const count = FORMATIONS[formation][position];
        const reserves = SQUAD[position] - count;
        const floor = Math.min(...pool.filter((p) => p.position === position).map((p) => p.price));
        const weights = Array.from({ length: count }, (_, i) => (count === 1 ? 1 : STAR_WEIGHT - ((STAR_WEIGHT - LAST_WEIGHT) * i) / (count - 1)));
        let left = target[position] - floor * SQUAD[position];
        const pick = (price: number) => {
            const [player] = closest(position, price, chosen);
            if (player) chosen.push(player);
            return player;
        };
        const line = weights.map((weight, i) => {
            const player = pick(floor + Math.max(0, left) * (weight / sum(weights.slice(i))));
            if (player) left -= player.price - floor;
            return player;
        });
        const others = Array.from({ length: reserves }, () => pick(floor));
        if ([...line, ...others].some((p) => !p)) return null;
        starters.set(position, line);
        bench.set(position, others);
    }

    let ids = [starters, bench].flatMap((group) => POSITIONS.flatMap((position) => group.get(position)!.map((p) => p.id)));
    // Au-dessus du budget : on remplace le joueur le plus cher qui a un remplaçant un peu moins cher
    while (packCost(ids, players) > BUDGET) {
        const squad = known(ids, players);
        const change = [...squad].sort((a, b) => b.price - a.price).flatMap((out) => {
            const [entering] = closest(out.position, out.price, squad.filter((p) => p.id !== out.id), out.price - 0.5);
            return entering ? [{ out, entering }] : [];
        })[0];
        if (!change) return null;
        ids = ids.map((id) => (id === change.out.id ? change.entering.id : id));
    }

    // Deux options pour la vedette de chaque ligne, assez peu chères pour que tous les choix ensemble tiennent dans le budget
    const squad = known(ids, players);
    const lines = POSITIONS.filter((p) => p !== 'GK');
    const extra = (BUDGET - packCost(ids, players)) / lines.length;
    const options = lines.flatMap((position) => {
        const star = squad.slice(0, STARTERS).filter((p) => p.position === position).sort((a, b) => b.price - a.price)[0];
        const alternatives = closest(position, star.price, squad.filter((p) => p.id !== star.id), star.price + extra)
            .filter((p) => p.id !== star.id).slice(0, OPTION_PLAYERS).map((p) => p.id);
        return alternatives.length ? [{ id: star.id, alternatives }] : [];
    });
    return { ids, options };
};
