import * as admin from "firebase-admin";

/** Outils des tests sur émulateurs. Refuse de démarrer ailleurs : ces tests écrivent et effacent des données. */
const { FIRESTORE_EMULATOR_HOST: firestoreHost, FIREBASE_AUTH_EMULATOR_HOST: authHost } = process.env;
const project = process.env.GCLOUD_PROJECT ?? "";
if (!firestoreHost || !authHost || !project.startsWith("demo-")) {
    throw new Error("À lancer avec « npm run test:emulators », jamais sur un vrai projet.");
}

if (!admin.apps.length) admin.initializeApp({ projectId: project });
export const db = admin.firestore();
export const { Timestamp } = admin.firestore;

const ROOT = "artifacts/botola-v1";
export const at = (path: string) => db.doc(`${ROOT}/${path}`);
export const pub = (path: string) => at(`public/data/${path}`);
export const profile = (uid: string) => at(`users/${uid}/data/profile`);
export const read = async (ref: admin.firestore.DocumentReference) => (await ref.get()).data();
export const coins = async (uid: string) => (await read(profile(uid)))?.coins as number;

export interface Player { uid: string; token: string }

export const post = (url: string, body: unknown, token?: string, method = "POST") => fetch(url, {
    method,
    headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
});

const functionUrl = (name: string) => `http://127.0.0.1:5001/${project}/us-central1/${name}`;

interface CallError { status: string; message: string; details?: { reason?: string; module?: string } }

/** Appelle une fonction comme l'app. Renvoie `error` au lieu de lever, pour vérifier les refus. */
export const call = async (player: Player, name: string, data: unknown = {}): Promise<{ result?: Record<string, unknown>; error?: CallError }> =>
    (await post(functionUrl(name), { data }, player.token)).json() as Promise<{ result?: Record<string, unknown>; error?: CallError }>;
export const callHttp = (name: string, body: unknown) => post(functionUrl(name), body);

let count = 0;
/** Joueur avec un vrai compte et un profil créé par le serveur (500 pièces). */
export const newPlayer = async (values: Record<string, unknown> = {}): Promise<Player> => {
    const response = await post(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, { returnSecureToken: true });
    const { localId, idToken } = await response.json() as { localId: string; idToken: string };
    const player = { uid: localId, token: idToken };
    const { error } = await call(player, "createProfile", { pseudo: `Joueur ${++count}` });
    if (error) throw new Error(error.message);
    if (Object.keys(values).length) await profile(player.uid).update(values);
    return player;
};

const toValue = (value: unknown): unknown => {
    if (typeof value === "string") return { stringValue: value };
    if (typeof value === "boolean") return { booleanValue: value };
    if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
    if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
    return { mapValue: { fields: toFields(value as object) } };
};
const toFields = (data: object) => Object.fromEntries(Object.entries(data).map(([key, value]) => [key, toValue(value)]));
const documents = `projects/${project}/databases/(default)/documents`;

/** Accès direct d'un client, soumis à firestore.rules. Vrai si la règle l'autorise. */
const isAllowed = async (response: Promise<Response>) => {
    const { status } = await response;
    if (status === 200 || status === 404) return true;
    if (status === 403) return false;
    throw new Error(`Réponse inattendue de l'émulateur : ${status}`);
};
export const canRead = (player: Player | null, path: string) =>
    isAllowed(fetch(`http://${firestoreHost}/v1/${documents}/${path}`, { headers: player ? { authorization: `Bearer ${player.token}` } : {} }));
export const canWrite = (player: Player | null, path: string, data: object) =>
    isAllowed(post(`http://${firestoreHost}/v1/${documents}/${path}`, { fields: toFields(data) }, player?.token, "PATCH"));
export const inApp = (path: string) => `${ROOT}/${path}`;

/** Attend l'effet d'un déclencheur. */
export const until = async <T>(get: () => Promise<T>, isDone: (value: T) => boolean, label: string): Promise<T> => {
    for (const deadline = Date.now() + 20_000; ;) {
        const value = await get();
        if (isDone(value)) return value;
        if (Date.now() > deadline) throw new Error(`Pas de résultat après 20 s : ${label} (${JSON.stringify(value)})`);
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
};

const HOUR = 60 * 60 * 1000;
export const newMatch = async (id: string, values: Record<string, unknown> = {}) => {
    await pub(`matches/${id}`).set({
        id, home: "Raja", away: "Wydad", status: "SCHEDULED", score: { h: 0, a: 0 }, odds: { h: 2, n: 3, a: 4 },
        kickoff_at: Timestamp.fromMillis(Date.now() + HOUR), ...values,
    });
    return pub(`matches/${id}`);
};

export const setFlags = (flags: object | null) => {
    const ref = at("config/feature_flags/environments/dev");
    return flags ? ref.set({ environment: "dev", flags }) : ref.delete();
};
