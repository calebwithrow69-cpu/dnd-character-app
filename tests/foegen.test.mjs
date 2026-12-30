// Enemy generator: CR order, armor and balance, spell themes. ASCII only.
import assert from "node:assert/strict";
import * as fg from "../js/foegen.js";

let n = 0; const t = (name, f) => { f(); n++; };
const sp = (name, level, text, school = "Evocation") => ({ name, level, text, school });
const lib = { species: [], monsters: [], spells: [sp("Fire Bolt", 0, "1d10 Fire damage"), sp("Fireball", 3, "8d6 Fire damage"), sp("Burning Hands", 1, "3d6 Fire damage"), sp("Ray of Frost", 0, "1d8 Cold damage")] };
const make = (o, r) => fg.makeFoe(lib, { role: "warrior", cr: "5", armor: { "Half Plate": 1 }, ...o }, r || (() => 0.9));

t("CRs run low to high", () => assert.deepEqual(fg.GEN_CRS.slice(0, 6), ["0", "1/8", "1/4", "1/2", "1", "2"]));
t("CR 5 numbers", () => { const m = make({ armor: { "Half Plate": 1 } }); assert.equal(m.pb, 3); assert.equal(m.cr, "5"); assert.equal(m.xp, 1800); assert.ok(m.hp > 70 && m.hp <= 102, "hp " + m.hp); });
t("heavier armor, less HP, same CR", () => { const a = make({ armor: { "Leather": 1 } }), b = make({ armor: { "Plate": 1 } }); assert.ok(b.ac > a.ac && b.hp < a.hp); assert.equal(a.cr, "5"); assert.equal(b.cr, "5"); });
t("balance off keeps HP and moves CR", () => { const a = make({ armor: { "Plate": 1 }, balance: false }); assert.equal(a.hp, 102); assert.notEqual(a.cr, "5"); });
t("zero-weight armor never rolls", () => { for (let i = 0; i < 200; i++) assert.equal(fg.rollArmor({ Plate: 0, Leather: 3 }), "Leather"); });
t("fire casters get only fire spells, capped by CR", () => {
  const m = make({ role: "caster", theme: "fire" }, Math.random), s = m.actions.find(a => a.n === "Spellcasting").d;
  assert.ok(!/Ray of Frost/.test(s)); assert.ok(/At Will: Fire Bolt/.test(s));
  assert.ok(!/Fireball/.test(make({ role: "caster", theme: "fire", cr: "1" }).actions.find(a => a.n === "Spellcasting").d));
});
t("batch is numbered", () => assert.deepEqual(fg.makeFoes(lib, { role: "warrior", cr: "1", armor: {} }, 2).map(m => m.name), ["Humanoid Warrior 1", "Humanoid Warrior 2"]));
console.log(`foegen: ${n} checks passed`);
