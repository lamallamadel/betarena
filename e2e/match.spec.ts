import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import fr from '../src/locales/fr.json' with { type: 'json' };
import { listShared, readPrediction, SEED_FILE, writePrediction, type Seed } from './emulators';

/**
 * Écran du match de la nouvelle interface : miser prend trois touches, le gain affiché est celui
 * que le serveur enregistre, et le joueur voit ce que le score change pour lui pendant et après le match.
 */
const seed = () => JSON.parse(fs.readFileSync(SEED_FILE, 'utf8')) as Seed;
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;
const card = (page: Page, title: string) => page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) }).first();
const amount = (text: string | null) => Number((text ?? '').replace(/[^\d]/g, ''));
const STAKE = 200;
/** Téléphone : une rubrique à la fois ; le pronostic n'est plus la première une fois le match commencé. */
const openBetTab = async (page: Page) => {
    if (isPhone(page)) await page.getByRole('group', { name: fr.match.sections }).getByRole('button', { name: fr.match.tab.bet, exact: true }).click();
};

test.describe('écran du match, nouvelle interface', () => {
    test.beforeEach(async ({ page }) => {
        // Même clé que src/next/interfaceChoice.ts
        await page.addInitScript(() => localStorage.setItem('fantazia_interface', 'nouvelle'));
    });

    test('miser prend trois touches, et le gain affiché est celui que le serveur enregistre', async ({ page }) => {
        await page.goto('/');
        // Un autre match que celui des tests de l'écran Direct : le dernier encore ouvert, sur l'équipe qui se déplace
        const pick = page.locator('a[href*="?choix=2"]').last();
        const matchId = decodeURIComponent((await pick.getAttribute('href'))!.split('/')[2].split('?')[0]);

        // 1 : le pronostic, depuis la liste des matchs
        await pick.click();
        const bet = card(page, fr.bet.title);
        await expect(bet.getByRole('group', { name: fr.bet.winner }).getByRole('button').nth(2)).toHaveAttribute('aria-pressed', 'true');
        // 2 : la mise
        await bet.getByRole('button', { name: String(STAKE), exact: true }).click();
        const shown = amount(await bet.getByTestId('gain').textContent());
        const odd = Number((await bet.getByRole('group', { name: fr.bet.winner }).getByRole('button').nth(2).locator('bdi').last().textContent())!.replace('×', '').replace(',', '.'));
        expect(shown).toBe(Math.floor(STAKE * odd));
        await expect(bet.getByTestId('balance-after')).toHaveText(/^\d[\d\s  ]* pièces$/);
        // 3 : valider. Le téléphone et l'ordinateur partagent le même joueur : le pronostic a pu être donné par l'autre
        const submit = bet.getByRole('button', { name: /^(Valider|Modifier) : / });
        const saved = bet.getByRole('button', { name: fr.bet.saved });
        await expect(submit.or(saved)).toBeVisible();
        if (await submit.isVisible()) await submit.click();
        await expect(saved).toBeVisible();

        // Ce que le serveur a écrit, et qu'il paiera si le pronostic est juste
        const stored = await readPrediction(seed().uid, `${matchId}_1N2`);
        expect(stored).toMatchObject({ selection: '2', source: 'server' });
        expect(Number(stored!.amount)).toBe(STAKE);
        expect(Number(stored!.potentialGain)).toBe(shown);
    });

    test('pendant le match : ce que le score change pour toi, et tout le match sans quitter l’écran', async ({ page }) => {
        const { uid, matchId } = seed();
        const match = (await listShared('matches')).find(({ id }) => id === matchId)!;
        const score = match.fields.score?.mapValue?.fields ?? {};
        const leader = Number(score.h?.integerValue) > Number(score.a?.integerValue) ? '1' : Number(score.h?.integerValue) < Number(score.a?.integerValue) ? '2' : 'N';
        // Le vainqueur ne se pronostique plus après le coup d'envoi : le pronostic est posé à la place du serveur
        await writePrediction(uid, `${matchId}_1N2`, { userId: uid, matchId, type: '1N2', selection: leader, amount: 100, odd: 2.1, potentialGain: 210, status: 'PENDING', source: 'server', timestamp: Date.now() });

        await page.goto(`/match/${matchId}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const impact = card(page, fr.matchScreen.impactGoal).or(card(page, fr.matchScreen.impactNow)).first();
        await expect(impact).toContainText(/\+210\u2069 pièces si ça tient/);
        await expect(impact).toContainText('Mise : 100 pièces');
        // Le pronostic fermé reste affiché, avec ce qu'il rapportera
        await openBetTab(page);
        await expect(card(page, fr.bet.title)).toContainText(fr.matchScreen.gain);

        const sections = [fr.match.summary, fr.match.lineups, fr.match.chat];
        if (isPhone(page)) {
            // Téléphone : une rubrique à la fois
            const tabs = page.getByRole('group', { name: fr.match.sections });
            for (const [tab, title] of [[fr.match.tab.summary, sections[0]], [fr.match.tab.lineups, sections[1]], [fr.match.tab.chat, sections[2]]]) {
                await tabs.getByRole('button', { name: tab, exact: true }).click();
                await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
            }
        } else {
            // Ordinateur : tout est visible sans changer de rubrique
            await expect(page.getByRole('group', { name: fr.match.sections })).toBeHidden();
            for (const title of sections) await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
        }
    });

    test('après le match : le résultat du pronostic, en pièces reçues ou perdues', async ({ page }) => {
        const { uid } = seed();
        const finished = (await listShared('matches')).filter((m) => m.fields.status?.stringValue === 'FINISHED').map(({ id }) => id).sort();
        const [won, lost] = finished;
        const base = { userId: uid, type: '1N2', selection: '1', amount: 100, odd: 2.4, potentialGain: 240, source: 'server', timestamp: Date.now() };
        await writePrediction(uid, `${won}_1N2`, { ...base, matchId: won, status: 'WON', gain: 240 });
        await writePrediction(uid, `${lost}_1N2`, { ...base, matchId: lost, status: 'LOST', gain: 0 });

        await page.goto(`/match/${won}`);
        await expect(card(page, fr.matchScreen.result)).toContainText(/\+240\u2069 pièces/);
        await page.goto(`/match/${lost}`);
        await expect(card(page, fr.matchScreen.result)).toContainText(/−100\u2069 pièces/);
        await openBetTab(page);
        await expect(card(page, fr.bet.title)).toContainText(fr.match.closed);
    });
});
