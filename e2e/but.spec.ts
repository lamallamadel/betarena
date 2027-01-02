import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { call, fixtureLeague, listShared, SEED_FILE, signUp, writePrediction, writeShared, writeUserDoc, type Seed } from './emulators';

test.use({ storageState: { cookies: [], origins: [] } });

/** Ce qu'un but change : le pronostic, et la place dans la ligue si le score tient. Compte à part, pour ne pas changer la ligue du joueur partagé. */
test('pendant le match : le dernier but, le gain promis et la place que je prendrais', async ({ page }, { project }) => {
    test.setTimeout(120_000);
    const { matchId } = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8')) as Seed;
    const email = `but-${project.name}-${Date.now()}@exemple.ma`;
    const password = 'motdepasse1';
    const { uid, token } = await signUp(email, password);
    const pseudo = `Yass${project.name.slice(0, 3)}`;
    await call(token, 'createProfile', { pseudo });
    const match = (await listShared('matches')).find(({ id }) => id === matchId)!;
    const score = match.fields.score?.mapValue?.fields ?? {};
    const [h, a] = [Number(score.h?.integerValue), Number(score.a?.integerValue)];
    await writePrediction(uid, `${matchId}_1N2`, { matchId, type: '1N2', selection: h > a ? '1' : h < a ? '2' : 'N', amount: 100, odd: 2.1, potentialGain: 210, status: 'PENDING', timestamp: Date.now() });
    const member = (name: string, points: number, exact: number) => ({ pseudo: name, avatar: null, joinedAt: 100, points, exact, winners: 3 });
    await fixtureLeague(`but-${uid}`, {
        name: 'Les Tangérois', code: 'BUT4K2', ownerId: uid, memberIds: [uid, `${uid}-k`, `${uid}-s`],
        members: { [uid]: member(pseudo, 28, 5), [`${uid}-k`]: member('Karim', 31, 6), [`${uid}-s`]: member('Salma', 29, 4) },
    });
    if (process.env.CAPTURES) {
        // Journée en cours, avec le buteur comme capitaine : réservé aux captures, car la journée est commune à tous les tests
        await writeShared('gameweeks/journee-captures', { number: 99, status: 'LIVE', is_mock: true, deadline_at: Date.now() - 3 * 3600_000 });
        await writeUserDoc(uid, 'lineups/journee-captures', { gameweek_id: 'journee-captures', gameweek_number: 99, is_mock: true, formation: '4-3-3', captain_id: 'h', status: 'LOCKED', players: [{ slot: 9, player: { id: 'h', name: 'Haddad', club: 'AS FAR', position: 'MID' } }] });
    }

    await page.addInitScript(() => localStorage.setItem('fantazia_interface', 'nouvelle'));
    await page.goto('/');
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await expect(page.locator('#contenu')).toBeVisible({ timeout: 30_000 });
    await page.goto(`/match/${matchId}`);

    const impact = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Ce que ce but change pour toi' }) });
    await expect(impact).toContainText('pièces si ça tient');
    // 28 + 1 point : à égalité avec Salma, mais avec plus de scores exacts
    await expect(impact).toContainText('Tu passerais 2e');
    await expect(impact).toContainText('Les Tangérois · À 2 pts de');
    await expect(impact).toContainText('Provisoire.');
    await expect(page.locator('.goal-banner')).toContainText(/^But/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

    for (const [theme, lang] of process.env.CAPTURES ? [['jeu', 'fr'], ['jour', 'fr'], ['nuit', 'ar']] : []) {
        await page.evaluate(([x, y]) => { localStorage.setItem('fantazia_theme', x); localStorage.setItem('betarena_lang', y); window.scrollTo(0, 0); }, [theme, lang]);
        await page.reload();
        await page.waitForTimeout(2000);
        if (project.name === 'telephone') await page.locator('.segments').last().getByRole('button').nth(2).click();
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ fullPage: true, path: `${process.env.CAPTURES}/c7-${theme}-${project.name}.png` });
    }
});
