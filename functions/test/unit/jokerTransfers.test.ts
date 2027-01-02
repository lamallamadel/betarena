import assert from "node:assert/strict";
import { test } from "node:test";
import { currentTransfers } from "../../../src/features/fantasy/transfers";
import type { FantasyTeam, Gameweek } from "../../../src/features/fantasy/types";

const players = (...ids: string[]) => ids.map((id) => ({ player: { id } })) as unknown as FantasyTeam["players"];
const live = { id: "gw_5", number: 5, status: "OPEN", deadline_at: 1000 } as Gameweek;
const freeAfter = (joker?: FantasyTeam["joker"]) => currentTransfers({
    updated_at: 1, players: players("x", "y", "z"), joker,
    transfers: { gameweek_id: "gw_4", free: 1, base: players("a", "b", "c") },
} as unknown as FantasyTeam, live, undefined, () => false)?.free;

test("Avant le passage du serveur, le Joker de la journée en cours laisse la réserve intacte", () => {
    assert.equal(freeAfter(), 1);
    assert.equal(freeAfter({ week: "gw_5", price: 0 }), 2);
    assert.equal(freeAfter({ week: "gw_6", price: 0 }), 1);
});
