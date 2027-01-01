import { defineConfig } from '@playwright/test';
import { BASE_URL, PLAYER_STATE } from './e2e/emulators';

/**
 * Tests d'écran : ouvrent chaque page dans un vrai navigateur, sur téléphone et sur ordinateur,
 * en français et en arabe. À lancer avec « npm run test:screens », qui démarre les émulateurs.
 */
const viewports = {
    telephone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    ordinateur: { viewport: { width: 1440, height: 900 } },
};

export default defineConfig({
    testDir: 'e2e',
    outputDir: 'e2e/.results',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    // Le serveur de développement recharge parfois la page à son premier démarrage
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : undefined,
    reporter: process.env.CI ? [['github'], ['list']] : 'list',
    timeout: 30_000,
    // Au chargement, l'app retrouve la session puis lit le profil : plus lent quand les émulateurs partagent la machine
    expect: { timeout: 10_000 },
    use: {
        baseURL: BASE_URL,
        locale: 'fr-FR',
        timezoneId: 'Africa/Casablanca',
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
    },
    projects: [
        { name: 'preparation', testMatch: 'preparation.ts' },
        ...Object.entries(viewports).map(([name, use]) => ({
            name,
            testMatch: '*.spec.ts',
            dependencies: ['preparation'],
            use: { ...use, storageState: PLAYER_STATE },
        })),
    ],
    webServer: {
        command: 'npm run dev:emulators',
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        // Valeurs factices : l'app ne parle qu'aux émulateurs
        env: {
            VITE_FIREBASE_API_KEY: 'demo',
            VITE_FIREBASE_AUTH_DOMAIN: 'demo.localhost',
            VITE_FIREBASE_STORAGE_BUCKET: 'demo',
            VITE_FIREBASE_MESSAGING_SENDER_ID: '0',
            VITE_FIREBASE_APP_ID: 'demo',
            VITE_FIREBASE_MEASUREMENT_ID: 'demo',
        },
    },
});
