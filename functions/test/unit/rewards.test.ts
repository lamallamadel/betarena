import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

test("l'app affiche exactement les récompenses payées par le serveur", () => {
    const read = (path: string) => readFileSync(join(__dirname, "../../..", path), "utf8");
    assert.equal(read("functions/src/rewards.ts"), read("src/utils/rewards.ts"));
});
