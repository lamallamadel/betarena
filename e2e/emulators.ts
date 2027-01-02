/** Accès aux émulateurs pour préparer les tests d'écran. Ports de firebase.json, projet de `npm run emulators`. */
export const BASE_URL = 'http://localhost:5173';
export const PLAYER_STATE = 'e2e/.state/player.json';
export const SEED_FILE = 'e2e/.state/seed.json';

const PROJECT = 'demo-betarena';
const AUTH = 'http://127.0.0.1:9099';
const FIRESTORE = `http://127.0.0.1:8181/v1/projects/${PROJECT}/databases/(default)/documents`;
const FUNCTIONS = `http://127.0.0.1:5001/${PROJECT}/us-central1`;
const ROOT = 'artifacts/botola-v1';

/** Ce que la préparation a créé, lu ensuite par les tests. */
export interface Seed { uid: string; matchId: string; competitionId: number; teamId: number; articleSlug: string; playerId: string; leagueId: string }

const json = async (response: Response) => {
    const body = await response.json() as Record<string, unknown>;
    if (!response.ok || body.error) throw new Error(`${response.url} : ${JSON.stringify(body.error ?? body)}`);
    return body;
};

const post = (url: string, body: unknown, token?: string) => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
}).then(json);

/** Échoue tout de suite, avec la marche à suivre, si les émulateurs ne tournent pas. */
export const requireEmulators = async () => {
    const isUp = await fetch(AUTH).then((r) => r.ok, () => false);
    if (!isUp) throw new Error('Émulateurs absents : lance « npm run test:screens », jamais ces tests sur un vrai projet.');
};

/** Compte avec e-mail et mot de passe, comme un joueur qui s'inscrit. */
export const signUp = async (email: string, password: string) => {
    const { localId, idToken } = await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, { email, password, returnSecureToken: true });
    return { uid: localId as string, token: idToken as string };
};

/** Appelle une fonction comme le fait l'app. */
export const call = async (token: string, name: string, data: unknown = {}) =>
    (await post(`${FUNCTIONS}/${name}`, { data }, token)).result as Record<string, unknown>;

// « owner » : accès de l'émulateur qui passe outre firestore.rules, réservé à la préparation
const OWNER = { authorization: 'Bearer owner', 'content-type': 'application/json' };

/** Donne les droits d'admin, ce qu'aucun joueur ne peut faire depuis l'app. */
export const makeAdmin = (uid: string) => fetch(`${FIRESTORE}/${ROOT}/users/${uid}/data/profile?updateMask.fieldPaths=isAdmin`, {
    method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: { isAdmin: { booleanValue: true } } }),
}).then(json);

interface Value { stringValue?: string; integerValue?: string; mapValue?: { fields?: Record<string, Value> } }
interface Document { name: string; fields?: Record<string, Value> }

/** Documents d'une collection partagée (`public/data/…`). */
export const listShared = async (collection: string) => {
    const { documents = [] } = await fetch(`${FIRESTORE}/${ROOT}/public/data/${collection}?pageSize=300`, { headers: OWNER }).then(json) as { documents?: Document[] };
    return documents.map(({ name, fields = {} }) => ({ id: name.split('/').pop()!, fields }));
};

/** Champs d'un document partagé. */
export const readShared = async (path: string) =>
    ((await fetch(`${FIRESTORE}/${ROOT}/public/data/${path}`, { headers: OWNER }).then(json)) as unknown as Document).fields ?? {};

type Plain = string | number | boolean;
const toValue = (value: Plain) => (typeof value === 'string' ? { stringValue: value }
    : typeof value === 'boolean' ? { booleanValue: value }
    : Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value });

/** Pronostic d'un joueur tel que le serveur l'a enregistré (`{matchId}_{type}`), ou null. */
export const readPrediction = async (uid: string, id: string) => {
    const response = await fetch(`${FIRESTORE}/${ROOT}/users/${uid}/predictions/${id}`, { headers: OWNER });
    if (response.status === 404) return null;
    const { fields = {} } = await json(response) as unknown as Document;
    return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, Object.values(value)[0]])) as Record<string, string | number | boolean>;
};

/** Écrit un pronostic à la place du serveur : un match déjà commencé ou terminé n'en accepte plus par l'app. */
export const writePrediction = (uid: string, id: string, fields: Record<string, Plain>) => fetch(`${FIRESTORE}/${ROOT}/users/${uid}/predictions/${id}`, {
    method: 'PATCH', headers: OWNER, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, toValue(value)])) }),
}).then(json);

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

const encode = (value: Json): unknown => {
    if (value === null) return { nullValue: null };
    if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
    if (typeof value === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)])) } };
    return toValue(value);
};

const decode = (value: Record<string, unknown>): Json => {
    if ('arrayValue' in value) return ((value.arrayValue as { values?: Record<string, unknown>[] }).values ?? []).map(decode);
    if ('mapValue' in value) return Object.fromEntries(Object.entries((value.mapValue as { fields?: Record<string, Record<string, unknown>> }).fields ?? {}).map(([key, item]) => [key, decode(item)]));
    if ('integerValue' in value) return Number(value.integerValue);
    if ('nullValue' in value) return null;
    return Object.values(value)[0] as Json;
};

/** Document d'un joueur (`users/{uid}/…`), tel que le serveur l'a écrit ; null s'il n'existe pas. */
export const readUserDoc = async (uid: string, path: string) => {
    const response = await fetch(`${FIRESTORE}/${ROOT}/users/${uid}/${path}`, { headers: OWNER });
    if (response.status === 404) return null;
    return decode({ mapValue: await json(response) }) as Record<string, Json>;
};

/** Écrit un document d'un joueur à la place du serveur : une journée terminée ou un transfert ne se provoquent pas depuis l'app. */
export const writeUserDoc = (uid: string, path: string, data: Record<string, Json>) => fetch(`${FIRESTORE}/${ROOT}/users/${uid}/${path}`, {
    method: 'PATCH', headers: OWNER, body: JSON.stringify((encode(data) as { mapValue: unknown }).mapValue),
}).then(json);

/** Écrit un document partagé (`public/data/…`) à la place du serveur. */
export const writeShared = (path: string, data: Record<string, Json>) => fetch(`${FIRESTORE}/${ROOT}/public/data/${path}`, {
    method: 'PATCH', headers: OWNER, body: JSON.stringify((encode(data) as { mapValue: unknown }).mapValue),
}).then(json);

/** Fixture isolée : les deux classements d'une ligue ont volontairement des valeurs différentes. */
export const fixtureLeague = (id: string, data: Record<string, Json>) => fetch(`${FIRESTORE}/${ROOT}/private_leagues/${id}`, {
    method: 'PATCH', headers: OWNER, body: JSON.stringify((encode(data) as { mapValue: unknown }).mapValue),
}).then(json);
