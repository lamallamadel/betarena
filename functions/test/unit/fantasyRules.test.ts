import assert from "node:assert/strict";
import { test } from "node:test";
import { COINS_PER_POINT, SCORING, XP_PER_POINT } from "../../../src/features/fantasy/rules";
import * as clientTransfers from "../../../src/features/fantasy/transfers";
import * as server from "../../src/fantasyScoring";
import { pointsFor, scoreLineup, type PlayerStats, type Position } from "../../src/fantasyScoring";
import { MAX_FREE_TRANSFERS, TRANSFER_COST } from "../../src/fantasyTransfers";

/** La page « Règles du jeu » affiche ces valeurs : chacune doit être celle que le serveur applique. */
const POSITIONS = ["GK", "DEF", "MID", "FWD"] as const;
const DEFENSIVE: Position[] = ["GK", "DEF"];
const none: PlayerStats = { minutes: 0, goals: 0, assists: 0, yellow: 0, red: 0, conceded: 0 };
/** Joueur entré une minute : seul le motif demandé s'ajoute à la présence. */
const detail = (position: Position, values: Partial<PlayerStats>) => pointsFor(position, { ...none, minutes: 1, conceded: 1, ...values });

test("règles affichées : points de présence et seuil du match complet", () => {
    const presence = (minutes: number) => pointsFor("MID", { ...none, minutes }).presence;
    assert.equal(presence(0), undefined);
    assert.equal(presence(1), SCORING.shortPresence);
    assert.equal(presence(SCORING.fullMatchMinutes - 1), SCORING.shortPresence);
    assert.equal(presence(SCORING.fullMatchMinutes), SCORING.fullPresence);
});

test("règles affichées : but selon le poste et passe décisive", () => {
    // La page réunit défenseur et gardien sur une seule ligne
    assert.equal(SCORING.goal.GK, SCORING.goal.DEF);
    for (const position of POSITIONS) {
        assert.equal(detail(position, { goals: 1 }).goals, SCORING.goal[position], position);
        assert.equal(detail(position, { assists: 1 }).assists, SCORING.assist, position);
    }
});

test("règles affichées : aucun but encaissé, pour la défense et le gardien seulement, à partir du match complet", () => {
    for (const position of POSITIONS) {
        const full = detail(position, { minutes: SCORING.fullMatchMinutes, conceded: 0 }).cleanSheet;
        assert.equal(full, DEFENSIVE.includes(position) ? SCORING.cleanSheet : undefined, position);
        assert.equal(detail(position, { minutes: SCORING.fullMatchMinutes - 1, conceded: 0 }).cleanSheet, undefined, position);
    }
});

test("règles affichées : buts encaissés, pour la défense et le gardien seulement", () => {
    for (const position of POSITIONS) {
        const isDefensive = DEFENSIVE.includes(position);
        assert.equal(detail(position, { conceded: SCORING.concededEvery - 1 }).conceded, undefined, position);
        assert.equal(detail(position, { conceded: SCORING.concededEvery }).conceded, isDefensive ? SCORING.concededPenalty : undefined, position);
        assert.equal(detail(position, { conceded: SCORING.concededEvery * 2 }).conceded, isDefensive ? SCORING.concededPenalty * 2 : undefined, position);
    }
});

test("règles affichées : cartons", () => {
    for (const position of POSITIONS) {
        assert.equal(detail(position, { yellow: 1 }).yellow, SCORING.yellow, position);
        assert.equal(detail(position, { red: 1 }).red, SCORING.red, position);
    }
});

test("règles affichées : le capitaine compte double", () => {
    const players = server.starterPositions("4-4-2").map((position, index) => ({ slot: index + 1, player: { id: `p${index}`, name: "", club: "", position } }));
    const stats = new Map(players.map((p) => [p.player.id, { ...none, minutes: 90, conceded: 1 }]));
    const [plain, captained] = [null, "p10"].map((captain) => scoreLineup("4-4-2", captain, players, stats).players.find((p) => p.player.id === "p10")!.points);
    assert.ok(plain > 0);
    assert.equal(captained, plain * SCORING.captainFactor);
});

test("règles affichées : transferts, pièces et XP par point", () => {
    assert.deepEqual([clientTransfers.MAX_FREE_TRANSFERS, clientTransfers.TRANSFER_COST], [MAX_FREE_TRANSFERS, TRANSFER_COST]);
    assert.deepEqual([COINS_PER_POINT, XP_PER_POINT], [server.COINS_PER_POINT, server.XP_PER_POINT]);
});
