import { expect, test, type Locator, type Page } from '@playwright/test';
import fr from '../src/locales/fr.json' with { type: 'json' };

/**
 * Écran Direct de la nouvelle interface : le joueur voit le match du moment, son pronostic
 * et ce qu'il lui reste à faire sans défiler sur téléphone.
 */
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 1280;
const card = (page: Page, title: string) => page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) }).first();
const featured = (page: Page) => page.locator('[data-tone="featured"]');
const bottom = async (locator: Locator) => { const box = await locator.boundingBox(); return box ? box.y + box.height : Infinity; };

test.describe('écran Direct, nouvelle interface', () => {
    test.beforeEach(async ({ page }) => {
        // Même clé que src/next/interfaceChoice.ts
        await page.addInitScript(() => localStorage.setItem('fantazia_interface', 'nouvelle'));
        await page.goto('/');
        await expect(featured(page)).toBeVisible();
    });

    test('le match à l’affiche et « À faire aujourd’hui » se voient sans défiler', async ({ page }) => {
        const todo = card(page, fr.direct.todo);
        await expect(todo.getByRole('listitem').first()).toBeVisible();
        await expect(featured(page).getByRole('heading')).toContainText(fr.direct.featured);

        // Rien n'est caché sous le menu du bas du téléphone
        const menu = page.locator('nav.bottom-bar');
        const limit = await menu.isVisible() ? (await menu.boundingBox())!.y : page.viewportSize()!.height;
        expect(await bottom(featured(page))).toBeLessThanOrEqual(limit);
        expect(await bottom(todo)).toBeLessThanOrEqual(limit);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test('« À faire aujourd’hui » propose le bonus, l’équipe de la journée et le Blitz ouvert', async ({ page }) => {
        const todo = card(page, fr.direct.todo);
        await expect(todo.getByRole('listitem')).toHaveCount(3);
        await expect(todo.getByRole('link', { name: /journée \d+/ })).toHaveAttribute('href', '/fantazia?vue=composer');
        await expect(todo.getByRole('link', { name: /Blitz/ })).toHaveAttribute('href', /^\/blitz\?tournoi=/);
    });

    test('le bonus du jour se coche une fois pris', async ({ page }) => {
        const todo = card(page, fr.direct.todo);
        const bonus = todo.getByRole('listitem').first();
        await expect(bonus).toContainText(/bonus du jour/i);
        // Le téléphone et l'ordinateur partagent le même joueur : le bonus a pu être pris par l'autre
        const claim = bonus.getByRole('button', { name: fr.shop.bonusClaim });
        if (await claim.isVisible()) await claim.click();

        await expect(bonus).toHaveAttribute('data-done', 'true');
        await expect(bonus).toContainText(fr.direct.todoBonusDone);
        await expect(claim).toHaveCount(0);
        await expect(todo).toContainText(/[1-3] sur 3/);
    });

    test('un match ouvert montre ce que rapporte chaque pronostic, et ouvre le match avec ce choix', async ({ page }) => {
        const matches = card(page, fr.home.filter.all).or(page.locator('section').filter({ has: page.getByRole('group', { name: fr.home.filters }) })).first();
        const draw = matches.getByRole('link', { name: new RegExp(`^${fr.match.draw}, rapporte \\d+,\\d{2} fois la mise`) }).first();
        await expect(draw).toContainText(/× \d+,\d{2}/);

        await draw.click();
        await expect(page).toHaveURL(/\/match\/[^?]+\?choix=N$/);
    });

    test('le pronostic donné se retrouve sur l’écran Direct, avec la mise et le gain possible', async ({ page }) => {
        const matches = page.locator('section').filter({ has: page.getByRole('group', { name: fr.home.filters }) }).first();
        const home = matches.getByRole('link', { name: / gagne, rapporte / }).first();
        const href = (await home.getAttribute('href'))!;
        await home.click();
        // Le téléphone et l'ordinateur partagent le même joueur : le pronostic a pu être donné par l'autre
        const submit = page.getByRole('button', { name: /^(Valider|Modifier) : / });
        const saved = page.getByRole('button', { name: fr.bet.saved });
        await expect(submit.or(saved)).toBeVisible();
        if (await submit.isVisible()) await submit.click();
        await expect(saved).toBeVisible();

        await page.goto('/');
        const mine = page.locator(`a[href="${href}"]`).first();
        await expect(mine).toHaveAccessibleName(new RegExp(`, ${fr.match.myPick}$`));
        await expect(card(page, fr.home.myPredictions).getByRole('link').first()).toContainText(/Mise : \d+/);
        // Quand ce match est à l'affiche, la carte rappelle le pronostic et ce qu'il peut rapporter
        if (await featured(page).locator(`a[href="${href}"]`).count() > 0) {
            await expect(featured(page)).toContainText(fr.direct.myPick);
            await expect(featured(page)).toContainText(/Mise : \d+ pièces · Gain possible : \d+ pièces/);
        }
    });

    test('sur ordinateur, trois colonnes : ta journée, les matchs, tes amis', async ({ page }) => {
        for (const title of [fr.direct.myDay, fr.direct.matches, fr.direct.friends]) {
            const heading = page.getByText(title, { exact: true });
            if (isPhone(page)) await expect(heading).toBeHidden(); else await expect(heading).toBeVisible();
        }
        // La ligue du joueur, avec de quoi inviter un ami
        await expect(card(page, 'Les Testeurs').getByRole('link', { name: fr.direct.seeLeague })).toBeVisible();
        // Le classement de la Botola reste sur l'écran, avec le lien vers tous les classements
        await expect(card(page, 'Classement Botola Pro').getByRole('link', { name: fr.standings.all })).toHaveAttribute('href', '/classements');
    });
});
