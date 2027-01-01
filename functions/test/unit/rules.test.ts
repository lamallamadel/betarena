import assert from "node:assert/strict";
import { test } from "node:test";
import { seasonOf as clientSeasonOf } from "../../../src/features/fantasy/ranking";
import * as clientTransfers from "../../../src/features/fantasy/transfers";
import { levelProgress } from "../../../src/utils/levels";
import { seasonOf, withGameweek } from "../../src/fantasyRanking";
import { countTransfers, MAX_FREE_TRANSFERS, TRANSFER_COST } from "../../src/fantasyTransfers";
import { levelFor } from "../../src/levels";
import { drawPack } from "../../src/packDraw";
import { FREE_POLL_MINUTES, planLiveSync, remainingLiveMinutes, SAFETY_CALLS, utcDay } from "../../src/syncPlan";

test("niveaux : 100 XP pour le niveau 2, puis 282 de plus pour le 3", () => {
    assert.deepEqual([undefined, 0, 99, 100, 381, 382].map(levelFor), [1, 1, 1, 2, 2, 3]);
});

test("l'app et le serveur calculent le même niveau", () => {
    for (let xp = 0; xp <= 20000; xp += 37) assert.equal(levelProgress(xp).level, levelFor(xp), `${xp} XP`);
});

const pool = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, position: i < 2 ? "GK" : "FWD", retired: i === 11 }));

test("pack : jamais deux fois le même joueur, ni un joueur retiré", () => {
    for (let i = 0; i < 200; i++) {
        const ids = drawPack([{ scarcity: "COMMON", count: 11 }], pool).map((c) => c.player.id);
        assert.equal(new Set(ids).size, 11);
        assert.ok(!ids.includes("p11"));
    }
});

test("pack : le poste garanti est servi, même avec un tirage défavorable", () => {
    const cards = drawPack([{ scarcity: "COMMON", count: 9 }, { scarcity: "RARE", count: 2, position: "GK" }], pool, () => 0);
    assert.deepEqual(cards.filter((c) => c.scarcity === "RARE").map((c) => c.player.position), ["GK", "GK"]);
    assert.equal(cards.length, 11);
});

test("pack : refusé s'il manque des joueurs", () => {
    assert.throws(() => drawPack([{ scarcity: "RARE", count: 3, position: "GK" }], pool), { code: "failed-precondition" });
});

const MINUTE = 60_000;
const noon = Date.parse("2026-10-10T12:00:00Z");

test("minutes de jeu restantes : matchs simultanés comptés une fois, coupées à minuit UTC", () => {
    assert.equal(remainingLiveMinutes([], noon), 0);
    assert.equal(remainingLiveMinutes([noon, noon], noon), 125);
    assert.equal(remainingLiveMinutes([noon, noon + 60 * MINUTE], noon), 185);
    assert.equal(remainingLiveMinutes([noon - 100 * MINUTE], noon), 25);
    assert.equal(remainingLiveMinutes([Date.parse("2026-10-10T23:00:00Z")], noon), 60);
});

test("relevés, offre gratuite : toutes les 5 minutes si le quota suffit, plus espacés sinon, arrêtés sans quota", () => {
    const plan = (callsLeft: number) => planLiveSync({ now: noon, callsLeft, kickoffs: [noon], liveCount: 1, isPaid: false });
    assert.deepEqual(plan(100), { intervalMinutes: FREE_POLL_MINUTES, withLiveDetails: true });
    assert.deepEqual(plan(SAFETY_CALLS + 1 + 10), { intervalMinutes: 13, withLiveDetails: false });
    assert.equal(plan(SAFETY_CALLS + 1), null);
});

test("relevés, offre payante : chaque minute, même un jour chargé, et plus espacés si le plafond est bas", () => {
    const plan = (callsLeft: number, liveCount = 1) => planLiveSync({ now: noon, callsLeft, kickoffs: Array<number>(liveCount).fill(noon), liveCount, isPaid: true });
    assert.deepEqual(plan(7500), { intervalMinutes: 1, withLiveDetails: true });
    assert.equal(plan(7500, 45)?.intervalMinutes, 1);
    assert.equal(plan(SAFETY_CALLS + 1 + 50)?.intervalMinutes, 3);
    assert.equal(plan(SAFETY_CALLS), null);
});

test("le jour d'appels API suit l'heure UTC", () => {
    assert.equal(utcDay(Date.parse("2026-10-11T00:30:00+01:00")), "2026-10-10");
});

test("transferts : gratuits dans la limite, puis 4 points ; un joueur parti ne compte pas", () => {
    assert.deepEqual([MAX_FREE_TRANSFERS, TRANSFER_COST], [clientTransfers.MAX_FREE_TRANSFERS, clientTransfers.TRANSFER_COST]);
    const stay = () => false;
    assert.deepEqual(countTransfers(["a", "b", "c"], ["a", "b", "c"], 1, stay), { made: 0, cost: 0, left: 1 });
    assert.deepEqual(countTransfers(["a", "b", "c"], ["a", "x", "y"], 1, stay), { made: 2, cost: 4, left: 0 });
    assert.deepEqual(countTransfers(["a", "b", "c"], ["a", "x", "y"], 1, (id) => id === "b"), { made: 2, cost: 0, left: 0 });
});

test("la saison va de juillet à juin, comme dans l'app", () => {
    const at = (date: string) => ({ deadline_at: Date.parse(date) });
    for (const [date, season] of [["2026-06-30T23:00:00Z", "2025"], ["2026-07-01T00:00:00Z", "2026"], ["2027-01-01T00:00:00Z", "2026"]]) {
        assert.equal(seasonOf(at(date)), season);
        assert.equal(clientSeasonOf(at(date) as Parameters<typeof clientSeasonOf>[0]), season);
    }
    assert.equal(seasonOf({ ...at("2026-07-01"), is_mock: true }), "mock");
});

test("classement : recalculer une journée remplace ses points au lieu de les ajouter", () => {
    const identity = { season: "2026", userId: "a", pseudo: "A", avatar: null };
    const first = withGameweek(undefined, identity, "gw_1", { number: 1, points: 40, locked_at: 1 });
    const second = withGameweek(first, identity, "gw_2", { number: 2, points: 30, locked_at: 2 });
    assert.equal(second.points, 70);
    assert.equal(withGameweek(second, identity, "gw_1", { number: 1, points: 50, locked_at: 1 }).points, 80);
});
