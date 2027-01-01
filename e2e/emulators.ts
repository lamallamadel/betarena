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
export interface Seed { matchId: string; competitionId: number; teamId: number; articleSlug: string; playerId: string; leagueId: string }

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
