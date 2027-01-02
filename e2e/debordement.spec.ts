import { expect, test } from '@playwright/test';
import { listShared } from './emulators';
import { SECTIONS } from '../src/next/structure';

/** Nouvelle interface : rien n'est coupé, même sur un téléphone de 360 px. */
for (const language of ['fr', 'ar']) {
    test(`les rubriques tiennent dans la largeur (${language})`, async ({ page }, { project }) => {
        test.setTimeout(60_000);
        if (project.name === 'telephone') await page.setViewportSize({ width: 360, height: 740 });
        await page.addInitScript((lang) => {
            localStorage.setItem('fantazia_interface', 'nouvelle');
            localStorage.setItem('betarena_lang', lang);
        }, language);
        for (const { entries } of SECTIONS.filter((section) => section.entries.length > 1)) {
            await page.goto(entries[0].to);
            const menu = page.locator('header + nav');
            await expect(menu.getByRole('link')).toHaveCount(entries.length);
            await page.evaluate(() => document.fonts.ready);
            expect(await menu.evaluate((nav) => nav.scrollWidth - nav.clientWidth), entries[0].to).toBeLessThanOrEqual(0);
        }
    });
}

test('compositions : tous les joueurs restent entiers sur le terrain', async ({ page }, { project }) => {
    await page.addInitScript(() => localStorage.setItem('fantazia_interface', 'nouvelle'));
    const match = (await listShared('matches')).find(({ fields }) => fields.lineups)!;
    await page.goto(`/match/${match.id}`);
    if (project.name === 'telephone') await page.getByRole('button', { name: 'Compos', exact: true }).click();
    const players = page.locator('#contenu li.absolute');
    await expect(players.filter({ visible: true })).toHaveCount(11);
    const outside = await players.evaluateAll((items) => items.filter((item) => {
        const field = item.closest('[dir="ltr"]')!.getBoundingClientRect();
        const box = item.getBoundingClientRect();
        return box.top < field.top || box.bottom > field.bottom;
    }).length);
    expect(outside).toBe(0);
});
