#!/usr/bin/env node
// Full backup and restore: builds, rulesets, backgrounds, bookmarks, saved fights and the fight in progress come back on an empty device,
// nothing on a device is overwritten, and backups made before 0.2.23 still restore. ASCII only.
import assert from "node:assert/strict";
const device = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i], get length() { return m.size; } }; };
globalThis.localStorage = device();
const B = await import("../js/backup.js"), BLD = await import("../js/builds.js"), RS = await import("../js/rulesets.js"), dm = await import("../js/dmmode.js"), CB = await import("../js/custombg.js"), G = await import("../js/glossary.js");
let n = 0; const t = (name, f) => { f(); n++; console.log("ok  " + name); };
const build = BLD.clean({ id: "build-one", name: "Tank", for: { class: "Fighter" }, levels: { 5: { feat: "Alert" } }, created: 5, updated: 10 });
const bg = { name: "Sailor of Mars", abilities: ["str", "dex", "con"], feat: "Alert", skills: ["Athletics", "Perception"], tool: "Dice", equipFrom: "", about: "" };
const setUp = () => {
  BLD.save([build]); const s = RS.loadSets(); const own = RS.blankRuleset("House rules"); s.sets.push(own); RS.saveSets(s); G.saveMarks(["rule:Cover"]); CB.saveCustom([bg]);
  const d = dm.blank(); d.party.a1 = dm.sanitizeCard({ id: "a1", name: "Mira", hp: 30, cur: 12, ac: 16, level: 3 }); d.combat = dm.newCombat(); d.combat.rows.push(...dm.partyRows(d), dm.makeRow({ name: "Orc", hp: 15, cur: 4, xp: 100 })); d.combat.round = 4;
  dm.saveFight(d, "Orc camp", 1000); d.pcfx.a1 = [{ n: "Ring", r: null, t: "res", v: 1, ty: "fire" }]; d.table = { ...d.table, theme: "parchment" }; dm.save(d);
  return JSON.parse(JSON.stringify({ extra: B.collectExtra(), dmc: dm.exportAll() }));
};
const file = setUp();
t("everything is in the file", () => { assert.equal(file.extra.builds.length, 1); assert.equal(file.extra.rulesets.length, 1); assert.equal(file.extra.backgrounds.length, 1); assert.deepEqual(file.extra.marks, ["rule:Cover"]); assert.equal(file.dmc[0].fights.length, 1); assert.equal(file.dmc[0].combat.round, 4); });
t("an empty device gets it all back", () => {
  globalThis.localStorage = device(); const got = B.restoreExtra(file.extra); dm.mergeAll(file.dmc);
  assert.deepEqual(got, { builds: 1, rulesets: 1, backgrounds: customOk() ? 1 : 0 }); assert.equal(BLD.load()[0].name, "Tank"); assert.deepEqual(BLD.load()[0].levels, build.levels); assert.equal(RS.loadSets().sets[0].name, "House rules"); assert.deepEqual(G.loadMarks(), ["rule:Cover"]);
  const d = dm.load(); assert.equal(d.fights[0].name, "Orc camp"); assert.equal(d.fights[0].combat.rows.find(r => r.name === "Orc").cur, 4); assert.equal(d.combat.round, 4); assert.equal(d.pcfx.a1[0].ty, "fire"); assert.equal(d.table.theme, "parchment");
});
function customOk() { return !CB.customValid(bg); }
t("restoring twice adds nothing", () => { assert.deepEqual(B.restoreExtra(file.extra), { builds: 0, rulesets: 0, backgrounds: 0 }); dm.mergeAll(file.dmc); assert.equal(dm.load().fights.length, 1); });
t("a fight in progress and newer copies on the device stay", () => {
  const d = dm.load(); d.combat.round = 9; dm.save(d); BLD.save([{ ...BLD.load()[0], name: "Tank 2", updated: 99 }]);
  dm.mergeAll(file.dmc); B.restoreExtra(file.extra); assert.equal(dm.load().combat.round, 9); assert.equal(BLD.load()[0].name, "Tank 2");
});
t("a newer build in the file wins", () => { B.restoreExtra({ builds: [{ ...build, name: "Tank 3", updated: 500 }] }); assert.equal(BLD.load()[0].name, "Tank 3"); });
t("old backups restore: no extra, no fights", () => {
  globalThis.localStorage = device(); assert.deepEqual(B.restoreExtra(undefined), { builds: 0, rulesets: 0, backgrounds: 0 });
  const old = file.dmc.map(({ fights, combat, pcfx, table, opts, ...c }) => c); assert.equal(dm.mergeAll(old), 1); const d = dm.load(); assert.equal(Object.keys(d.party).length, 1); assert.equal(d.combat, null); assert.equal(d.fights.length, 0);
});
t("a DM's backup without characters is accepted, junk is not", () => { assert.ok(B.hasMore(JSON.stringify({ characters: [], dmc: file.dmc }))); assert.ok(B.hasMore('{"characters":[],"extra":{"builds":[1]}}')); assert.ok(!B.hasMore('{"characters":[]}')); assert.ok(!B.hasMore("nope")); assert.ok(!B.hasMore("[]")); });
t("damaged extras do not throw", () => { ["x", 5, null, { builds: "no", rulesets: [null, 3], backgrounds: [null, { name: 4 }], marks: [1], dmEdits: 7 }].forEach(x => B.restoreExtra(x)); });
t("the message names what came back", () => { assert.equal(B.restoredText({ characters: 4, builds: 1 }), "Restored 4 characters, 1 build"); assert.equal(B.restoredText({}), "Nothing new in that file"); });
console.log(n + " checks passed");
