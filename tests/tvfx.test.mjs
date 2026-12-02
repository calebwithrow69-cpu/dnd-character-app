import assert from "node:assert/strict";
import * as fx from "../js/tvfx.js";
let n = 0; const t = (name, f) => { f(); n++; };
t("types", () => {
  assert.equal(fx.normType(" Fire "), "fire"); assert.equal(fx.normType("bogus"), ""); assert.equal(fx.hitClass("cold"), "hit-freeze"); assert.equal(fx.hitClass(""), "hit-plain");
  fx.DTYPE_LIST.forEach(k => assert.ok(/^#[0-9a-f]{6}$/i.test(fx.DTYPES[k].c) && fx.DTYPES[k].m));
  assert.equal(new Set(fx.DTYPE_LIST.map(k => fx.DTYPES[k].m)).size, fx.DTYPE_LIST.length);
});
t("power", () => { assert.equal(fx.hitPower(100, 100), 1); assert.ok(fx.hitPower(1, 100) >= 0.15); assert.ok(fx.hitPower(10, 100) < fx.hitPower(20, 100)); });
t("rage grows as hp falls", () => {
  const r = [1, .8, .6, .4, .2, .05, 0].map(fx.rage);
  for (let i = 1; i < r.length; i++) { assert.ok(r[i].lvl >= r[i - 1].lvl); assert.ok(r[i].tilt >= r[i - 1].tilt); assert.ok(r[i].jit >= r[i - 1].jit); assert.ok(r[i].period <= r[i - 1].period); assert.ok(r[i].tier >= r[i - 1].tier); }
  assert.equal(r[0].lvl, 0); assert.equal(r[0].tier, 0); assert.equal(r[6].tier, 4); assert.ok(r[6].period > 0 && r[6].pulse > 0);
  assert.equal(fx.rage(-3).lvl, 1); assert.equal(fx.rage(9).lvl, 0); assert.equal(fx.rage(NaN).lvl, 0);
});
t("conditions", () => {
  assert.equal(fx.condFx("Poisoned").a, "bubbles"); assert.equal(fx.condFx("Prone").body, "prone"); assert.equal(fx.condFx("Weird").a, "pulse"); assert.equal(fx.condFx("Exhaustion 3").a, "mute");
  const f = fx.fxFor([{ n: "Stunned" }, { n: "Poisoned" }, { n: "Poisoned" }], true); assert.deepEqual(f.auras, ["stars", "bubbles", "focus"]); assert.deepEqual(f.bodies, ["dizzy"]);
});
t("groups", () => {
  const g = (o) => fx.groupKey({ kind: "mon", ...o });
  assert.equal(g({ name: "Goblin 1" }), g({ name: "Goblin 20" })); assert.notEqual(g({ name: "Goblin 1" }), g({ name: "Orc 1" }));
  assert.equal(g({ name: "Goblin 4", mid: "goblin-warrior" }), g({ name: "Goblin 9", mid: "goblin-warrior" }));
  assert.equal(g({ name: "Goblin Boss", grp: "Goblin" }), g({ name: "Goblin 3", grp: " goblin " }));
  assert.equal(fx.groupKey({ kind: "pc", name: "Ann" }), ""); assert.equal(fx.groupLabel({ name: "Goblin 7" }), "Goblin");
});
t("hits", () => {
  const a = fx.newHit(null, { id: "r1", kind: "dmg", n: 12.4, type: "FIRE", now: 1000 }); assert.equal(a.seq, 1); assert.equal(a.type, "fire"); assert.equal(a.n, 12);
  const b = fx.newHit(a, { id: "r1", kind: "heal", n: 3, type: "bogus", now: 2000 }); assert.equal(b.seq, 2); assert.equal(b.type, "");
  assert.ok(fx.hitFresh(b, 1, 3000)); assert.ok(!fx.hitFresh(b, 2, 3000)); assert.ok(!fx.hitFresh(b, 1, 9000)); assert.ok(!fx.hitFresh(null, 0, 1));
  assert.equal(fx.cleanHit({ seq: 0 }), null); assert.equal(fx.cleanHit({ seq: 3, n: -5, type: "x", kind: "zzz" }).kind, "dmg");
});
t("change", () => {
  assert.deepEqual(fx.change({ cur: 10, temp: 0 }, { cur: 4, temp: 0 }), { kind: "dmg", n: 6 }); assert.deepEqual(fx.change({ cur: 4, temp: 0 }, { cur: 9, temp: 0 }), { kind: "heal", n: 5 });
  assert.equal(fx.change({ cur: 4, temp: 2 }, { cur: 4, temp: 2 }), null); assert.equal(fx.change(undefined, { cur: 1, temp: 0 }), null);
  assert.deepEqual(fx.change({ cur: 10, temp: 5 }, { cur: 10, temp: 0 }), { kind: "dmg", n: 5 });
});
console.log("tvfx ok", n);
// data layer
import * as dm from "../js/dmmode.js";
{
  const d = dm.blank(); const gob = dm.sanitizeCreature({ id: "g", name: "Goblin", hp: 7, ac: 15, cr: "1/4" }), ogre = dm.sanitizeCreature({ id: "o", name: "Ogre Chief", hp: 59, ac: 11 });
  d.creatures.push(gob, ogre); d.enc.picks = [{ cid: "g", qty: 3, c: gob, boss: false, grp: "" }, { cid: "o", qty: 1, c: ogre, boss: true, grp: "Big" }];
  const rec = dm.saveEncounter(d, "  Cave ambush ", 5); assert.equal(rec.name, "Cave ambush"); assert.equal(d.encs.length, 1);
  assert.equal(dm.saveEncounter(d, "cave AMBUSH", 9).id, rec.id); assert.equal(d.encs.length, 1);
  d.enc.picks = []; assert.equal(dm.saveEncounter(d, "Empty"), null);
  assert.ok(dm.loadEncounter(d, rec.id)); assert.equal(d.enc.picks.length, 2); assert.equal(d.enc.picks[1].boss, true); assert.equal(d.enc.picks[1].grp, "Big");
  dm.addEncounterToCombat(d); const rows = d.combat.rows; assert.equal(rows.length, 4); assert.ok(rows.filter(r => r.boss).length === 1); assert.equal(rows.find(r => r.boss).grp, "Big");
  dm.recordHit(d.combat, rows[0], "dmg", 4, "fire", 77); assert.equal(d.combat.hit.seq, 1); dm.recordHit(d.combat, rows[0], "dmg", 2, "cold", 78); assert.equal(d.combat.hit.seq, 2);
  const back = dm.clean(JSON.parse(JSON.stringify(d))); assert.equal(back.encs.length, 1); assert.equal(back.encs[0].picks[1].boss, true);
  const br = back.combat.rows; assert.equal(br.filter(r => r.boss).length, 1); assert.equal(br.find(r => r.boss).grp, "Big"); assert.equal(back.combat.hit.type, "cold"); assert.equal(back.combat.hit.seq, 2);
  const pc = dm.makeRow({ kind: "pc", name: "Ann", hp: 10, boss: true, grp: "x" }); assert.equal(pc.boss, false); assert.equal(pc.grp, "");
  dm.deleteEncounter(back, rec.id); assert.equal(back.encs.length, 0);
  const junk = dm.clean({ encs: [null, { name: "" }, { name: "ok", picks: [{ cid: "z" }] }, { name: "ok2", picks: [{ cid: "g", c: gob, qty: 500 }] }] }); assert.equal(junk.encs.length, 2); assert.equal(junk.encs[1].picks[0].qty, 99);
  console.log("tvfx data ok");
}
