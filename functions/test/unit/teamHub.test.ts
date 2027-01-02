import assert from "node:assert/strict";
import { test } from "node:test";
import { lastCounted, pickBlitz, playersIn, shortList, type HubEntry, type HubTournament } from "../../../src/next/team/hub";

/** « Mon équipe » de la nouvelle interface : ce que l'écran choisit d'afficher. */
const HOUR = 3_600_000;
const NOW = 1_000 * HOUR;
const tournament = (id: string, hours: number, status: HubTournament["status"] = "OPEN"): HubTournament =>
    ({ id, name: id, start_time: NOW + hours * HOUR, entry_fee: 100, prize_pool: 0, status });
const entry = (id: string, picked = 0): HubEntry => ({ tournament_id: id, selected_lineup: Array(picked).fill({}) });

test("Blitz : le prochain tournoi à commencer est proposé à l'inscription", () => {
    const pick = pickBlitz([tournament("demain", 24), tournament("ce-soir", 2)], [], NOW);
    assert.deepEqual(pick && [pick.tournament.id, pick.step], ["ce-soir", "join"]);
});

test("Blitz : inscrit sans équipe, puis équipe enregistrée", () => {
    const list = [tournament("ce-soir", 2)];
    assert.equal(pickBlitz(list, [entry("ce-soir")], NOW)?.step, "compose");
    assert.equal(pickBlitz(list, [entry("ce-soir", 5)], NOW)?.step, "ready");
});

test("Blitz : un tournoi commencé n'est montré que si le joueur y est inscrit", () => {
    // L'heure est passée mais le serveur n'a pas encore changé le statut
    const started = [tournament("commence", -1), tournament("en-cours", -3, "LIVE")];
    assert.equal(pickBlitz(started, [], NOW), null);
    const pick = pickBlitz(started, [entry("en-cours", 5)], NOW);
    assert.deepEqual(pick && [pick.tournament.id, pick.step], ["en-cours", "live"]);
});

test("Blitz : un tournoi terminé n'est jamais montré, même avec une inscription", () => {
    assert.equal(pickBlitz([tournament("fini", -30, "COMPLETED")], [entry("fini", 5)], NOW), null);
});

test("points : seule une journée terminée est affichée, la plus récente", () => {
    const lineups = [
        { gameweek_number: 15, status: "LOCKED" as const },
        { gameweek_number: 13, status: "FINISHED" as const, score_total: 31 },
        { gameweek_number: 14, status: "FINISHED" as const, score_total: 47, coins_won: 470 },
    ];
    assert.deepEqual(lastCounted(lineups), { gameweek_number: 14, status: "FINISHED", score_total: 47, coins_won: 470 });
});

test("points : une journée en cours n'a pas de points à montrer", () => {
    assert.equal(lastCounted([{ gameweek_number: 15, status: "LOCKED" }]), undefined);
    assert.equal(lastCounted([]), undefined);
});

test("matchs : les joueurs des deux clubs sont cités, les autres non", () => {
    const players = [{ name: "Benali", club: "Raja CA" }, { name: "Zrida", club: "AS FAR" }, { name: "Ouazzani", club: "Wydad AC" }];
    assert.deepEqual(playersIn({ home: "Raja CA", away: "Wydad AC" }, players), ["Benali", "Ouazzani"]);
});

test("matchs : au-delà de trois noms, le reste est compté", () => {
    assert.deepEqual(shortList(["a", "b"]), { names: ["a", "b"], others: 0 });
    assert.deepEqual(shortList(["a", "b", "c", "d", "e"]), { names: ["a", "b", "c"], others: 2 });
});
