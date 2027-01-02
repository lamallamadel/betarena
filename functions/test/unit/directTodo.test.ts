import assert from "node:assert/strict";
import { test } from "node:test";
import { todoItems, type TodoInput } from "../../../src/next/direct/todo";

/** « À faire aujourd'hui », sur l'écran Direct de la nouvelle interface. */
const HOUR = 3_600_000;
const NOW = 1_000 * HOUR;
const base: TodoInput = { now: NOW, lastBonusAt: 0, bonusCooldownMs: 24 * HOUR, hasTeam: false, hasBlitzEntry: false };
const gameweek = { number: 15, deadline_at: NOW + 5 * HOUR };
const blitz = { id: "t1", name: "Blitz du soir", start_time: NOW + 2 * HOUR, entry_fee: 100 };

test("à faire : sans journée ni Blitz ouverts, seul le bonus du jour est proposé", () => {
    assert.deepEqual(todoItems(base), [{ id: "bonus", done: false, waitMs: 0 }]);
});

test("à faire : le bonus pris est coché jusqu'à la fin du délai", () => {
    assert.deepEqual(todoItems({ ...base, lastBonusAt: NOW - 4 * HOUR }), [{ id: "bonus", done: true, waitMs: 20 * HOUR }]);
    assert.deepEqual(todoItems({ ...base, lastBonusAt: NOW - 24 * HOUR }), [{ id: "bonus", done: false, waitMs: 0 }]);
});

test("à faire : l'équipe est à valider tant qu'aucune n'est enregistrée, puis cochée", () => {
    const [, todo] = todoItems({ ...base, gameweek });
    assert.deepEqual(todo, { id: "team", done: false, number: 15, leftMs: 5 * HOUR });
    assert.equal(todoItems({ ...base, gameweek, hasTeam: true })[1].done, true);
});

test("à faire : une journée dont l'heure limite est passée n'est plus proposée", () => {
    assert.equal(todoItems({ ...base, gameweek: { number: 15, deadline_at: NOW } }).length, 1);
});

test("à faire : le Blitz ouvert est proposé avec son inscription, puis coché", () => {
    const items = todoItems({ ...base, gameweek, blitz });
    assert.deepEqual(items.map(({ id }) => id), ["bonus", "team", "blitz"]);
    assert.deepEqual(items[2], { id: "blitz", done: false, tournamentId: "t1", name: "Blitz du soir", fee: 100, leftMs: 2 * HOUR });
    assert.equal(todoItems({ ...base, blitz, hasBlitzEntry: true })[1].done, true);
    assert.equal(todoItems({ ...base, blitz: { ...blitz, start_time: NOW - 1 } }).length, 1);
});
