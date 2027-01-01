import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { runLiveSync } from "../../src/matchSync";
import { utcDay } from "../../src/syncPlan";
import { at, db, newPlayer, call, coins, pub, read, setFlags, Timestamp, until } from "./harness";

/** Fausse API-Football : les vraies fonctions de synchro, sans réseau ni quota. */
const MINUTE = 60_000;
const realFetch = globalThis.fetch;
let calls: string[] = [];
let isDown = false;
let fixtures = new Map<number, object>();

const fixture = (id: number, short: string, home: number, away: number, events: object[] = []) => ({
    fixture: { id, referee: null, date: new Date(start).toISOString(), timestamp: Math.floor(start / 1000), status: { long: "", short, elapsed: 30 } },
    league: { id: 200, name: "Botola Pro", country: "Morocco", logo: "", round: "Regular Season - 1" },
    teams: { home: { id: 1, name: "Raja", logo: "", winner: null }, away: { id: 2, name: "Wydad", logo: "", winner: null } },
    goals: { home, away },
    score: { halftime: { home: null, away: null }, fulltime: { home: null, away: null }, extratime: { home: null, away: null }, penalty: { home: null, away: null } },
    events, lineups: [],
});
const goal = { time: { elapsed: 29, extra: null }, team: { id: 1, name: "Raja", logo: "" }, player: { id: 9, name: "Rahimi" }, assist: { id: null, name: null }, type: "Goal", detail: "Normal Goal", comments: null };

// Midi du jour même : les minutes ajoutées par les tests ne franchissent jamais minuit
const start = Date.parse(`${utcDay(Date.now())}T12:00:00Z`);
const quota = (limit: number, day = start) => at(`admin/api_monitoring/daily_stats/${utcDay(day)}`).set({ last_limit: limit, last_remaining: limit, total_calls: 0 });
const addMatch = (id: number, kickoff = start - 30 * MINUTE) => pub(`matches/api_${id}`).set({
    id: `api_${id}`, api_id: id, league_id: 200, home: "Raja", away: "Wydad", status: "SCHEDULED", score: { h: 0, a: 0 }, kickoff_at: Timestamp.fromMillis(kickoff),
});
const events = async (id: number) => (await db.collection("artifacts/botola-v1/public/data/match_events").where("match_id", "==", `api_${id}`).get()).docs.map((d) => d.data());

before(async () => {
    process.env.SPORTS_API_KEY = "test";
    await setFlags(null);
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
        const url = String(input);
        if (!url.startsWith("https://v3.football.api-sports.io")) return realFetch(input, init);
        calls.push(url.split(".io")[1]);
        if (isDown) return new Response("down", { status: 500 });
        const ids = new URL(url).searchParams.get("ids") ?? new URL(url).searchParams.get("id");
        const found = ids ? ids.split("-").flatMap((id) => fixtures.get(Number(id)) ?? []) : [...fixtures.values()];
        const limit = (await read(at(`admin/api_monitoring/daily_stats/${utcDay(start)}`)))?.last_limit ?? 7500;
        return new Response(JSON.stringify({ errors: [], results: found.length, response: found }), { headers: { "x-ratelimit-requests-limit": String(limit), "x-ratelimit-requests-remaining": String(limit) } });
    }) as typeof fetch;
});
after(() => { globalThis.fetch = realFetch; });

beforeEach(async () => {
    calls = [];
    isDown = false;
    fixtures = new Map();
    const old = await db.collection("artifacts/botola-v1/public/data/matches").get();
    await Promise.all(old.docs.map((d) => d.ref.delete()));
    await at("admin/match_sync").delete();
    await at(`admin/api_monitoring/daily_stats/${utcDay(start - 24 * 60 * MINUTE)}`).delete();
    await quota(7500);
});

test("offre payante : score et buteur relevés chaque minute, en un seul appel pour tous les matchs", async () => {
    await Promise.all([addMatch(1), addMatch(2)]);
    fixtures.set(1, fixture(1, "1H", 0, 0)).set(2, fixture(2, "1H", 0, 0));
    assert.equal(await runLiveSync(start), "synced");
    assert.match(calls.join(), /^\/fixtures\?ids=(1-2|2-1)$/);

    assert.equal(await runLiveSync(start + 20_000), "waiting", "deux passages rapprochés ne comptent qu'une fois");
    fixtures.set(1, fixture(1, "1H", 1, 0, [goal]));
    assert.equal(await runLiveSync(start + MINUTE), "synced");
    assert.equal(calls.length, 2);
    assert.deepEqual((await read(pub("matches/api_1")))?.score, { h: 1, a: 0 });
    assert.deepEqual((await events(1)).map((e) => [e.type, e.player_main, e.team]), [["GOAL", "Rahimi", "home"]]);
});

test("but annulé par le fournisseur : retiré de la fiche", async () => {
    await addMatch(3);
    fixtures.set(3, fixture(3, "1H", 1, 0, [goal]));
    await runLiveSync(start);
    fixtures.set(3, fixture(3, "1H", 0, 0));
    await runLiveSync(start + MINUTE);
    assert.deepEqual(await events(3), []);
    assert.deepEqual((await read(pub("matches/api_3")))?.score, { h: 0, a: 0 });
});

test("fin de match : pronostic payé, un dernier relevé du détail, puis plus d'appel", async () => {
    await addMatch(4, Date.now() + 60 * MINUTE);
    const player = await newPlayer();
    assert.equal((await call(player, "placeBet", { matchId: "api_4", type: "1N2", selection: "1", amount: 100 })).error, undefined);
    await pub("matches/api_4").update({ kickoff_at: Timestamp.fromMillis(start - 110 * MINUTE) });
    fixtures.set(4, fixture(4, "FT", 1, 0, [goal]));
    await runLiveSync(start);
    await until(() => coins(player.uid), (value) => value > 400, "pronostic payé");
    await runLiveSync(start + MINUTE);
    assert.equal((await read(pub("matches/api_4")))?.details_synced, true);
    assert.equal(calls.length, 2);
    assert.equal(await runLiveSync(start + 2 * MINUTE), "idle");
    assert.equal(calls.length, 2);
});

test("panne de l'API : on redemande à la minute suivante, sans user les essais", async () => {
    await addMatch(5);
    await pub("matches/api_5").update({ status: "FINISHED" });
    fixtures.set(5, fixture(5, "FT", 2, 0));
    isDown = true;
    for (let i = 0; i < 4; i++) await assert.rejects(runLiveSync(start + i * MINUTE), /API Error 500/);
    isDown = false;
    assert.equal(await runLiveSync(start + 4 * MINUTE), "synced");
    assert.equal((await read(pub("matches/api_5")))?.details_synced, true);
});

test("score corrigé par un admin : jamais écrasé", async () => {
    await Promise.all([addMatch(6), addMatch(7)]);
    await pub("matches/api_6").update({ isLocked: true, score: { h: 9, a: 9 } });
    fixtures.set(6, fixture(6, "1H", 1, 0, [goal])).set(7, fixture(7, "1H", 1, 0));
    await runLiveSync(start);
    assert.deepEqual(calls, ["/fixtures?id=7"]);
    assert.deepEqual((await read(pub("matches/api_6")))?.score, { h: 9, a: 9 });
});

test("sans match en cours : aucun appel, réveil au coup d'envoi", async () => {
    await addMatch(8, start + 2 * MINUTE);
    assert.equal(await runLiveSync(start), "idle");
    assert.equal(await runLiveSync(start + MINUTE), "waiting");
    fixtures.set(8, fixture(8, "1H", 0, 0));
    assert.equal(await runLiveSync(start + 2 * MINUTE), "synced");
    assert.equal(calls.length, 1);
});

test("juste après minuit, l'offre connue la veille est gardée", async () => {
    await at(`admin/api_monitoring/daily_stats/${utcDay(start)}`).delete();
    await quota(7500, start - 24 * 60 * MINUTE);
    await addMatch(9);
    fixtures.set(9, fixture(9, "2H", 0, 0));
    await runLiveSync(start);
    assert.deepEqual(calls, ["/fixtures?id=9"]);
    assert.equal((await read(at("admin/match_sync")))?.interval_minutes, 1);
});

test("offre gratuite : relevé par jour, toutes les 5 minutes au mieux, sans `ids`", async () => {
    await quota(100);
    await Promise.all([addMatch(10)]);
    fixtures.set(10, fixture(10, "SUSP", 1, 0));
    await runLiveSync(start);
    assert.deepEqual(calls, [`/fixtures?date=${utcDay(start - 30 * MINUTE)}`]);
    assert.ok((await read(at("admin/match_sync")))?.interval_minutes >= 5);
    assert.equal(await runLiveSync(start + MINUTE), "waiting");
});
