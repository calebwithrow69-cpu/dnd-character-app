#!/usr/bin/env node
// The ready-made DM campaign in data/oneshot.json: stat blocks roll, encounters load whole, creature-specific effects work, backups keep it. No password needed. ASCII only.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, key: i => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
const dm = await import("../js/dmmode.js"), pk = await import("../js/dmpack.js"), mf = await import("../js/monfx.js"), { parseAction } = await import("../js/dmattacks.js");
const pack = JSON.parse(readFileSync(new URL("../data/oneshot.json", import.meta.url), "utf8")).dm;
let n = 0; const t = (name, f) => { f(); n++; console.log("ok  " + name); };
const mon = id => pack.mons.find(m => m.id === id), fight = name => { const d = pk.packData(pack), e = d.encs.find(x => x.name.includes(name)); dm.loadEncounter(d, e.id); dm.addEncounterToCombat(d); return d.combat.rows; };

t("nothing is dropped when the pack is read", () => { const d = pk.packData(pack); assert.equal(d.mons.length, pack.mons.length); assert.equal(d.encs.length, pack.encs.length); d.encs.forEach((e, i) => assert.equal(e.picks.length, pack.encs[i].picks.length, e.name)); });
t("every attack and save in the stat blocks can be rolled", () => pack.mons.forEach(m => [...m.actions, ...m.legendary].forEach(a => {
  const p = parseAction(a);
  if (/Attack Roll:/.test(a.d)) { assert.ok(p.atk != null || p.hit != null || p.toHit != null, m.name + " " + a.n + " " + JSON.stringify(p)); }
  const f = a.d.match(/(\d+) \((\d+)d(\d+)(?: \+ (\d+))?\)/); if (f) assert.equal(+f[1], Math.floor(+f[2] * (+f[3] + 1) / 2) + (+f[4] || 0), m.name + " " + a.n + " average");
})));
t("a loaded boss brings its flag, personality and starting state", () => {
  const [a] = fight("Dustman"); assert.ok(a.boss); assert.equal(a.pers, "brute"); assert.equal(a.hp, 110);
  assert.equal(fight("Peculiar")[0].conc, true); assert.deepEqual(fight("Juggerknight")[0].fx.map(f => f.n), ["Helmet"]);
  assert.equal(fight("loading dock").length, 5);
});
const hit = (m, r, amt, ty) => mf.takeDamage(m, mf.modsOf(r), amt, ty).n, on = (m, r, name) => ({ ...r, fx: (r.fx || []).concat(mf.cleanFx(m.presets.filter(p => p.n === name))) });
t("dry halves everything but lightning, solid stops it", () => {
  const m = mon("u-gp-dustman"), r = fight("Dustman")[0], s = on(m, r, "Solid");
  assert.equal(hit(m, r, 20, "slashing"), 10); assert.equal(hit(m, r, 20, "force"), 10); assert.equal(hit(m, r, 20, "lightning"), 20); assert.equal(hit(m, r, 20, ""), 10, "no type picked"); assert.equal(hit(m, s, 20, ""), 20);
  assert.equal(hit(m, s, 20, "slashing"), 20); assert.equal(mf.speedNow(m, mf.modsOf(s))[0].now, 10);
});
t("the helmet takes 5 off each hit until it is removed", () => { const m = mon("u-gp-juggerknight"), r = fight("Juggerknight")[0]; assert.equal(hit(m, r, 12, "fire"), 7); assert.equal(hit(m, r, 3, ""), 0); assert.equal(hit(m, { ...r, fx: [] }, 12, "fire"), 12); });
t("field down lowers AC for one turn", () => { const m = mon("u-gp-magnet"), r = on(m, fight("Magnet")[0], "Field down"); assert.equal(mf.effAc(r, mf.modsOf(r)), 14); assert.equal(r.fx[0].r, 1); });
t("opening twice keeps changes, and other campaigns are untouched", () => {
  const mine = dm.load(); mine.creatures.push(dm.sanitizeCreature({ id: "x1", name: "Mine" })); dm.save(mine);
  assert.ok(pk.openPack(pack, [])); assert.equal(dm.activeId(), pack.id); const d = dm.load(); assert.equal(d.mons.length, pack.mons.length); d.encs.pop(); dm.save(d);
  assert.ok(pk.openPack(pack, [])); assert.equal(dm.load().encs.length, pack.encs.length - 1);
  assert.equal(dm.load(undefined, "main").creatures.length, 1); assert.equal(dm.readIndex().list.length, 2);
});
t("a backup carries custom stat blocks, and an old backup without them still loads", () => {
  const all = JSON.parse(JSON.stringify(dm.exportAll())), d = dm.mergeImport(dm.blank(), all.find(x => x.id === pack.id)); assert.equal(all.flatMap(c => c.mons).filter(m => pack.mons.some(p => p.id === m.id)).length, pack.mons.length); assert.equal(d.encs.length, pack.encs.length - 1);
  const old = { ...all.find(x => x.id === pack.id) }; delete old.mons; assert.equal(dm.mergeImport(dm.blank(), old).mons.length, 0);
});
console.log(n + " checks passed");
