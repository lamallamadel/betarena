import { expect, test, type Locator, type Page } from '@playwright/test';
import fr from '../src/locales/fr.json' with { type: 'json' };
import { call, makeAdmin, readUserDoc, signUp, writeUserDoc, type Json } from './emulators';

/**
 * « Mon équipe » de la nouvelle interface : le joueur compose une équipe complète, fait un transfert
 * et s'inscrit à un Blitz sans repasser par l'ancienne interface. Les points affichés sont ceux du serveur.
 */
const PASSWORD = 'motdepasse1';
const isWide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1280;
const card = (page: Page, title: string) => page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) }).first();
const said = (page: Page, text: string) => expect(page.getByText(text, { exact: true }).first()).toBeVisible();
/** Postes du marché, dans l'ordre de l'équipe : libellé du filtre et nombre de joueurs à choisir. */
const SQUAD = [[fr.fantasy.short.GK, 2], [fr.fantasy.short.DEF, 5], [fr.fantasy.short.MID, 5], [fr.fantasy.short.FWD, 3]] as const;
/** Boutons « Ajouter tel joueur » encore permis : un club complet ou un budget dépassé désactive le sien. */
const addable = (scope: Locator) => scope.locator('button[aria-label^="Ajouter "]:enabled');

// Un joueur neuf par taille d'écran : le téléphone et l'ordinateur ne se gênent pas
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Mon équipe, nouvelle interface', () => {
    test('composer une équipe, faire un transfert et s’inscrire à un Blitz', async ({ page }, { project }) => {
        test.setTimeout(240_000);
        const email = `equipe-${project.name}-${Date.now()}@exemple.ma`;
        const { uid, token } = await signUp(email, PASSWORD);
        await call(token, 'createProfile', { pseudo: `Eq${Date.now() % 1_000_000}${project.name.slice(0, 3)}` });
        // La journée de test est réservée aux admins : elle paie de vraies pièces
        await makeAdmin(uid);

        // Même clé que src/next/interfaceChoice.ts
        await page.addInitScript(() => localStorage.setItem('fantazia_interface', 'nouvelle'));
        await page.goto('/');
        await page.getByLabel('E-mail').fill(email);
        await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
        await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
        const content = page.locator('#contenu');
        await expect(content).toBeVisible();
        // Une seule rangée de rubriques : celle du menu, jamais les onglets de l'ancienne interface
        const oldTabs = page.getByRole('group', { name: fr.fantasy.sections });

        await test.step('composer quinze joueurs depuis le marché', async () => {
            await page.goto('/fantazia');
            await page.getByRole('link', { name: fr.fantasy.startAction, exact: true }).click();
            await expect(page).toHaveURL(/\/fantazia\/marche/);
            await expect(oldTabs).toHaveCount(0);
            // Ordinateur : le marché est la troisième colonne de l'équipe ; téléphone : sa propre page
            const market = isWide(page) ? card(page, fr.myTeam.playerMarket) : content;
            await market.getByLabel(fr.market.sort).selectOption('prix');
            const positions = market.getByRole('group', { name: fr.market.position });
            for (const [label, count] of SQUAD) {
                const filter = positions.getByRole('button', { name: label });
                await filter.click();
                for (let chosen = 1; chosen <= count; chosen++) {
                    await addable(market).first().click();
                    await expect(filter).toContainText(`${chosen}/${count}`);
                }
            }
            if (!isWide(page)) await page.getByRole('link', { name: fr.fantasy.seeTeam, exact: true }).click();
            await expect(card(page, fr.myTeam.manage)).toBeVisible();
            await expect(page.getByText(fr.fantasy.chooseCaptain)).toBeVisible();
        });

        await test.step('nommer un capitaine et enregistrer', async () => {
            await page.getByRole('button', { name: new RegExp(`, ${fr.fantasy.position.FWD}$`) }).first().click();
            await page.getByRole('button', { name: fr.fantasy.makeCaptain, exact: true }).click();
            await page.getByRole('button', { name: fr.fantasy.save, exact: true }).click();
            await said(page, fr.fantasy.saved);
            await said(page, fr.fantasy.savedShort);
            // Avant la première journée, aucun point n'est affiché : rien n'est inventé
            await expect(page.getByText(fr.fantasy.noResultsText)).toBeVisible();
            await expect(page.getByText(fr.myTeam.editable)).toBeVisible();
        });

        await test.step('faire un transfert', async () => {
            // Les transferts commencent après une première journée jouée : on pose ici ce que le serveur écrit au verrouillage
            const team = await readUserDoc(uid, 'fantasy_teams/mock') as { players: Json } & Record<string, Json>;
            await writeUserDoc(uid, 'fantasy_teams/mock', { ...team, transfers: { gameweek_id: 'journee-precedente', free: 1, base: team.players } });
            await page.goto('/fantazia');
            await expect(card(page, fr.myTeam.manage).getByRole('link', { name: new RegExp(fr.fantasy.transfers) })).toContainText('1');

            // Un milieu, pour ne pas toucher au capitaine
            await page.getByRole('button', { name: new RegExp(`, ${fr.fantasy.position.MID}$`) }).first().click();
            await page.getByRole('link', { name: fr.fantasy.replaceBy, exact: true }).click();
            await expect(oldTabs).toHaveCount(0);
            await addable(content).first().click();
            await expect(page).toHaveURL(/\/fantazia\/transferts$/);
            await page.getByRole('button', { name: fr.fantasy.confirm, exact: true }).click();
            await said(page, fr.fantasy.transfersSaved);
            // Le serveur a gardé l'équipe de départ : le transfert gratuit est dépensé
            await expect.poll(async () => {
                const saved = await readUserDoc(uid, 'fantasy_teams/mock') as { players: { player: { id: string } }[]; transfers: { base: { player: { id: string } }[] } };
                const before = saved.transfers.base.map((p) => p.player.id);
                return saved.players.filter((p) => !before.includes(p.player.id)).length;
            }).toBe(1);

            // Le lien de retour ramène à l'équipe, sans onglets
            await content.getByRole('link', { name: fr.fantasy.team, exact: true }).click();
            await expect(page).toHaveURL(/\/fantazia$/);
            await said(page, fr.fantasy.savedShort);
        });

        await test.step('s’inscrire à un Blitz et choisir ses cinq joueurs', async () => {
            const blitz = card(page, fr.nav.blitz);
            await blitz.getByRole('button', { name: /S’inscrire/ }).click();
            await page.getByRole('button', { name: fr.blitz.joinConfirm, exact: true }).click();
            await expect(page).toHaveURL(/\/blitz\?tournoi=/);
            // Un gardien, un défenseur, deux milieux, un attaquant
            const lines = content.locator('section > ul');
            await expect(lines).toHaveCount(4);
            for (const [line, picks] of [[0, 1], [1, 1], [2, 2], [3, 1]]) {
                for (let i = 0; i < picks; i++) await lines.nth(line).getByRole('button').nth(i).click();
            }
            await page.getByRole('button', { name: fr.fantasy.save, exact: true }).click();
            await said(page, fr.fantasy.saved);

            await page.goto('/fantazia');
            await expect(card(page, fr.nav.blitz)).toContainText(fr.blitz.state.ready);
            await expect(card(page, fr.nav.blitz).getByRole('link', { name: fr.fantasy.seeMyTeam, exact: true })).toHaveAttribute('href', /\/blitz\?tournoi=/);
            // L'inscription a coûté 100 pièces sur les 500 du départ
            await expect(page.locator('header').getByRole('link', { name: /400/ })).toBeVisible();
        });

        await test.step('les points affichés sont ceux que le serveur a comptés', async () => {
            const team = await readUserDoc(uid, 'fantasy_teams/mock') as Record<string, Json>;
            await writeUserDoc(uid, 'lineups/journee-terminee', {
                gameweek_id: 'journee-terminee', gameweek_number: 14, is_mock: true, status: 'FINISHED',
                formation: team.formation, captain_id: team.captain_id,
                players: (team.players as { [key: string]: Json }[]).map((p) => ({ ...p, state: p.slot as number <= 11 ? 'played' : 'unused', points: p.slot === 1 ? 6 : 0 })),
                score_total: 47, coins_won: 470, xp_won: 47,
            });
            const lead = page.locator('[data-tone="featured"]');
            await expect(lead.locator('bdi').first()).toHaveText('47');
            await expect(lead).toContainText(fr.fantasy.gameweek.replace('{{number}}', '14'));
            await expect(lead).toContainText('470');
            // Le détail par joueur : sous les points sur téléphone, dans la carte voisine sur ordinateur
            const detail = isWide(page) ? card(page, fr.fantasy.detail) : lead;
            await expect(detail.getByRole('link', { name: fr.fantasy.seeResults, exact: true })).toHaveAttribute('href', '/fantazia?vue=resultats');
            if (isWide(page)) await expect(detail.getByRole('listitem').first()).toContainText('6');
        });
    });
});
