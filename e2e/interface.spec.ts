import { expect, test, type Page } from '@playwright/test';

/**
 * Adresse d'essai de la nouvelle interface : elle ne doit jamais s'afficher sans avoir été demandée.
 * Pour l'instant, la nouvelle interface se reconnaît à ses thèmes : jeu, jour, nuit.
 */
const theme = (page: Page) => page.locator('html');
const openSettings = async (page: Page) => {
    await page.goto('/profil');
    await page.getByRole('button', { name: 'Paramètres' }).click();
};

test('sans adresse d’essai, le joueur voit l’interface actuelle', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('#contenu')).toBeVisible();
    await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
});

test('l’adresse d’essai affiche la nouvelle interface, en thème jeu, et le choix reste sur l’appareil', async ({ page }) => {
    await page.goto('/?interface=nouvelle');

    await expect(page.locator('#contenu')).toBeVisible();
    await expect(theme(page)).toHaveAttribute('data-theme', 'jeu');
    await expect(page).toHaveURL('/');

    await page.goto('/profil');
    await expect(theme(page)).toHaveAttribute('data-theme', 'jeu');
});

test('les polices du thème se chargent', async ({ page }) => {
    await page.goto('/?interface=nouvelle');
    await expect(page.locator('#contenu')).toBeVisible();

    await expect.poll(() => page.evaluate(() => document.fonts.check('800 20px "Bricolage Grotesque Variable"') && document.fonts.check('16px "DM Sans Variable"'))).toBe(true);
});

test('un joueur qui avait choisi le thème clair arrive sur le thème jour', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('betarena_theme', 'light'));

    await page.goto('/?interface=nouvelle');

    await expect(theme(page)).toHaveAttribute('data-theme', 'jour');
});

test('le thème se choisit dans les paramètres et reste après rechargement', async ({ page }) => {
    await page.goto('/?interface=nouvelle');
    await openSettings(page);

    await page.getByRole('dialog').getByRole('button', { name: 'Nuit', exact: true }).click();

    await expect(theme(page)).toHaveAttribute('data-theme', 'nuit');
    await page.reload();
    await expect(theme(page)).toHaveAttribute('data-theme', 'nuit');
});

test('les paramètres rendent l’interface actuelle, avec son thème', async ({ page }) => {
    await page.goto('/?interface=nouvelle');
    await openSettings(page);

    await page.getByRole('button', { name: /Revenir à l’interface actuelle/ }).click();

    await expect(page.locator('#contenu')).toBeVisible();
    await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
});

test('l’administration reste accessible avec la nouvelle interface', async ({ page }) => {
    await page.goto('/?interface=nouvelle');
    await expect(theme(page)).toHaveAttribute('data-theme', 'jeu');

    await page.goto('/?admin=true');

    await expect(page.getByRole('button', { name: 'Matchs', exact: true })).toBeVisible();
});
