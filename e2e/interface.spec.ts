import { expect, test } from '@playwright/test';

/** Adresse d'essai de la nouvelle interface : elle ne doit jamais s'afficher sans avoir été demandée. */
const nextInterface = 'nouvelle-interface';

test('sans adresse d’essai, le joueur voit l’interface actuelle', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('#contenu')).toBeVisible();
    await expect(page.getByTestId(nextInterface)).toHaveCount(0);
});

test('l’adresse d’essai affiche la nouvelle interface et le choix reste sur l’appareil', async ({ page }) => {
    await page.goto('/?interface=nouvelle');

    await expect(page.getByTestId(nextInterface)).toBeVisible();
    await expect(page).toHaveURL('/');

    await page.goto('/profil');
    await expect(page.getByTestId(nextInterface)).toBeVisible();
});

test('le lien de retour rend l’interface actuelle', async ({ page }) => {
    await page.goto('/?interface=nouvelle');

    await page.getByTestId(nextInterface).getByRole('link').click();

    await expect(page.locator('#contenu')).toBeVisible();
    await expect(page.getByTestId(nextInterface)).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId(nextInterface)).toHaveCount(0);
});

test('l’administration reste accessible avec la nouvelle interface', async ({ page }) => {
    await page.goto('/?interface=nouvelle');
    await expect(page.getByTestId(nextInterface)).toBeVisible();

    await page.goto('/?admin=true');

    await expect(page.getByRole('button', { name: 'Matchs', exact: true })).toBeVisible();
});
