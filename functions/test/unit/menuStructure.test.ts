import assert from "node:assert/strict";
import { test } from "node:test";
import { placeOf, SECTIONS } from "../../../src/next/structure";

/** Rangement de la nouvelle interface : chaque adresse de l'app a sa place dans l'une des cinq entrées. */
const place = (address: string) => {
    const [pathname, search = ""] = address.split("?");
    return placeOf(pathname, search);
};

test("menu : cinq entrées, dans l'ordre", () => {
    assert.deepEqual(SECTIONS.map(({ id }) => id), ["direct", "team", "rankings", "friends", "me"]);
});

test("menu : chaque rubrique se reconnaît à sa propre adresse", () => {
    for (const section of SECTIONS) {
        for (const entry of section.entries) assert.deepEqual(place(entry.to), { section: section.id, entry: entry.id }, entry.to);
    }
});

test("menu : les pages ouvertes depuis une rubrique restent dans cette rubrique", () => {
    const expected: Record<string, [string, string]> = {
        "/match/123": ["direct", "matches"],
        "/competition/200": ["direct", "standings"],
        "/equipe/968": ["direct", "standings"],
        "/classements?ligue=39": ["direct", "standings"],
        "/actualites/un-article": ["direct", "news"],
        "/fantazia?vue=composer": ["team", "fantasy"],
        "/fantazia/marche": ["team", "fantasy"],
        "/fantazia/transferts?sort=p1": ["team", "fantasy"],
        "/fantazia/regles": ["team", "fantasy"],
        "/fantazia/joueur/p1": ["team", "fantasy"],
        "/blitz?tournoi=t1": ["team", "blitz"],
        "/fantazia/classement?ligue=l1": ["rankings", "fantasy"],
        "/fantazia?vue=resultats": ["rankings", "fantasy"],
        "/ligues/l1": ["friends", "leagues"],
    };
    for (const [address, [section, entry]] of Object.entries(expected)) assert.deepEqual(place(address), { section, entry }, address);
});

test("menu : une adresse inconnue n'appartient à aucune entrée", () => {
    assert.equal(place("/adresse-qui-n-existe-pas"), null);
    assert.equal(place("/marcheur"), null);
});
