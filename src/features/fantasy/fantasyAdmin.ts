import { collection, doc, getDocs, query, runTransaction, where, writeBatch, type DocumentReference } from 'firebase/firestore';
import { db, APP_ID } from '../../config/firebase';
import type { CardScarcity, Pack, PlayerPosition, PlayerReference } from '../../types/types';
import { logEntry, newLog, type Admin } from '../../utils/adminLog';
import type { Match } from '../match';
import { slugify } from '../news/newsAdmin';
import { gameweekWindow } from './gameweekWindow';
import { isSameName, prefillStats, type PlayerStats, type SyncedEvent } from './statsPrefill';
import type { Gameweek } from './types';

/** Joueurs, packs et journées Fantazia, gérés depuis le panneau admin. */

/** Même limite que MAX_PACK_PLAYERS dans functions/src/marketplace.ts. */
export const MAX_PLAYERS = 500;
const BASE_VALUE = 100;
/** Une écriture groupée Firestore est limitée à 500 opérations. */
const BATCH_SIZE = 400;
/** Une requête `in` accepte 30 valeurs. */
const IN_SIZE = 30;
const LINEUP_DAYS = 21;
const DAY = 24 * 60 * 60 * 1000;

const shared = (name: string) => collection(db, 'artifacts', APP_ID, 'public', 'data', name);
export const playersRef = () => shared('player_references');
export const gameweeksRef = () => shared('gameweeks');

const chunks = <T,>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

const write = async (admin: Admin, action: string, targetId: string, diff: Record<string, unknown>, writes: [DocumentReference, object][]) => {
    const groups = chunks(writes, BATCH_SIZE);
    for (const [index, group] of groups.entries()) {
        const batch = writeBatch(db);
        group.forEach(([ref, data]) => batch.set(ref, data, { merge: true }));
        if (index === groups.length - 1) batch.set(newLog(), logEntry(admin, action, targetId, diff));
        await batch.commit();
    }
};

// ---------- Joueurs ----------

export type NewPlayer = Pick<PlayerReference, 'name' | 'club' | 'position'>;

const POSITION_WORDS: Record<PlayerPosition, string[]> = {
    GK: ['gk', 'g', 'gb', 'gar', 'gardien'],
    DEF: ['def', 'd', 'defenseur'],
    MID: ['mid', 'm', 'mil', 'milieu'],
    FWD: ['fwd', 'f', 'a', 'att', 'attaquant'],
};
const toPosition = (text: string) => {
    const word = text.normalize('NFD').replace(/[\u0300-\u036f.]/g, '').trim().toLowerCase();
    return (Object.keys(POSITION_WORDS) as PlayerPosition[]).find((position) => POSITION_WORDS[position].includes(word));
};

/** Lit « Nom ; Club ; Poste », une ligne par joueur. Accepte aussi les colonnes collées d'un tableur. */
export const parsePlayers = (text: string): { players: NewPlayer[]; badLines: number[] } => {
    const players: NewPlayer[] = [];
    const badLines: number[] = [];
    text.split('\n').forEach((line, index) => {
        if (!line.trim()) return;
        const [name, club, positionText = '', ...rest] = line.split(/[;\t]/).map((part) => part.trim());
        const position = toPosition(positionText);
        if (!name || !club || !position || rest.some(Boolean)) badLines.push(index + 1);
        else players.push({ name, club, position });
    });
    return { players, badLines };
};

const isSamePlayer = (a: NewPlayer, b: NewPlayer) => a.club === b.club && isSameName(a.name, b.name);

/** Ajoute les joueurs absents de la liste et renvoie leur nombre. */
export const addPlayers = async (admin: Admin, players: NewPlayer[], existing: PlayerReference[]) => {
    const added: NewPlayer[] = [];
    players.forEach((player) => {
        if (![...existing, ...added].some((other) => isSamePlayer(player, other))) added.push(player);
    });
    if (added.length === 0) return 0;
    if (existing.length + added.length > MAX_PLAYERS) throw new Error(`La liste est limitée à ${MAX_PLAYERS} joueurs.`);
    const taken = new Set(existing.map((p) => p.id));
    await write(admin, 'ADD_FANTASY_PLAYERS', 'player_references', { count: added.length }, added.map((player) => {
        const base = slugify(`${player.club} ${player.name}`);
        let id = base;
        for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
        taken.add(id);
        return [doc(playersRef(), id), { id, ...player, base_value: BASE_VALUE }];
    }));
    return added.length;
};

/** Titulaires des matchs récents d'une compétition. Le poste des remplaçants n'est pas enregistré. */
export const playersFromLineups = async (leagueId: number): Promise<NewPlayer[]> => {
    const snapshot = await getDocs(query(shared('matches'), where('kickoff_at', '>=', new Date(Date.now() - LINEUP_DAYS * DAY)), where('kickoff_at', '<=', new Date())));
    const matches = snapshot.docs.map((d) => d.data() as Match & { is_mock?: boolean }).filter((m) => m.league_id === leagueId && !m.is_mock && m.lineups?.confirmed);
    return matches.flatMap((m) => (['home', 'away'] as const).flatMap((side) => m.lineups![side].starters.flatMap(({ name, pos }) => {
        const position = toPosition(pos ?? '');
        return name && position ? [{ name, club: m[side], position }] : [];
    })));
};

export const setRetired = (admin: Admin, player: PlayerReference, retired: boolean) =>
    write(admin, retired ? 'RETIRE_FANTASY_PLAYER' : 'RESTORE_FANTASY_PLAYER', player.id, { name: player.name }, [[doc(playersRef(), player.id), { retired }]]);

// ---------- Packs ----------

/** De quoi aligner 11 titulaires en 4-4-2 et un banc complet. */
const STARTER_TEAM: Record<PlayerPosition, number> = { GK: 2, DEF: 5, MID: 5, FWD: 3 };
export const PACK_KINDS = {
    starter: { label: 'Pack de départ : 15 cartes, une équipe complète', name: 'Pack de départ', price: 200 },
    random: { label: 'Pack surprise : 5 cartes au hasard', name: 'Pack surprise', price: 150 },
} as const;
export type PackKind = keyof typeof PACK_KINDS;

const contentsOf = (kind: PackKind, scarcity: CardScarcity): Pack['contents'] => (kind === 'random'
    ? [{ scarcity, count: 5 }]
    : (Object.entries(STARTER_TEAM) as [PlayerPosition, number][]).map(([position, count]) => ({ scarcity, count, position })));

/** Ce qui empêcherait d'ouvrir ce type de pack, faute de joueurs. */
export const packProblem = (kind: PackKind, players: PlayerReference[]): string | null => {
    const active = players.filter((p) => !p.retired);
    if (kind === 'random') return active.length < 5 ? 'Il faut au moins 5 joueurs dans la liste.' : null;
    const isShort = (Object.entries(STARTER_TEAM) as [PlayerPosition, number][]).some(([position, count]) => active.filter((p) => p.position === position).length < count);
    return isShort ? 'Il faut au moins 2 gardiens, 5 défenseurs, 5 milieux et 3 attaquants dans la liste.' : null;
};

export const createPack = (admin: Admin, kind: PackKind, pack: { name: string; price: number; stock: number; scarcity: CardScarcity }) => {
    const ref = doc(shared('packs'));
    const { scarcity, ...rest } = pack;
    return write(admin, 'CREATE_PACK', ref.id, pack, [[ref, { ...rest, contents: contentsOf(kind, scarcity), instance_id: 1 }]]);
};

export const updatePack = (admin: Admin, pack: Pack, change: { price: number; stock: number }) =>
    write(admin, 'UPDATE_PACK', pack.id, { name: pack.name, ...change }, [[doc(shared('packs'), pack.id), change]]);

export const removePack = async (admin: Admin, pack: Pack) => {
    const batch = writeBatch(db);
    batch.delete(doc(shared('packs'), pack.id));
    batch.set(newLog(), logEntry(admin, 'DELETE_PACK', pack.id, { name: pack.name }));
    await batch.commit();
};

// ---------- Journées ----------

const LABELS = { OPEN: 'ouverte', LIVE: 'en cours', FINISHED: 'terminée' };

/** Change une journée seulement si elle a encore le statut attendu. */
const changeGameweek = (admin: Admin, action: string, gameweek: Gameweek, from: Gameweek['status'], change: Partial<Gameweek> | null) =>
    runTransaction(db, async (t) => {
        const ref = doc(gameweeksRef(), gameweek.id);
        const status = (await t.get(ref)).data()?.status as Gameweek['status'] | undefined;
        if (status !== from) throw new Error(status ? `Cette journée est déjà ${LABELS[status]}.` : 'Cette journée n’existe plus.');
        if (change) t.update(ref, change);
        else t.delete(ref);
        t.set(newLog(), logEntry(admin, action, gameweek.id, { number: gameweek.number, ...change }));
    });

export const openGameweek = (admin: Admin, number: number, deadline: number) => runTransaction(db, async (t) => {
    const ref = doc(gameweeksRef(), `gw_${number}`);
    if ((await t.get(ref)).exists()) throw new Error(`La journée ${number} existe déjà.`);
    t.set(ref, { number, deadline_at: deadline, status: 'OPEN' });
    t.set(newLog(), logEntry(admin, 'OPEN_GAMEWEEK', ref.id, { number, deadline }));
});
export const moveDeadline = (admin: Admin, gameweek: Gameweek, deadline: number) => changeGameweek(admin, 'MOVE_GAMEWEEK_DEADLINE', gameweek, 'OPEN', { deadline_at: deadline });
/** L'heure limite ne change pas : elle fixe aussi les matchs de la journée. */
export const lockGameweek = (admin: Admin, gameweek: Gameweek) => changeGameweek(admin, 'LOCK_GAMEWEEK', gameweek, 'OPEN', { status: 'LIVE' });
export const deleteGameweek = (admin: Admin, gameweek: Gameweek) => changeGameweek(admin, 'DELETE_GAMEWEEK', gameweek, 'OPEN', null);
/** Le serveur calcule alors les points et verse les gains, une seule fois. */
export const finishGameweek = (admin: Admin, gameweek: Gameweek) => changeGameweek(admin, 'FINISH_GAMEWEEK', gameweek, 'LIVE', { status: 'FINISHED' });

// ---------- Statistiques ----------

const statsRef = (gameweek: Gameweek) => collection(gameweeksRef(), gameweek.id, 'stats');

export const loadStats = async (gameweek: Gameweek) =>
    new Map((await getDocs(statsRef(gameweek))).docs.map((d) => [d.id, d.data() as PlayerStats]));

export const saveStats = (admin: Admin, gameweek: Gameweek, stats: Map<string, PlayerStats>) =>
    write(admin, 'SAVE_GAMEWEEK_STATS', gameweek.id, { count: stats.size }, [...stats].map(([id, values]) => [doc(statsRef(gameweek), id), values]));

/** Matchs joués après l'heure limite par les clubs de la liste, et statistiques qu'on peut en tirer. */
export const prefillFromMatches = async (gameweek: Gameweek, players: PlayerReference[]) => {
    const { end } = gameweekWindow(gameweek.deadline_at);
    const clubs = new Set(players.map((p) => p.club));
    const snapshot = await getDocs(query(shared('matches'), where('kickoff_at', '>=', new Date(gameweek.deadline_at)), where('kickoff_at', '<', end)));
    const matches = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as Match & { is_mock?: boolean })
        .filter((m) => !m.is_mock && (clubs.has(m.home) || clubs.has(m.away)));
    const finished = matches.filter((m) => m.status === 'FINISHED');
    const events = (await Promise.all(chunks(finished.map((m) => m.id), IN_SIZE).map((ids) => getDocs(query(shared('match_events'), where('match_id', 'in', ids))))))
        .flatMap((s) => s.docs.map((d) => ({ ...d.data(), id: d.id }) as SyncedEvent));
    return {
        stats: prefillStats(players, finished, events),
        finished: finished.length,
        pending: matches.filter((m) => !['FINISHED', 'CANCELLED', 'POSTPONED'].includes(m.status)).length,
        withoutLineup: finished.filter((m) => !m.lineups?.confirmed).map((m) => `${m.home} – ${m.away}`),
    };
};
