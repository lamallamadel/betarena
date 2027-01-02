import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import ar from '../src/locales/ar.json' with { type: 'json' };
import fr from '../src/locales/fr.json' with { type: 'json' };
import { SEED_FILE, type Seed } from './emulators';

/**
 * Chaque écran de l'app doit s'ouvrir, sur téléphone et sur ordinateur, en français et en arabe :
 * un contenu affiché, aucune erreur, rien qui dépasse sur le côté.
 * Une nouvelle page s'ajoute ici en même temps que sa route.
 */
const SCREENS: Record<string, (seed: Seed) => string> = {
    'accueil': () => '/',
    'match': ({ matchId }) => `/match/${matchId}`,
    'compétition': ({ competitionId }) => `/competition/${competitionId}`,
    'équipe': ({ teamId }) => `/equipe/${teamId}`,
    'actualités': () => '/actualites',
    'article': ({ articleSlug }) => `/actualites/${articleSlug}`,
    'classements': () => '/classements',
    'Fantazia': () => '/fantazia',
    'Fantazia, composer': () => '/fantazia?vue=composer',
    'Fantazia, packs': () => '/fantazia?vue=packs',
    'Fantazia, résultats': () => '/fantazia?vue=resultats',
    'Fantazia, marché des joueurs': () => '/fantazia/marche',
    'Fantazia, transferts': () => '/fantazia/transferts',
    'Fantazia, fiche d’un joueur': ({ playerId }) => `/fantazia/joueur/${playerId}`,
    'Fantazia, classement': () => '/fantazia/classement',
    'Fantazia, règles du jeu': () => '/fantazia/regles',
    'ligues': () => '/ligues',
    'ligue': ({ leagueId }) => `/ligues/${leagueId}`,
    'Blitz': () => '/blitz',
    'Blitz, résultats': () => '/blitz?vue=resultats',
    'profil': () => '/profil',
    'à propos': () => '/a-propos',
    'boutique': () => '/boutique',
    'marché des cartes': () => '/marche',
    'mes cartes': () => '/inventaire',
};

const LANGUAGES = { fr: { strings: fr, dir: 'ltr' }, ar: { strings: ar, dir: 'rtl' } } as const;

/** Exceptions et erreurs écrites dans la console pendant la vie de la page. */
const watchErrors = (page: Page) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(`exception : ${error.message}`));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console : ${message.text()}`);
    });
    return errors;
};

/** Attend que l'écran ne bouge plus : les données arrivent par écoute, la page n'a pas de « fin de chargement ». */
const settle = async (page: Page) => {
    const size = () => page.evaluate(() => document.body.innerHTML.length);
    let previous = -1;
    await expect.poll(async () => {
        const current = await size();
        const isStable = current === previous;
        previous = current;
        return isStable;
    }, { intervals: [400], timeout: 15_000, message: 'l’écran change sans arrêt' }).toBe(true);
    await page.evaluate(() => document.fonts.ready);
};

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/**
 * L'interface actuelle (thème sombre), puis la nouvelle dans ses trois thèmes.
 * Le thème jeu, celui du premier lancement, passe partout ; jour et nuit passent sur téléphone
 * en français et sur ordinateur en arabe, ce qui couvre les deux tailles et les deux sens de lecture.
 */
const LOOKS = [
    { name: 'interface actuelle', theme: 'dark', isNext: false, isEverywhere: true },
    { name: 'thème jeu', theme: 'jeu', isNext: true, isEverywhere: true },
    { name: 'thème jour', theme: 'jour', isNext: true, isEverywhere: false },
    { name: 'thème nuit', theme: 'nuit', isNext: true, isEverywhere: false },
] as const;

for (const look of LOOKS) {
    test.describe(look.name, () => {
        test.beforeEach(async ({ page }) => {
            if (!look.isNext) return;
            // Mêmes clés que src/next/interfaceChoice.ts et src/hooks/useTheme.ts
            await page.addInitScript((theme) => {
                localStorage.setItem('fantazia_interface', 'nouvelle');
                localStorage.setItem('fantazia_theme', theme);
            }, look.theme);
        });

        for (const [language, { strings, dir }] of Object.entries(LANGUAGES)) {
            test.describe(`en ${language}`, () => {
                test.beforeEach(async ({ page }, { project }) => {
                    test.skip(!look.isEverywhere && (project.name === 'telephone') !== (language === 'fr'), 'couvert par le thème jeu');
                    // Même clé que src/i18n
                    await page.addInitScript((lang) => localStorage.setItem('betarena_lang', lang), language);
                });

                for (const [name, path] of Object.entries(SCREENS)) {
                    test(`l'écran « ${name} » s'ouvre`, async ({ page }) => {
                        const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8')) as Seed;
                        const errors = watchErrors(page);

                        await page.goto(path(seed));
                        const content = page.locator('#contenu');
                        await expect(content).toBeVisible();
                        await expect(content, 'le chargement ne se termine pas').not.toContainText(strings.common.loading, { timeout: 15_000 });
                        await settle(page);

                        await expect(page.locator('html')).toHaveAttribute('dir', dir);
                        await expect(page.locator('html')).toHaveAttribute('data-theme', look.theme);
                        await expect(content, 'l’écran est vide').not.toBeEmpty();
                        expect((await content.innerText()).trim(), 'l’écran est vide').not.toBe('');
                        await expect(page.getByRole('heading', { name: strings.notFound.title }), 'page introuvable').toHaveCount(0);
                        expect(await overflow(page), 'l’écran dépasse sur le côté (pixels)').toBeLessThanOrEqual(0);
                        expect(errors, 'erreurs pendant l’affichage').toEqual([]);
                    });
                }

                test('une adresse inconnue affiche la page « introuvable »', async ({ page }) => {
                    await page.goto('/adresse-qui-n-existe-pas');

                    await expect(page.getByRole('heading', { name: strings.notFound.title })).toBeVisible();
                    await settle(page);
                    expect(await overflow(page)).toBeLessThanOrEqual(0);
                });
            });
        }
    });
}
