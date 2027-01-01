import assert from "node:assert/strict";
import { before, test } from "node:test";
import { at, call, callHttp, coins, newMatch, newPlayer, profile, pub, read, setFlags, Timestamp, until, type Player } from "./harness";

const bet = (player: Player, matchId: string, selection: string, type = "1N2") => call(player, "placeBet", { matchId, type, selection });
const prediction = (player: Player, matchId: string, type = "1N2") => at(`users/${player.uid}/predictions/${matchId}_${type}`);
const settled = (player: Player, matchId: string, type?: string) =>
    until(() => read(prediction(player, matchId, type)), (p) => p?.status !== "PENDING", `pronostic ${matchId}`);

before(() => setFlags(null));

/** Pronostic d'avant la gratuité : 100 pièces déjà débitées. */
const oldStake = (player: Player, matchId: string, selection: string) => prediction(player, matchId).set({
    userId: player.uid, matchId, type: "1N2", selection, amount: 100, odd: 4, potentialGain: 400, status: "PENDING", timestamp: 1, source: "server",
});

test("pronostic : gratuit, même sans pièces ; l'ancien paramètre de mise est ignoré ; vote déplacé", async () => {
    const match = await newMatch("prono");
    const player = await newPlayer({ coins: 0 });
    assert.equal((await bet(player, "prono", "1")).result?.potentialGain, 50);
    assert.equal((await call(player, "placeBet", { matchId: "prono", type: "1N2", selection: "2", amount: 500 })).error, undefined);
    assert.equal(await coins(player.uid), 0);
    assert.equal((await read(prediction(player, "prono")))?.amount, 0);
    assert.deepEqual((await read(match))?.votes, { h: 0, a: 1 });
});

test("pronostic : refusé après le coup d'envoi ou avec un type inconnu", async () => {
    await newMatch("commence", { kickoff_at: Timestamp.fromMillis(Date.now() - 1000) });
    await newMatch("direct", { status: "LIVE_1ST_HALF" });
    await newMatch("ouvert");
    const player = await newPlayer();
    assert.equal((await bet(player, "commence", "1")).error?.status, "FAILED_PRECONDITION", "l'heure suffit, même si le statut est en retard");
    assert.equal((await bet(player, "direct", "1")).error?.status, "FAILED_PRECONDITION");
    assert.equal((await bet(player, "ouvert", "1", "toString")).error?.status, "INVALID_ARGUMENT");
});

test("résolution : récompense fixe payée une seule fois, aucune perte", async () => {
    const match = await newMatch("fini");
    const [winner, loser] = [await newPlayer(), await newPlayer()];
    await bet(winner, "fini", "1");
    await bet(winner, "fini", "2-1", "EXACT_SCORE");
    await bet(loser, "fini", "N");
    await match.update({ status: "FINISHED", score: { h: 2, a: 1 } });
    assert.equal((await settled(winner, "fini"))?.gain, 50);
    assert.equal((await settled(winner, "fini", "EXACT_SCORE"))?.gain, 200);
    assert.equal((await settled(loser, "fini"))?.status, "LOST");
    assert.equal(await coins(winner.uid), 750);
    assert.equal(await coins(loser.uid), 500);
    assert.equal((await read(profile(winner.uid)))?.exact_score_count, 1);

    assert.equal((await callHttp("resolveMatch", { matchId: "fini" })).status, 200);
    assert.equal(await coins(winner.uid), 750, "relancer le calcul ne paie pas deux fois");
});

test("anciennes mises : rendues si le pronostic est juste, raté, changé ou annulé ; jamais multipliées", async () => {
    const [match, cancelled] = [await newMatch("ancien"), await newMatch("ancien-annule"), await newMatch("ancien-change")];
    const [winner, loser, changed, voided] = await Promise.all([1, 2, 3, 4].map(() => newPlayer({ coins: 400 })));
    await Promise.all([oldStake(winner, "ancien", "1"), oldStake(loser, "ancien", "2"), oldStake(changed, "ancien-change", "1"), oldStake(voided, "ancien-annule", "1")]);

    await bet(changed, "ancien-change", "2");
    assert.equal(await coins(changed.uid), 500);
    await bet(changed, "ancien-change", "N");
    assert.equal(await coins(changed.uid), 500, "rendue une seule fois");

    await match.update({ status: "FINISHED", score: { h: 1, a: 0 } });
    await cancelled.update({ status: "CANCELLED" });
    assert.equal((await settled(winner, "ancien"))?.refund, 100);
    await Promise.all([settled(loser, "ancien"), settled(voided, "ancien-annule")]);
    assert.equal(await coins(winner.uid), 550);
    assert.equal(await coins(loser.uid), 500);
    assert.equal(await coins(voided.uid), 500);
});

test("match annulé : pronostic annulé, solde inchangé", async () => {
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
    await bet(owner, "ligue", "1");
    await bet(owner, "ligue", "1-0", "EXACT_SCORE");
    await bet(friend, "ligue", "1");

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
