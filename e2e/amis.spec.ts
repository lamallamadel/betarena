import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { call, fixtureLeague, SEED_FILE, signUp, type Seed } from './emulators';

const MEMBERS = [['Karim', 31, 6, 13], ['Yassine', 29, 5, 14], ['Salma', 27, 5, 12], ['Hamza', 22, 4, 10], ['Ilyas', 18, 3, 9], ['Nadia', 11, 1, 8]] as const;
const MESSAGES = [['Karim', 'Le Raja va tenir, tu crois ?'], ['Yassine', 'J’ai misé 100 dessus, alors oui.'], ['Salma', 'Attends le match de 20:15…']] as const;

/** « Mes amis » de la nouvelle interface : une ligue de six, son podium, sa suite et son chat. Compte à part : cette ligue passerait devant celle du joueur partagé sur l'écran Direct. */
test.describe('compte à part', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('une ligue : podium, suite du classement, invitation et chat sur le même écran', async ({ page }, { project }) => {
        test.setTimeout(90_000);
        const email = `amis-${project.name}-${Date.now()}@exemple.ma`;
        const password = 'motdepasse1';
        const { uid, token } = await signUp(email, password);
        await call(token, 'createProfile', { pseudo: `Yass${project.name.slice(0, 3)}` });
        const id = `amis-${uid}`;
        const idOf = (name: string) => (name === 'Yassine' ? uid : `${id}-${name}`);
        await fixtureLeague(id, {
            name: 'Les Tangérois', code: 'TNG4K2', ownerId: uid, memberIds: MEMBERS.map(([name]) => idOf(name)),
            members: Object.fromEntries(MEMBERS.map(([pseudo, points, exact, winners]) => [idOf(pseudo), { pseudo, points, exact, winners, joinedAt: 100, avatar: null }])),
        });
        for (const [index, [pseudo, content]] of MESSAGES.entries()) {
            await fixtureLeague(`${id}/messages/m${index}`, { roomId: `league-${id}`, userId: idOf(pseudo), pseudo, type: 'TEXT', content, timestamp: 1000 + index, isReported: false, reportCount: 0 });
        }
        await page.addInitScript(() => localStorage.setItem('fantazia_interface', 'nouvelle'));
        await page.goto('/');
        await page.getByLabel('E-mail').fill(email);
        await page.getByLabel('Mot de passe', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
        await expect(page.locator('#contenu')).toBeVisible();
        await page.goto(`/ligues/${id}`);
        const body = page.locator('#contenu');

        // La page s'ouvre en haut : amener la ligue choisie dans la barre ne fait pas défiler la page
        await expect(body.getByRole('list', { name: 'Chat de la ligue' })).toBeVisible();
        expect(await page.evaluate(() => window.scrollY)).toBe(0);

        const podium = body.getByRole('list', { name: 'Podium' });
        await expect(podium.getByRole('listitem')).toHaveCount(3);
        await expect(podium).toContainText('31 pts');
        await expect(body.getByText('À 2 pts de')).toBeVisible();
        await expect(body.getByText('Un score exact et tu passes en tête.')).toBeVisible();
        // Sur téléphone, le podium remplace les trois premières lignes ; sur ordinateur, le tableau est entier
        await expect(body.locator('table').first().locator('tbody tr').filter({ visible: true })).toHaveCount(project.name === 'telephone' ? 3 : 6);

        const chat = body.getByRole('list', { name: 'Chat de la ligue' });
        await expect(chat.getByRole('listitem')).toHaveCount(3);
        // On signale les messages des autres, pas les siens
        await expect(chat.getByRole('button')).toHaveCount(2);

        await body.getByRole('button', { name: 'Chat général' }).click();
        await expect(page.getByRole('dialog', { name: 'Chat général' }).getByLabel('Écrire un message')).toBeVisible();
        await page.keyboard.press('Escape');
        if (project.name === 'telephone') await body.getByRole('button', { name: '+ Ligue' }).click();
        await page.getByRole('button', { name: 'Entrer un code' }).click();
        await expect(page.getByLabel('Code d’invitation')).toBeVisible();
        await page.keyboard.press('Escape');
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
});

test('une ligue en arabe s’ouvre en haut de la page', async ({ page }) => {
    const { leagueId } = JSON.parse(readFileSync(SEED_FILE, 'utf8')) as Seed;
    await page.addInitScript(() => {
        localStorage.setItem('fantazia_interface', 'nouvelle');
        localStorage.setItem('betarena_lang', 'ar');
    });
    await page.goto(`/ligues/${leagueId}`);
    await expect(page.locator('#contenu').getByPlaceholder('اكتب رسالة')).toBeVisible();
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});
