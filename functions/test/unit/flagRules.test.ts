import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { canUseClubLive, DEFAULT_FLAGS, isInMaintenance, isModuleOpen, MODULES, resolveFlags } from "../../src/flagRules";

test("l'app et le serveur partagent exactement les mêmes règles", () => {
    const read = (path: string) => readFileSync(join(__dirname, "../../..", path), "utf8");
    assert.equal(read("functions/src/flagRules.ts"), read("src/utils/flagRules.ts"));
});

test("sans réglage enregistré, tous les modules sont ouverts et le club est fermé", () => {
    for (const stored of [undefined, null, "x", {}]) {
        const flags = resolveFlags(stored);
        assert.ok(MODULES.every((module) => isModuleOpen(flags, module)));
        assert.equal(canUseClubLive(flags, "a"), false);
    }
});

test("les anciens « false », jamais appliqués, ne ferment aucun module", () => {
    const flags = resolveFlags({
        experimental_features: { ultimate_fantazia: false, blitz_mode: false, marketplace: false, social_stories: true, voice_chat: false },
        api_settings: { enable_api_calls: false, max_daily_calls: 100, enable_caching: true, cache_ttl_minutes: 60 },
        maintenance: { enabled: true, message: "Pause", allowed_users: ["a"] },
    });
    assert.ok(MODULES.every((module) => isModuleOpen(flags, module)));
    assert.deepEqual(flags.api_settings, DEFAULT_FLAGS.api_settings);
    assert.equal(flags.maintenance.message, "Pause", "la maintenance, elle, était déjà appliquée");
});

test("un réglage enregistré depuis l'admin s'applique", () => {
    const flags = resolveFlags({ ...DEFAULT_FLAGS, experimental_features: { ...DEFAULT_FLAGS.experimental_features, blitz_mode: false } });
    assert.equal(isModuleOpen(flags, "blitz_mode"), false);
    assert.equal(isModuleOpen(flags, "marketplace"), true);
});

test("une valeur du mauvais type est remplacée par la valeur par défaut", () => {
    const flags = resolveFlags({ version: 2, experimental_features: { blitz_mode: "non" }, club_live: { access: "tous", testers: ["a", 3] }, maintenance: { allowed_users: "a" } });
    assert.equal(flags.experimental_features.blitz_mode, true);
    assert.deepEqual(flags.club_live, { access: "off", testers: ["a"] });
    assert.deepEqual(flags.maintenance.allowed_users, []);
});

test("club en direct : fermé, testeurs seulement, puis tous", () => {
    const withAccess = (access: string) => resolveFlags({ version: 2, club_live: { access, testers: ["testeur"] } });
    assert.deepEqual(["off", "testers", "all"].map((a) => [canUseClubLive(withAccess(a), "testeur"), canUseClubLive(withAccess(a), "autre")]),
        [[false, false], [true, false], [true, true]]);
});

test("la maintenance laisse passer les joueurs autorisés", () => {
    const flags = resolveFlags({ maintenance: { enabled: true, message: "", allowed_users: ["a"] } });
    assert.equal(isInMaintenance(flags, "a"), false);
    assert.equal(isInMaintenance(flags, "b"), true);
});
