#!/usr/bin/env node
// Uses a creature has left in a fight: recharge, per day, Legendary Actions, spells per day, counters. ASCII only.
//   CR_LIBRARY=<unlocked library.json> also checks every stat block in the rules.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); } };
const mt = await import("../js/montrack.js"), dm = await import("../js/dmmode.js"), pk = await import("../js/dmpack.js");
let n = 0; const t = (name, f) => { f(); n++; console.log("ok  " + name); };
const mon = { name: "Test", abil: [10, 10, 10, 10, 10, 10], traits: [{ n: "Legendary Resistance", d: "x", u: "3/Day" }], bonus: [], reactions: [], actions: [{ n: "Breath", d: "x", u: "Recharge 5-6" }, { n: "Roar", d: "x", u: "Recharge 6-6" }, { n: "Bite", d: "x" }], legendary: [{ n: "Tail", d: "x" }, { n: "Wink", d: "It can't take this action again until the start of its next turn." }] };
const row = () => dm.makeRow({ kind: "mon", name: "Test", hp: 10, mid: "x" });
t("limits are read from the block", () => {
  assert.deepEqual(mt.limitOf({ u: "Recharge 5-6" }), { kind: "die", min: 5, max: 1 }); assert.equal(mt.limitOf({ u: "Recharge 6-6" }).min, 6); assert.deepEqual(mt.limitOf({ u: "2/Day" }), { kind: "day", max: 2 });
  assert.equal(mt.limitOf({ u: "Recharge after rest" }).max, 1); assert.equal(mt.limitOf({ u: "every other turn" }), null); assert.equal(mt.limitOf({}), null); assert.equal(mt.legendaryMax(mon), 3); assert.equal(mt.legendaryMax({ legendary: [{ n: "Legendary Action Uses", d: "2 each round." }, { n: "Fist", d: "" }] }), 2); assert.equal(mt.legendaryMax({ legendary: [] }), 0);
});
t("spending, running out, and a tap to fill up", () => {
  const r = row(), k = mt.keyOf("t", "Legendary Resistance"); assert.ok(mt.spend(r, k, 3) && mt.spend(r, k, 3) && mt.spend(r, k, 3)); assert.equal(mt.spend(r, k, 3), false); assert.equal(mt.leftOf(r, k, 3), 0); assert.equal(mt.tap(r, k, 3), "full"); assert.equal(mt.leftOf(r, k, 3), 3); assert.equal(mt.tap(r, k, 3), "spent");
});
t("a turn starts: legendary back, recharge rolled, per day kept", () => {
  const r = row(), b = mt.keyOf("a", "Breath"), roar = mt.keyOf("a", "Roar"), lr = mt.keyOf("t", "Legendary Resistance"), w = mt.keyOf("l", "Wink");
  [b, roar, lr, w].forEach(k => mt.spend(r, k, 3)); mt.spend(r, mt.LEG, 3); const out = mt.startTurn(mon, r, () => 5);
  assert.deepEqual(out, [{ n: "Breath", roll: 5, min: 5, ready: true }, { n: "Roar", roll: 5, min: 6, ready: false }]); assert.equal(mt.spent(r, b), 0); assert.equal(mt.spent(r, roar), 1); assert.equal(r.roll[roar], 5); assert.equal(mt.spent(r, lr), 1); assert.equal(mt.spent(r, mt.LEG), 0); assert.equal(mt.spent(r, w), 0);
  assert.equal(mt.rechargeText(out), "Breath rolled 5: ready. Roar rolled 5: not ready"); assert.deepEqual(mt.startTurn(mon, row(), () => 1), []);
});
t("spells per day are split by name", () => {
  const e = { d: "The mage casts one of the following spells (spell save DC 18): At Will: Light, Mage Hand 2/Day Each: Fireball (level 7 version, no rest), Fly 1/Day Each: Mind Blank (cast before combat), Teleport" };
  assert.deepEqual(mt.spellsPerDay(e), [{ n: "Fireball", max: 2 }, { n: "Fly", max: 2 }, { n: "Mind Blank", max: 1 }, { n: "Teleport", max: 1 }]); assert.deepEqual(mt.spellsPerDay({ d: "At Will: Light" }), []);
});
t("uses survive saving, and a plain row stays as small as before", () => {
  const r = row(); assert.ok(!("use" in r) && !("ctr" in r) && !("roll" in r)); mt.spend(r, "a:Breath", 1); r.ctr = [{ n: "Marks", max: 4 }]; const back = dm.makeRow(JSON.parse(JSON.stringify(r))); assert.equal(back.use["a:Breath"], 1); assert.deepEqual(back.ctr, [{ n: "Marks", max: 4 }]);
  assert.deepEqual(mt.cleanUse({ a: -4, b: "x", c: 500 }), { c: 99 }); assert.deepEqual(mt.cleanUse("no"), {});
});
t("counters: from the block with the player count, and the DM's own", () => {
  const r = row(), m = { counters: [{ n: "Cracks", plus: 1, off: "Helmet" }] }; r.ctr = [{ n: "Marks", max: 2 }]; let [a, b] = mt.counters(m, r, 4); assert.equal(a.max, 5); assert.equal(mt.counters(m, r, 0)[0].max, 5); assert.equal(mt.counters(m, r, 6)[0].max, 7); assert.equal(b.own, true);
  for (let i = 0; i < 8; i++) mt.stepCounter(r, mt.counters(m, r, 4)[0], 1); assert.equal(mt.counters(m, r, 4)[0].v, 5); mt.stepCounter(r, mt.counters(m, r, 4)[0], -1); assert.equal(mt.counters(m, r, 4)[0].v, 4);
});
t("an already added campaign gets the new counters, once, and keeps its changes", () => {
  const pack = JSON.parse(readFileSync(new URL("../data/oneshot.json", import.meta.url), "utf8")).dm, old = JSON.parse(JSON.stringify(pack)); old.mons.forEach(m => delete m.counters);
  assert.equal(pk.topUpPack(pack), false); pk.openPack(old, []); const d = dm.load(undefined, pack.id), j = d.mons.find(m => /Jugger/.test(m.name)); j.hp = 77; dm.save(d, undefined, pack.id);
  assert.equal(pk.topUpPack(pack), true); const now = dm.load(undefined, pack.id).mons.find(m => /Jugger/.test(m.name)); assert.equal(now.counters[0].n, "Helmet cracks"); assert.equal(now.hp, 77); assert.equal(pk.topUpPack(pack), false);
});
if (process.env.CR_LIBRARY) t("every stat block in the rules reads cleanly", () => {
  const M = JSON.parse(readFileSync(process.env.CR_LIBRARY, "utf8")).monsters; let lim = 0, sp = 0;
  M.forEach(m => Object.values(mt.GROUPS).forEach(g => { const names = (m[g] || []).filter(e => mt.limitOf(e)).map(e => e.n); lim += names.length; assert.equal(new Set(names).size, names.length, m.name + " repeats a name in " + g); (m[g] || []).forEach(e => { if (e.u && !mt.limitOf(e)) assert.fail(m.name + ": " + e.u); mt.spellsPerDay(e).forEach(s => { sp++; assert.ok(/^[A-Z][\w'\u2019 \/:-]+$/.test(s.n), m.name + " spell name: " + s.n); }); }); }));
  console.log(`    ${lim} limited abilities, ${sp} daily spells`);
});
console.log(n + " checks passed");
