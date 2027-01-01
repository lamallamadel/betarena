import { HttpsError } from "firebase-functions/https";
import * as admin from "firebase-admin";
import { isInMaintenance, isModuleOpen, resolveFlags, type Environment, type ModuleKey } from "./flagRules";

if (!admin.apps.length) {
    admin.initializeApp();
}

const APP_ID = "botola-v1";

/** Un seul projet Firebase : hors émulateurs, le serveur applique toujours les réglages de production. */
export const serverEnvironment = (): Environment => (process.env.FUNCTIONS_EMULATOR === "true" ? "dev" : "prod");

/** Lu à chaque appel, sans copie gardée en mémoire : un module coupé l'est tout de suite. */
export const readFlags = async () => {
    const path = `artifacts/${APP_ID}/config/feature_flags/environments/${serverEnvironment()}`;
    return resolveFlags((await admin.firestore().doc(path).get()).data()?.flags);
};

/**
 * Refuse l'action pendant une maintenance, ou si son module est en pause.
 * `details.reason` est lu par l'app (src/utils/closedError.ts) pour afficher le bon message.
 */
export const requireOpen = async (uid: string, module?: ModuleKey) => {
    const flags = await readFlags();
    if (isInMaintenance(flags, uid)) {
        throw new HttpsError("unavailable", "BetArena est en maintenance.", { reason: "maintenance" });
    }
    if (module && !isModuleOpen(flags, module)) {
        throw new HttpsError("unavailable", "Ce module est en pause.", { reason: "module_closed", module });
    }
};
