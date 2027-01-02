import assert from "node:assert/strict";
import { before, test } from "node:test";
import { at, call, callHttp, coins, newMatch, newPlayer, profile, pub, read, setFlags, Timestamp, until, type Player } from "./harness";

const bet = (player: Player, matchId: string, selection: string, amount = 100, type = "1N2") => call(player, "placeBet", { matchId, type, selection, amount });
const prediction = (player: Player, matchId: string, type = "1N2") => at(`users/${player.uid}/predictions/${matchId}_${type}`);
const settled = (player: Player, matchId: string, type?: string) =>
    until(() => read(prediction(player, matchId, type)), (p) => p?.status !== "PENDING", `pronostic ${matchId}`);

before(() => setFlags(null));

test("pronostic : mise débitée une fois, rendue quand le choix change, vote déplacé", async () => {
    const match = await newMatch("prono");
    const player = await newPlayer();
    assert.equal((await bet(player, "prono", "1")).result?.potentialGain, 200);
    assert.equal(await coins(player.uid), 400);
    await bet(player, "prono", "2", 50);
    assert.equal(await coins(player.uid), 450);
    assert.deepEqual((await read(match))?.votes, { h: 0, a: 1 });
});

test("pronostic : refusé après le coup d'envoi, sans solde ou avec une mise invalide", async () => {
    await newMatch("commence", { kickoff_at: Timestamp.fromMillis(Date.now() - 1000) });
    await newMatch("direct", { status: "LIVE_1ST_HALF" });
    await newMatch("ouvert");
    const player = await newPlayer({ coins: 50 });
    assert.equal((await bet(player, "commence", "1", 10)).error?.status, "FAILED_PRECONDITION", "l'heure suffit, même si le statut est en retard");
    assert.equal((await bet(player, "direct", "1", 10)).error?.status, "FAILED_PRECONDITION");
    assert.equal((await bet(player, "ouvert", "1", 100)).error?.status, "FAILED_PRECONDITION");
    assert.equal((await bet(player, "ouvert", "1", -10)).error?.status, "INVALID_ARGUMENT");
    assert.equal(await coins(player.uid), 50);
});

test("résolution : gagné, perdu et score exact, payés une seule fois", async () => {
    const match = await newMatch("fini");
    const [winner, loser] = [await newPlayer(), await newPlayer()];
    await bet(winner, "fini", "1");
    await bet(winner, "fini", "2-1", 10, "EXACT_SCORE");
    await bet(loser, "fini", "N");
    await match.update({ status: "FINISHED", score: { h: 2, a: 1 } });
    assert.equal((await settled(winner, "fini"))?.status, "WON");
    const exact = await settled(winner, "fini", "EXACT_SCORE");
    assert.equal(exact?.status, "WON");
    assert.equal((await settled(loser, "fini"))?.status, "LOST");

    const balance = 500 - 100 - 10 + 200 + exact?.gain;
    assert.equal(await coins(winner.uid), balance);
    assert.equal(await coins(loser.uid), 400);
    assert.equal((await read(profile(winner.uid)))?.exact_score_count, 1);

    assert.equal((await callHttp("resolveMatch", { matchId: "fini" })).status, 200);
    assert.equal(await coins(winner.uid), balance, "relancer le calcul ne paie pas deux fois");
});

test("match annulé : mise rendue", async () => {
    const match = await newMatch("annule");
    const player = await newPlayer();
    await bet(player, "annule", "1");
    await match.update({ status: "CANCELLED" });
    assert.equal((await settled(player, "annule"))?.status, "VOID");
    assert.equal(await coins(player.uid), 500);
});

// Défaut connu, à corriger au lot 2. `todo` : signalé à chaque passage, sans bloquer.
test("correction d'un score déjà payé : pronostics recalculés", { todo: "lot 2 : le score corrigé ne change ni les pronostics ni les soldes" }, async () => {
    const match = await newMatch("corrige");
    const player = await newPlayer();
    await bet(player, "corrige", "2");
    await match.update({ status: "FINISHED", score: { h: 1, a: 0 } });
    assert.equal((await settled(player, "corrige"))?.status, "LOST");
    await match.update({ score: { h: 0, a: 1 } });
    await new Promise((resolve) => setTimeout(resolve, 2000));
    assert.equal((await read(prediction(player, "corrige")))?.status, "WON");
});

test("ligue : 1 point pour un vainqueur, 3 pour un score exact, rien avant l'arrivée", async () => {
    const [owner, friend] = [await newPlayer(), await newPlayer()];
    const leagueId = (await call(owner, "createLeague", { name: "Les voisins" })).result?.leagueId as string;
    const ref = at(`private_leagues/${leagueId}`);
    const match = await newMatch("ligue", { kickoff_at: Timestamp.fromMillis(Date.now() + 60_000) });
    await bet(owner, "ligue", "1", 10);
    await bet(owner, "ligue", "1-0", 10, "EXACT_SCORE");
    await bet(friend, "ligue", "1", 10);

    assert.equal((await call(friend, "joinLeague", { code: "ZZZZZ9" })).error?.status, "NOT_FOUND");
    assert.equal((await call(friend, "joinLeague", { code: (await read(ref))?.code })).result?.leagueId, leagueId);
    // L'ami arrive après le coup d'envoi : ce match ne lui rapporte rien
    await ref.update({ [`members.${friend.uid}.joinedAt`]: Date.now() + 120_000 });
    await match.update({ status: "FINISHED", score: { h: 1, a: 0 } });
    await Promise.all([settled(owner, "ligue"), settled(owner, "ligue", "EXACT_SCORE"), settled(friend, "ligue")]);

    const members = (await read(ref))?.members;
    assert.equal(members[owner.uid].points, 4);
    assert.equal(members[friend.uid].points, 0);

    await call(owner, "leaveLeague", { leagueId });
    assert.equal((await read(ref))?.ownerId, friend.uid, "la ligue passe au membre restant");
    await call(friend, "leaveLeague", { leagueId });
    assert.equal(await read(ref), undefined, "une ligue vide est supprimée");
    assert.equal((await pub("matches/ligue").get()).exists, true);
});
