import assert from "node:assert/strict";
import { test } from "node:test";
import { at, pub, newPlayer, coins, call, read } from "./harness";
import { lockLineups } from "../../src/fantasy";

test("Joker : retrait, gratuité, prix accepté, verrouillage concurrent et solde insuffisant", async () => {
    const player = await newPlayer({ coins: 1500 });
    const root = (path: string) => at(`users/${player.uid}/${path}`);
    const team = root("fantasy_teams/season");
    const config = pub("fantasy/joker");
    const catalogue = pub("fantasy/players");
    const before = await read(catalogue);
    const base = { slot: 1, player: { id: "old", name: "A", position: "GK", club: "A" }, price: 5 };
    try {
        await config.set({ enabled: true });
        await catalogue.set({ players: { old: base.player } });
        for (const [week, price] of [["one", 0], ["two", 1000], ["three", 1000]] as const) {
            const gw = pub("gameweeks/"+week);
            await gw.set({ status: "OPEN", number: 10, deadline_at: Date.now()+60000 });
            await team.set({ is_mock: false, updated_at: 1, formation: "4-4-2", captain_id: "new", budget_left: 0,
                players: [{ ...base, player: { ...base.player, id: "new" } }],
                transfers: { gameweek_id: "previous", base: [base], free: 0 } }, { merge: true });
            const toggle = (active: boolean) => call(player, "setJoker", { week, price, active });
            if (week === "three") {
                assert.ok((await toggle(true)).error);
                await config.update({ price: 500 });
                assert.equal((await call(player,"setJoker",{ week, price: 500, active: true })).error, undefined);
                await root("data/profile").update({coins: 300});
            } else {
                assert.equal((await toggle(true)).error, undefined);
                assert.equal((await toggle(false)).error, undefined);
                assert.equal((await read(team))?.joker, undefined);
                assert.equal((await toggle(true)).error, undefined);
                assert.equal(await coins(player.uid), 1500);
            }
            await gw.update({deadline_at: Date.now()-1});
            assert.ok((await toggle(false)).error);
            await Promise.all([lockLineups(week),lockLineups(week)]);
            const lineup = await read(root("lineups/"+week));
            assert.equal(lineup?.transfer_cost, week === "three" ? 4 : 0);
            assert.equal(lineup?.joker_applied, week !== "three");
            assert.equal(await coins(player.uid), week === "one" ? 1500 : week === "two" ? 500 : 300);
            await gw.delete();
        }
    } finally {
        await team.delete();
        await config.delete();
        if (before) await catalogue.set(before); else await catalogue.delete();
        for (const week of ["one","two","three"]) await pub("gameweeks/"+week).delete();
    }
});
