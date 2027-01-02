import { expect, test, type Page } from '@playwright/test';
import fr from '../src/locales/fr.json' with { type: 'json' };
import { SECTIONS } from '../src/next/structure';

/**
 * Menu de la nouvelle interface : cinq entrées, les mêmes sur téléphone et sur ordinateur,
 * et chaque rubrique actuelle à trois touches au plus de l'accueil.
 */
const label = (key: string) => key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], fr) as string;
/** Le menu existe deux fois dans la page : en haut pour l'ordinateur, en bas pour le téléphone. */
const mainMenu = (page: Page) => page.locator('nav[aria-label="Navigation principale"]:visible');
const address = (page: Page) => { const { pathname, search } = new URL(page.url()); return pathname + search; };

test.describe('nouvelle interface', () => {
    test.beforeEach(async ({ page }) => {
        // Même clé que src/next/interfaceChoice.ts
        await page.addInitScript(() => localStorage.setItem('fantazia_interface', 'nouvelle'));
    });

    test('le menu a cinq entrées : Direct, Mon équipe, Classements, Mes amis, Moi', async ({ page }) => {
        await page.goto('/');

        await expect(mainMenu(page)).toHaveCount(1);
        await expect(mainMenu(page).getByRole('link')).toHaveText(['Direct', 'Mon équipe', 'Classements', 'Mes amis', 'Moi']);
        await expect(mainMenu(page).getByRole('link', { name: 'Direct' })).toHaveAttribute('aria-current', 'true');
    });

    for (const section of SECTIONS) {
        for (const [index, entry] of section.entries.entries()) {
            test(`« ${label(section.label)} › ${label(entry.label)} » s'ouvre en ${index === 0 ? 'une touche' : 'deux touches'}`, async ({ page }) => {
                await page.goto(section.id === 'direct' ? '/profil' : '/');
                await expect(page.locator('#contenu')).toBeVisible();

                await mainMenu(page).getByRole('link', { name: label(section.label) }).click();
                const sections = page.getByRole('navigation', { name: label(section.label), exact: true });
                if (index > 0) await sections.getByRole('link', { name: label(entry.label), exact: true }).click();

                await expect.poll(() => address(page)).toBe(entry.to);
                await expect(mainMenu(page).getByRole('link', { name: label(section.label) })).toHaveAttribute('aria-current', 'true');
                if (section.entries.length > 1) await expect(sections.getByRole('link', { name: label(entry.label), exact: true })).toHaveAttribute('aria-current', 'page');
                await expect(page.getByRole('heading', { name: fr.notFound.title })).toHaveCount(0);
            });
        }
    }

    test('les règles du jeu sont à trois touches : Mon équipe, puis « Lire toutes les règles »', async ({ page }) => {
        await page.goto('/');

        await mainMenu(page).getByRole('link', { name: 'Mon équipe' }).click();
        await page.locator('#contenu').getByRole('link', { name: fr.rules.readAll, exact: true }).click();

        await expect.poll(() => address(page)).toBe('/fantazia/regles');
        // Une seule rangée de rubriques, celle du menu : les onglets de l'ancienne interface ont disparu
        await expect(page.getByRole('group', { name: fr.fantasy.sections })).toHaveCount(0);
        // Et la page ramène à l'équipe
        await page.locator('#contenu').getByRole('link', { name: fr.fantasy.team, exact: true }).click();
        await expect.poll(() => address(page)).toBe('/fantazia');
    });

    test('les paramètres sont à trois touches : Moi, puis la roue', async ({ page }) => {
        await page.goto('/');

        await mainMenu(page).getByRole('link', { name: 'Moi' }).click();
        await page.getByRole('button', { name: fr.settings.title }).click();

        await expect(page.getByRole('dialog')).toBeVisible();
    });
});

test('l’interface actuelle garde son menu', async ({ page }) => {
    await page.goto('/');

    await expect(mainMenu(page).getByRole('link', { name: 'Fantazia' })).toBeVisible();
    await expect(mainMenu(page).getByRole('link', { name: 'Mon équipe' })).toHaveCount(0);
});
