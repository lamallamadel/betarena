import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { coinsChange, EXACT_SCORE_MULTIPLIER, holdsWith, isValidStake, MAX_STAKE, MIN_STAKE, possibleGain, promisedGain } from "../../../src/features/match/bet";
import { multiplierOf } from "../../../src/features/match/status";

/**
 * Le pronostic tel que l'écran l'annonce : mise, gain possible, résultat.
 * Le serveur (functions/src/economy.ts) décide ; ces tests vérifient que l'écran annonce la même chose.
 */
const server = fs.readFileSync(path.join(__dirname, "../../src/economy.ts"), "utf8");
const serverNumber = (pattern: RegExp) => Number(server.match(pattern)?.[1] ?? NaN);

test("pronostic : les bornes de la mise sont celles du serveur", () => {
    assert.equal(MIN_STAKE, serverNumber(/const MIN_STAKE = (\d+);/));
    assert.equal(MAX_STAKE, serverNumber(/const MAX_STAKE = (\d+);/));
    assert.equal(isValidStake(MIN_STAKE), true);
    assert.equal(isValidStake(MAX_STAKE), true);
    assert.equal(isValidStake(MIN_STAKE - 1), false);
    assert.equal(isValidStake(MAX_STAKE + 1), false);
    assert.equal(isValidStake(50.5), false);
});

test("pronostic : sans cote, les multiples de la mise sont ceux du serveur", () => {
    assert.equal(EXACT_SCORE_MULTIPLIER * 100, serverNumber(/"EXACT_SCORE": (\d+),/));
    assert.equal(multiplierOf({}, "1") * 100, serverNumber(/"1N2": (\d+),/));
    assert.equal(multiplierOf({ odds: { h: 1.81, n: 3.04, a: 3.48 } }, "2"), 3.48);
});

test("pronostic : le gain annoncé suit le calcul du serveur, arrondi à la pièce inférieure", () => {
    // Même formule que placeBet : Math.floor(mise × cote)
    assert.match(server, /Math\.floor\(stake \* odd\)/);
    assert.equal(possibleGain(100, 2.4), 240);
    assert.equal(possibleGain(50, EXACT_SCORE_MULTIPLIER), 175);
    assert.equal(possibleGain(33, 1.81), 59);
    assert.equal(possibleGain(10000, 3.48), 34800);
    for (const stake of [10, 37, 50, 100, 200, 500, 9999]) {
        for (const odd of [1.01, 1.63, 2, 2.29, 3.04, 4.33]) assert.equal(possibleGain(stake, odd), Math.floor(stake * odd));
    }
});

test("pronostic : un pronostic enregistré garde le gain écrit par le serveur", () => {
    assert.equal(promisedGain({ type: "1N2", amount: 100, odd: 2.1, potentialGain: 210 }), 210);
    // Pronostics anciens, sans gain enregistré : même calcul
    assert.equal(promisedGain({ type: "1N2", amount: 100, odd: 2.1 }), 210);
    assert.equal(promisedGain({ type: "1N2", amount: 100, odd: 0 }), 200);
    assert.equal(promisedGain({ type: "EXACT_SCORE", amount: 50, odd: 0 }), 175);
});

test("pronostic : « si ça tient » suit le score en cours", () => {
    const winner = (selection: string) => ({ type: "1N2" as const, selection });
    assert.equal(holdsWith(winner("1"), { h: 2, a: 1 }), true);
    assert.equal(holdsWith(winner("N"), { h: 2, a: 1 }), false);
    assert.equal(holdsWith(winner("N"), { h: 0, a: 0 }), true);
    assert.equal(holdsWith(winner("2"), { h: 0, a: 3 }), true);
    assert.equal(holdsWith({ type: "EXACT_SCORE", selection: "2-1" }, { h: 2, a: 1 }), true);
    assert.equal(holdsWith({ type: "EXACT_SCORE", selection: "2-1" }, { h: 1, a: 2 }), false);
});

test("pronostic : après le match, les pièces reçues ou perdues", () => {
    assert.equal(coinsChange({ status: "WON", gain: 240, amount: 100 }), 240);
    assert.equal(coinsChange({ status: "LOST", gain: 0, amount: 100 }), -100);
    assert.equal(coinsChange({ status: "VOID", gain: 100, amount: 100 }), 0);
});
