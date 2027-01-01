import { onRequest } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeApp, getApps } from 'firebase-admin/app';
import { DEFAULT_FLAGS } from './flagRules';

// Pas de setGlobalOptions ici : ce réglage s'appliquait à TOUTES les fonctions chargées
// après ce module (ex. adminManagement passait en europe-west1, alors que le client
// appelle us-central1). Les options globales sont dans index.ts.
if (!getApps().length) initializeApp();
const db = getFirestore();
const APP_ID = 'botola-v1';

/** Crée les réglages absents, avec les valeurs par défaut. Ne modifie jamais un réglage existant. */
export const initializeFeatureFlags = onRequest({ region: "us-central1" }, async (req, res) => {
  try {
    const environments = ['dev', 'staging', 'prod'];

    const results = [];

    for (const env of environments) {
      const docRef = db
        .collection('artifacts')
        .doc(APP_ID)
        .collection('config')
        .doc('feature_flags')
        .collection('environments')
        .doc(env);

      const existingDoc = await docRef.get();

      if (!existingDoc.exists) {
        await docRef.set({
          environment: env,
          flags: { ...DEFAULT_FLAGS, last_updated: Date.now() },
        });
        results.push(`${env}: initialized`);
      } else {
        results.push(`${env}: already exists`);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Feature flags initialization complete',
      results,
    });
  } catch (error) {
    console.error('[initializeFeatureFlags] Error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});
