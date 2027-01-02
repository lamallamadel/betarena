import { expect, test } from '@playwright/test';
import { call, listShared, signUp, writePrediction } from './emulators';

test.use({ storageState: { cookies: [], origins: [] } });

/** « Moi » de la nouvelle interface : chiffres, pronostics et réglages, avec des résultats de toutes sortes. */
test('profil : niveau, chiffres, pronostics et raccourcis', async ({ page }, { project }) => {
    test.setTimeout(90_000);
    const isPhone = project.name === 'telephone';
    const email = `moi-${project.name}-${Date.now()}@exemple.ma`;
    const password = 'motdepasse1';
    const { uid, token } = await signUp(email, password);
    await call(token, 'createProfile', { pseudo: `Yass${project.name.slice(0, 3)}` });
    const matches = await listShared('matches');
    const live = matches.find(({ fields }) => fields.lineups)!;
    const others = matches.filter(({ id }) => id !== live.id);
    const now = Date.now();
    const bets = [
        [live.id, '1N2', { selection: '1', amount: 100, odd: 2.1, status: 'PENDING' }],
        [others[0].id, 'EXACT_SCORE', { selection: '2-1', amount: 50, odd: 3.5, status: 'WON', gain: 175, resolvedAt: now - 1000 }],
        [others[1].id, '1N2', { selection: 'N', amount: 100, odd: 3, status: 'LOST', gain: 0, resolvedAt: now - 2000 }],
        [others[2].id, '1N2', { selection: '2', amount: 200, odd: 1.8, status: 'WON', gain: 360, resolvedAt: now - 3000 }],
    ] as const;
    for (const [index, [matchId, type, fields]] of bets.entries()) await writePrediction(uid, `${matchId}_${type}`, { matchId, type, timestamp: now - index * 60_000, ...fields });

    await page.addInitScript(() => localStorage.setItem('fantazia_interface', 'nouvelle'));
    await page.goto('/');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await expect(page.locator('#contenu')).toBeVisible({ timeout: 30_000 });
    await page.goto('/profil');
    const body = page.locator('#contenu');

    await expect(body.getByText('0 % vers le niveau 2')).toBeVisible();
    await expect(body.getByText('67 %')).toBeVisible();
    await expect(body.getByText('+200 pièces pour chaque ami invité')).toBeVisible();
    await expect(body.getByText('en cours', { exact: true }).filter({ visible: true })).toHaveCount(1);
    await expect(body.getByText('+175').filter({ visible: true })).toHaveCount(isPhone ? 1 : 2);
    if (isPhone) {
        // Trois pronostics, puis tous
        await expect(body.getByText('+360').filter({ visible: true })).toHaveCount(0);
        await body.getByRole('button', { name: 'tout voir' }).click();
        await expect(body.getByText('+360').filter({ visible: true })).toHaveCount(1);
        await expect(body.getByRole('link', { name: 'À propos' }).filter({ visible: true })).toHaveCount(1);
        await body.getByRole('button', { name: /العربية/ }).click();
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    } else {
        await expect(body.getByText('4 pronostics · 2 réussis')).toBeVisible();
        await expect(body.getByText('+210')).toBeVisible();
        await expect(body.getByText('Score exact réussi')).toBeVisible();
        await body.getByRole('button', { name: 'Nuit', exact: true }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    for (const [theme, lang] of process.env.CAPTURES ? [['jeu', 'fr'], ['jour', 'fr'], ['nuit', 'ar']] : []) {
        await page.evaluate(([a, b]) => { localStorage.setItem('fantazia_theme', a); localStorage.setItem('betarena_lang', b); }, [theme, lang]);
        await page.reload();
        await page.waitForTimeout(2500);
        await page.screenshot({ fullPage: true, path: `${process.env.CAPTURES}/c6-${theme}-${project.name}.png` });
    }
});
