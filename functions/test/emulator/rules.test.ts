import assert from "node:assert/strict";
import { before, test } from "node:test";
import { DEFAULT_FLAGS } from "../../src/flagRules";
import { at, canRead, canWrite, inApp, newPlayer, profile, read, setFlags, type Player } from "./harness";

let player: Player;
let other: Player;
let admin: Player;
before(async () => {
    await setFlags(null);
    [player, other, admin] = [await newPlayer(), await newPlayer(), await newPlayer({ isAdmin: true })];
});

test("sans connexion, rien n'est lisible", async () => {
    for (const path of ["public/data/matches/m", "config/feature_flags/environments/prod", `users/${player.uid}/data/profile`]) {
        assert.equal(await canRead(null, inApp(path)), false, path);
    }
    assert.equal(await canRead(null, "leaderboard/a"), false);
});

test("un profil est lisible par son joueur et un admin, modifiable par aucun client", async () => {
    const path = inApp(`users/${player.uid}/data/profile`);
    assert.deepEqual([await canRead(player, path), await canRead(admin, path), await canRead(other, path)], [true, true, false]);
    for (const data of [{ coins: 999999 }, { isAdmin: true }]) {
        assert.equal(await canWrite(player, path, data), false);
        assert.equal(await canWrite(admin, path, data), false);
    }
    assert.equal((await read(profile(player.uid)))?.isAdmin, false);
});

test("pronostics, cartes, équipes et inscriptions : écrits par le serveur seulement", async () => {
    for (const path of ["predictions/m_1N2", "cards/c", "fantasy_teams/season", "lineups/gw_1", "blitz_entries/b"]) {
        assert.equal(await canWrite(player, inApp(`users/${player.uid}/${path}`), { status: "WON" }), false, path);
    }
    assert.equal(await canWrite(player, "leaderboard/me", { totalCoins: 1 }), false);
});

test("matchs, journées et statistiques : écrits par un admin seulement", async () => {
    for (const path of ["matches/regles", "gameweeks/regles", "gameweeks/regles/stats/p1", "blitz_tournaments/regles"]) {
        assert.equal(await canWrite(player, inApp(`public/data/${path}`), { a: 1 }), false, path);
        assert.equal(await canWrite(admin, inApp(`public/data/${path}`), { a: 1 }), true, path);
    }
});

test("une ligue privée n'est lisible que par ses membres, et modifiable par aucun client", async () => {
    await at("private_leagues/regles").set({ name: "L", memberIds: [player.uid], members: {} });
    const path = inApp("private_leagues/regles");
    assert.deepEqual([await canRead(player, path), await canRead(other, path)], [true, false]);
    assert.equal(await canWrite(player, path, { memberIds: [player.uid], points: 99 }), false);
});

test("chat : impossible d'écrire sous le nom d'un autre", async () => {
    const message = async (author: Player) => ({ userId: author.uid, pseudo: (await read(profile(author.uid)))?.pseudo, content: "Salut", timestamp: 1 });
    assert.equal(await canWrite(player, inApp("public/data/messages/a"), await message(player)), true);
    assert.equal(await canWrite(player, inApp("public/data/messages/b"), await message(other)), false);
});

test("interrupteurs : lus par tous, modifiés par un admin", async () => {
    const path = inApp("config/feature_flags/environments/staging");
    const data = { environment: "staging", flags: DEFAULT_FLAGS };
    assert.equal(await canRead(player, path), true);
    assert.equal(await canWrite(player, path, data), false);
    assert.equal(await canWrite(admin, path, data), true);
});

test("historique des interrupteurs : signé par son auteur, jamais modifié", async () => {
    const path = inApp("config/feature_flags/logs/l1");
    assert.equal(await canWrite(admin, path, { changed_by: admin.uid, timestamp: 1 }), false, "ancien format de l'app, refusé");
    assert.equal(await canWrite(admin, path, { adminId: player.uid, timestamp: 1 }), false);
    assert.equal(await canWrite(admin, path, { adminId: admin.uid, timestamp: 1 }), true);
    assert.equal(await canWrite(admin, path, { adminId: admin.uid, timestamp: 2 }), false);
    assert.equal(await canRead(player, path), false);
});
