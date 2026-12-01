import assert from "node:assert/strict";
import { capacityOf, sizeIndex, setCapacityHooks, SIZES } from "../js/capacity.js";
import { encTierFor } from "../js/encumbrance.js";
import { carried } from "../js/weights.js";
import { SUGGESTED_ARRAYS } from "../js/rules.js";
const t = (n, f) => { try { f(); console.log("ok  ", n); } catch (e) { console.log("FAIL", n, e.message); process.exitCode = 1; } };
const ch = (str, size, species) => ({ abilities: { str }, size, species, inventory: [], coins: {} });
const TABLE = { Tiny: [7.5, 15], Small: [15, 30], Medium: [15, 30], Large: [30, 60], Huge: [60, 120], Gargantuan: [120, 240] };
setCapacityHooks({});
t("PHB 2024 table: carry and drag by size at Str 10", () => { for (const [s, [c, d]] of Object.entries(TABLE)) { const r = capacityOf(ch(10, s)); assert.equal(r.carry, c * 10, s); assert.equal(r.drag, d * 10, s); } });
t("empty or odd size reads as Medium", () => { assert.equal(capacityOf(ch(10, "")).carry, 150); assert.equal(sizeIndex("Medium or Small"), 2); assert.equal(sizeIndex("Small or Medium"), 1); });
t("Powerful Build counts one size larger", () => {
  setCapacityHooks({ species: c => c.species === "Goliath" ? { traits: "Powerful Build. You have Advantage on any ability check you make to end the Grappled condition. You also count as one size larger when determining your carrying capacity." } : c.species === "Bugbear" ? { traits: "Powerful Build. You count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift." } : null });
  const g = capacityOf(ch(17, "Medium", "Goliath")); assert.equal(g.carry, 17 * 30); assert.equal(g.drag, 17 * 60); assert.equal(g.counts, "Large"); assert.ok(g.powerful);
  assert.equal(capacityOf(ch(17, "Medium", "Human")).carry, 17 * 15);
  assert.equal(capacityOf(ch(10, "Medium", "Bugbear")).carry, 300);
  assert.equal(capacityOf(ch(10, "Gargantuan", "Goliath")).carry, 1200, "cannot go past Gargantuan");
});
t("effective Strength hook is used", () => { setCapacityHooks({ score: () => 25 }); assert.equal(capacityOf(ch(10, "Medium")).carry, 375); setCapacityHooks({}); });
t("encumbrance marks scale with capacity", () => { const c = ch(10, "Medium"); assert.deepEqual(encTierFor(c, 0).marks, [50, 100, 150]); assert.equal(encTierFor(c, 151).i, 3); assert.equal(encTierFor(c, 101).i, 2); assert.equal(encTierFor(c, 51).i, 1);
  setCapacityHooks({ species: () => ({ traits: "count as one size larger when determining your carrying capacity" }) }); assert.equal(encTierFor(c, 151).i, 1); assert.equal(encTierFor(c, 201).i, 2); assert.equal(encTierFor(c, 301).i, 3); setCapacityHooks({}); });
t("carried reports capacity and drag", () => { const w = carried(ch(12, "Large")); assert.equal(w.capacity, 360); assert.equal(w.drag, 720); });
t("Standard Array by Class table is exact", () => {
  const T = { Barbarian: [15, 13, 14, 10, 12, 8], Bard: [8, 14, 12, 13, 10, 15], Cleric: [14, 8, 13, 10, 15, 12], Druid: [8, 12, 14, 13, 15, 10], Fighter: [15, 14, 13, 8, 10, 12], Monk: [12, 15, 13, 10, 14, 8], Paladin: [15, 10, 13, 8, 12, 14], Ranger: [12, 15, 13, 8, 14, 10], Rogue: [12, 15, 13, 14, 10, 8], Sorcerer: [10, 13, 14, 8, 12, 15], Warlock: [8, 14, 13, 12, 10, 15], Wizard: [8, 12, 13, 15, 14, 10] };
  for (const [k, v] of Object.entries(T)) assert.deepEqual(["str", "dex", "con", "int", "wis", "cha"].map(a => SUGGESTED_ARRAYS[k][a]), v, k);
});
import { componentNote } from "../js/spellinfo.js";
t("Spellcasting Focus: covers free materials only", () => {
  assert.equal(componentNote({ comp: "V, S" }, "Wizard"), null);
  assert.equal(componentNote({ comp: "V, S, M (a ball of bat guano and sulfur)" }, "Wizard").kind, "free");
  assert.match(componentNote({ comp: "V, S, M (a ball of bat guano and sulfur)" }, "Cleric").text, /Holy Symbol/);
  assert.equal(componentNote({ comp: "V, S, M (diamond worth 300+ GP)" }, "Wizard").kind, "cost");
  assert.equal(componentNote({ comp: "V, S, M (incense worth 25 GP, which the spell consumes)" }, "Cleric").kind, "cost");
  assert.equal(componentNote({ comp: "V, S, M (a pinch of dust, which the spell consumes)" }, "Wizard").kind, "consumed");
});
import { weightInfo } from "../js/weights.js";
t("Ammunition weights match the PHB table per piece", () => {
  const w = n => weightInfo({ name: n }).lb;
  assert.equal(w("Arrows") * 20, 1); assert.equal(w("Bolts") * 20, 1.5); assert.equal(w("Firearm Bullets") * 10, 2); assert.equal(w("Sling Bullets") * 20, 1.5); assert.equal(w("Needles") * 50, 1);
});
import { untrainedArmor } from "../js/gear.js";
t("Casting in armor: names untrained armor and shields", () => {
  const mail = { id: "m", name: "Chain Mail", qty: 1 }, shield = { id: "s", name: "Shield", qty: 1 }, leather = { id: "l", name: "Leather Armor", qty: 1 };
  const c = (armor, off, profs) => ({ inventory: [mail, shield, leather], equipment: { armor, off }, profs });
  assert.deepEqual(untrainedArmor(c("m", "s", { armor: ["light"], weapons: [] })), ["Chain Mail", "Shield"]);
  assert.deepEqual(untrainedArmor(c("l", null, { armor: ["light"], weapons: [] })), []);
  assert.deepEqual(untrainedArmor(c("m", null, { armor: ["heavy"], weapons: [] })), []);
  assert.deepEqual(untrainedArmor(c("m", null, undefined)), [], "legacy characters are not judged");
});
