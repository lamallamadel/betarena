import assert from "node:assert/strict";
import { test } from "node:test";
import * as client from "../../../src/features/fantasy/team";
import {
    BENCH_KEEPER_SLOT, BUDGET, FORMATIONS, MAX_PER_CLUB, pointsFor, scoreLineup, SQUAD, STARTERS, starterPositions, sumPoints,
    type LineupPlayer, type PlayerStats, type Position,
} from "../../src/fantasyScoring";

const stats = (values: Partial<PlayerStats> = {}): PlayerStats => ({ minutes: 90, goals: 0, assists: 0, yellow: 0, red: 0, conceded: 1, ...values });
const total = (position: Position, values: Partial<PlayerStats>) => sumPoints(pointsFor(position, stats(values)));

test("l'app et le serveur ont les mêmes formations, places et limites", () => {
    assert.deepEqual(client.FORMATIONS, FORMATIONS);
    assert.deepEqual(client.SQUAD, SQUAD);
    assert.deepEqual([client.BUDGET, client.MAX_PER_CLUB, client.STARTERS, client.BENCH_KEEPER_SLOT], [BUDGET, MAX_PER_CLUB, STARTERS, BENCH_KEEPER_SLOT]);
});

test("chaque formation aligne 11 joueurs", () => {
    for (const formation of Object.keys(FORMATIONS)) assert.equal(starterPositions(formation).length, STARTERS, formation);
});

test("présence : 1 point avant 60 minutes, 2 à partir de 60", () => {
    assert.deepEqual([0, 1, 59, 60, 90].map((minutes) => total("FWD", { minutes })), [0, 1, 1, 2, 2]);
});

test("un but vaut 4 points pour un attaquant, 5 pour un milieu, 6 pour un défenseur ou un gardien", () => {
    assert.deepEqual((["FWD", "MID", "DEF", "GK"] as const).map((p) => pointsFor(p, stats({ goals: 1 })).goals), [4, 5, 6, 6]);
});

test("but inscrit : défense et gardien seulement, à partir de 60 minutes", () => {
    assert.deepEqual((["GK", "DEF", "MID", "FWD"] as const).map((p) => pointsFor(p, stats({ conceded: 0 })).cleanSheet), [4, 4, undefined, undefined]);
    assert.equal(pointsFor("DEF", stats({ conceded: 0, minutes: 59 })).cleanSheet, undefined);
});

test("buts encaissés, passes et cartons", () => {
    assert.deepEqual([1, 2, 3, 4].map((conceded) => pointsFor("GK", stats({ conceded })).conceded), [undefined, -1, -1, -2]);
    assert.equal(total("MID", { assists: 2, yellow: 1, red: 1 }), 2 + 6 - 1 - 3);
});

const squad = (): LineupPlayer[] => [
    ...starterPositions("4-4-2").map((position, i) => ({ slot: i + 1, position })),
    { slot: 12, position: "GK" as const }, { slot: 13, position: "DEF" as const }, { slot: 14, position: "MID" as const }, { slot: 15, position: "FWD" as const },
].map(({ slot, position }) => ({ slot, player: { id: `j${slot}`, name: `Joueur ${slot}`, club: "Club", position } }));
const played = (except: number[] = []) => new Map(squad().filter((p) => !except.includes(p.slot)).map((p) => [p.player.id, stats()]));
const stateOf = (result: ReturnType<typeof scoreLineup>, slot: number) => result.players.find((p) => p.slot === slot)!;

test("le capitaine compte double, le banc ne compte pas", () => {
    const result = scoreLineup("4-4-2", "j10", squad(), played());
    assert.equal(result.total, 11 * 2 + 2);
    assert.equal(stateOf(result, 10).points, 4);
    assert.equal(stateOf(result, 15).state, "unused");
});

test("un titulaire absent est remplacé par un joueur du même poste", () => {
    const result = scoreLineup("4-4-2", "j10", squad(), played([2]));
    assert.equal(stateOf(result, 2).state, "out");
    assert.deepEqual([stateOf(result, 13).state, stateOf(result, 13).entered_slot], ["in", 2]);
    assert.equal(stateOf(result, 14).state, "unused");
    assert.equal(result.total, 24);
});

test("le capitaine absent n'est pas doublé, même si son remplaçant entre", () => {
    assert.equal(scoreLineup("4-4-2", "j10", squad(), played([10])).total, 22);
});
