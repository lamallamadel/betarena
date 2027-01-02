import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

/**
 * Lisibilité des trois thèmes de la nouvelle interface : chaque couleur de texte doit se détacher
 * de chaque fond sur lequel les écrans la posent (rapport de contraste WCAG d'au moins 4,5).
 */
const css = fs.readFileSync(path.join(__dirname, "../../../src/index.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const THEMES = ["jeu", "jour", "nuit"];
const MIN_RATIO = 4.5;
/** Textes, puis fonds sur lesquels ils sont écrits. */
const TEXTS = ["ink", "muted", "accent", "live", "gold"];
const GROUNDS = ["app", "surface", "surface-2"];

type Tokens = Record<string, string>;

/** Variables de couleur de chaque bloc « sélecteur { … } », par sélecteur. */
const blocks = new Map<string, Tokens>();
for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const tokens: Tokens = Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(([, name, value]) => [name, value]));
    // Un même sélecteur peut revenir plus bas (dans une requête de taille d'écran) : ses variables s'ajoutent
    for (const selector of selectors.split(",").map((text) => text.trim())) blocks.set(selector, { ...blocks.get(selector), ...tokens });
}

const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
};

const check = (name: string, tokens: Tokens, pairs: [string, string][]) => {
    const weak = pairs
        .map(([text, ground]) => ({ text, ground, value: ratio(tokens[text], tokens[ground]) }))
        .filter(({ value }) => value < MIN_RATIO)
        .map(({ text, ground, value }) => `${text} sur ${ground} : ${value.toFixed(2)}`);
    assert.deepEqual(weak, [], name);
};

for (const theme of THEMES) {
    const page = blocks.get(`[data-theme="${theme}"]`);
    const scopes = ["[data-theme=\"dark\"]", "[data-chrome]", "[data-tone=\"card\"]", "[data-tone=\"featured\"]"];

    test(`thème ${theme} : les textes se lisent sur la page, dans les blocs sombres, l'en-tête et les cartes`, () => {
        assert.ok(page, "thème absent de src/index.css");
        const readable = TEXTS.flatMap((text) => GROUNDS.map((ground): [string, string] => [text, ground]));
        const always: [string, string][] = [["on-accent", "accent"], ["ink", "highlight"], ["muted", "highlight"], ["on-button", "button"], ["on-strong", "strong"]];
        // Onglet ouvert du thème jeu (segments) : couleurs de la page inversées ; le halo est le fond le plus clair derrière un texte
        const halo = css.match(new RegExp(`\\[data-theme="${theme}"\\] \\{[^}]*--halo:[^;]*(#[0-9a-f]{6})`, "i"))?.[1];
        if (halo) check("halo", { ...page, halo }, [["ink", "halo"], ["muted", "halo"]]);
        if (page.mint) check("pastilles du match", page, [["on-action", "mint"], ["on-action", "coral"]]);
        check("page", page, [...readable, ...always, ["on-action", "action"]]);
        for (const scope of scopes) {
            const own = blocks.get(`[data-theme="${theme}"] ${scope}`);
            assert.ok(own, `${scope} absent pour le thème ${theme}`);
            // Une carte est un fond : le texte s'y écrit, ou sur une puce (surface-2) posée dessus
            const grounds = scope.includes("tone") ? readable.filter(([, ground]) => ground !== "app") : readable;
            check(scope, { ...page, ...own }, [...grounds, ...always]);
        }
    });
}
