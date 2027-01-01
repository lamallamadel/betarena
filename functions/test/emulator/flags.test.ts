import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { DEFAULT_FLAGS, type FeatureFlagsConfig } from "../../src/flagRules";
import { at, call, callHttp, coins, newMatch, newPlayer, pub, read, setFlags, until } from "./harness";

const closing = (...modules: (keyof FeatureFlagsConfig["experimental_features"])[]) => setFlags({
    ...DEFAULT_FLAGS, experimental_features: { ...DEFAULT_FLAGS.experimental_features, ...Object.fromEntries(modules.map((m) => [m, false])) },
});
/** Tournoi d'avant la gratuité : il annonce encore une inscription à 100 pièces. */
const newTournament = (id: string) => pub(`blitz_tournaments/${id}`).set({
    name: id, status: "OPEN", start_time: Date.now() + 3_600_000, entry_fee: 100, rake_percent: 10, prize_pool: 90, participant_count: 0,
});

beforeEach(() => setFlags(null));
after(() => setFlags(null));

test("Blitz coupé : inscription et équipe refusées, rien n'est débité ; rouvert, tout remarche", async () => {
    await newTournament("coupe");
    const player = await newPlayer();
    await closing("blitz_mode");
    for (const [name, data] of [["joinBlitz", { tournamentId: "coupe" }], ["submitBlitzLineup", { tournamentId: "coupe", playerIds: [] }]] as const) {
        const { error } = await call(player, name, data);
        assert.equal(error?.status, "UNAVAILABLE");
        assert.deepEqual(error?.details, { reason: "module_closed", module: "blitz_mode" });
    }
    assert.equal(await coins(player.uid), 500);
    await setFlags(DEFAULT_FLAGS);
    assert.deepEqual((await call(player, "joinBlitz", { tournamentId: "coupe" })).result, { ok: true });
    assert.equal(await coins(player.uid), 500, "inscription gratuite");
});

test("un tournoi commencé est payé même si Blitz est en pause", async () => {
    await newTournament("paye");
    const player = await newPlayer();
    await call(player, "joinBlitz", { tournamentId: "paye" });
    const entry = at(`users/${player.uid}/blitz_entries/paye`);
    const pool = (await read(entry))?.draft_pool as { player_reference_id: string; player: { position: string } }[];
    const pick = (position: string, count: number) => pool.filter((c) => c.player.position === position).slice(0, count).map((c) => c.player_reference_id);
    const playerIds = [...pick("GK", 1), ...pick("DEF", 1), ...pick("MID", 2), ...pick("FWD", 1)];
    assert.deepEqual((await call(player, "submitBlitzLineup", { tournamentId: "paye", playerIds })).result, { ok: true });
    await pub(`blitz_tournaments/paye/stats/${playerIds[0]}`).set({ minutes: 90, goals: 0, assists: 0, yellow: 0, red: 0, conceded: 0 });
    await closing("blitz_mode");
    // Inscrit payant d'avant, sans équipe : son inscription lui est rendue
    const old = await newPlayer({ coins: 400 });
    await at(`users/${old.uid}/blitz_entries/paye`).set({ tournament_id: "paye", user_id: old.uid, selected_lineup: [] });
    await pub("blitz_tournaments/paye").update({ status: "COMPLETED" });
    const result = await until(() => read(entry), (e) => e?.settled === true, "Blitz payé");
    assert.equal(result?.total_score, 6);
    assert.equal(result?.win_amount, 500, "récompense fixe, quelle que soit la cagnotte");
    assert.equal(await coins(player.uid), 1000);
    assert.equal(await until(() => coins(old.uid), (value) => value !== 400, "inscription rendue"), 500);
});

test("les anciens réglages « false » ne ferment pas Blitz", async () => {
    await newTournament("ancien");
    const player = await newPlayer();
    await setFlags({ ...DEFAULT_FLAGS, version: 1, experimental_features: { ...DEFAULT_FLAGS.experimental_features, blitz_mode: false } });
    assert.deepEqual((await call(player, "joinBlitz", { tournamentId: "ancien" })).result, { ok: true });
});

test("marché en pause : achats et ventes refusés, mais un joueur récupère sa carte", async () => {
    const player = await newPlayer();
    const card = at(`users/${player.uid}/cards/c1`);
    await card.set({ player_reference_id: "x", player: { id: "x", name: "Carte", club: "Z", position: "MID" }, owner_id: player.uid, scarcity: "COMMON", is_locked: false });
    const listed = await call(player, "listCard", { cardId: "c1", price: 100 });
    assert.equal(listed.error, undefined);
    const listing = (await at("public/data").collection("market_listings").where("seller_id", "==", player.uid).get()).docs[0];
    await closing("marketplace");
    for (const [name, data] of [["buyPack", { packId: "p" }], ["buyMarketListing", { listingId: listing.id }], ["listCard", { cardId: "c1", price: 1 }]] as const) {
        assert.equal((await call(player, name, data)).error?.details?.module, "marketplace", name);
    }
    assert.equal((await call(player, "cancelListing", { listingId: listing.id })).error, undefined);
    assert.equal((await read(card))?.is_locked, false);
});

test("Fantazia et partage en pause : refusés avec leur module", async () => {
    const player = await newPlayer();
    await closing("ultimate_fantazia", "social_stories");
    assert.equal((await call(player, "saveFantasyTeam")).error?.details?.module, "ultimate_fantazia");
    assert.equal((await call(player, "rewardShare")).error?.details?.module, "social_stories");
    assert.equal(await coins(player.uid), 500);
});

test("maintenance : actions refusées, sauf aux joueurs autorisés", async () => {
    await newMatch("maintenance");
    const [player, allowed] = [await newPlayer(), await newPlayer()];
    await setFlags({ ...DEFAULT_FLAGS, maintenance: { enabled: true, message: "", allowed_users: [allowed.uid] } });
    const data = { matchId: "maintenance", type: "1N2", selection: "1", amount: 10 };
    for (const [name, body] of [["placeBet", data], ["claimDailyBonus", {}], ["buyShopItem", { itemId: 1 }], ["createLeague", { name: "Ligue" }], ["cancelListing", { listingId: "x" }]] as const) {
        assert.equal((await call(player, name, body)).error?.details?.reason, "maintenance", name);
    }
    assert.equal((await call(allowed, "placeBet", data)).error, undefined);
});

test("appels API coupés : synchro refusée à l'admin avec la raison, aucun appel compté", async () => {
    const admin = await newPlayer({ isAdmin: true });
    await setFlags({ ...DEFAULT_FLAGS, api_settings: { ...DEFAULT_FLAGS.api_settings, enable_api_calls: false } });
    for (const name of ["syncFixtures", "syncAllLive", "syncStandings"]) {
        const { error } = await call(admin, name);
        assert.equal(error?.status, "FAILED_PRECONDITION", name);
        assert.match(error?.message ?? "", /interrupteurs/);
    }
    assert.equal(await read(at(`admin/api_monitoring/daily_stats/${new Date().toISOString().slice(0, 10)}`)), undefined);
});

test("initialisation : crée les réglages absents avec les modules ouverts, sans toucher aux autres", async () => {
    await closing("blitz_mode");
    await callHttp("initializeFeatureFlags", {});
    assert.equal((await read(at("config/feature_flags/environments/dev")))?.flags.experimental_features.blitz_mode, false);
    assert.equal((await read(at("config/feature_flags/environments/prod")))?.flags.experimental_features.blitz_mode, true);
});
