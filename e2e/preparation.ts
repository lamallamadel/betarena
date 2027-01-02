import fs from 'node:fs';
import path from 'node:path';
import { expect, test as setup, type Page } from '@playwright/test';
import { call, listShared, makeAdmin, PLAYER_STATE, readShared, requireEmulators, SEED_FILE, signUp, type Seed } from './emulators';

const PASSWORD = 'motdepasse1';

/** Crée des données de test par un bouton de l'administration, sauf si elles existent déjà, puis attend qu'elles soient en base. */
const seedFrom = async (page: Page, button: string, collection: string) => {
    if ((await listShared(collection)).length === 0) await page.getByRole('button', { name: button }).click();
    await expect.poll(async () => (await listShared(collection)).length, { timeout: 30_000 }).toBeGreaterThan(0);
};

/**
 * Un joueur connecté, admin, avec une ligue, des matchs, une journée Fantazia, un Blitz et des articles de test.
 * Sa session est gardée dans un fichier : chaque test d'écran démarre déjà connecté.
 */
setup('prépare un joueur et des données de test', async ({ page }) => {
    setup.setTimeout(180_000);
    await requireEmulators();

    const email = `testeur-${Date.now()}@exemple.ma`;
    const { uid, token } = await signUp(email, PASSWORD);
    await call(token, 'createProfile', { pseudo: 'Testeur' });
    await makeAdmin(uid);
    const { leagueId } = await call(token, 'createLeague', { name: 'Les Testeurs' });

    // Connexion par l'écran de l'app, comme un joueur
    await page.goto('/');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await expect(page.locator('#contenu')).toBeVisible();

    await page.goto('/?admin=true');
    await page.getByRole('button', { name: 'Matchs', exact: true }).click();
    await seedFrom(page, 'Générer des matchs de test', 'matches');
    await seedFrom(page, 'Ouvrir une journée Fantazia', 'gameweeks');
    await seedFrom(page, 'Ouvrir un Blitz', 'blitz_tournaments');
    await page.getByRole('button', { name: 'Actualités', exact: true }).click();
    await seedFrom(page, 'Créer des articles', 'news');

    const matches = await listShared('matches');
    const match = matches.find((m) => m.fields.status?.stringValue?.startsWith('LIVE')) ?? matches[0];
    const players = (await readShared('fantasy/players_mock')).players?.mapValue?.fields ?? {};
    const seed: Seed = {
        uid,
        matchId: match.id,
        competitionId: Number(match.fields.league_id?.integerValue),
        teamId: Number(match.fields.home_id?.integerValue),
        articleSlug: (await listShared('news'))[0].id,
        playerId: Object.keys(players)[0],
        leagueId: String(leagueId),
    };
    fs.mkdirSync(path.dirname(SEED_FILE), { recursive: true });
    fs.writeFileSync(SEED_FILE, JSON.stringify(seed, null, 2));
    // Firebase garde la session dans IndexedDB
    await page.context().storageState({ path: PLAYER_STATE, indexedDB: true });
});
