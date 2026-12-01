import { isConsumable, itemCategory } from "../js/gear.js";
import { unitWeight, carried, weightBreakdown, qtyOf } from "../js/weights.js";
let n = 0; const ok = (c, m) => { if (!c) { console.log("FAIL", m); process.exitCode = 1; } else n++; };
const it = name => ({ name });
// consumables: used up
["Potion of Healing", "Scroll of Revivify", "Spell Scroll", "Rations", "Arrows", "Crossbow Bolts", "Sling Bullets", "Bead of Force", "Oil", "Oil of Slipperiness",
  "Dust of Disappearance", "Elixir of Health", "Ammunition, +1", "Acid", "Antitoxin", "Holy Water", "Alchemist's Fire"].forEach(x => ok(isConsumable(it(x)), "consumable: " + x));
// not consumed: only share a word
["Ring of Regeneration", "Hammer of Thunderbolts", "Map or Scroll Case", "Necklace of Prayer Beads", "Wand of Lightning Bolts", "Crossbow Bolt Case", "Arrow-Catching Shield",
  "Backpack", "Rope", "Staff of Healing", "Quiver", "Cloak of Protection"].forEach(x => ok(!isConsumable(it(x)), "not consumable: " + x));
ok(!isConsumable({ name: "Arrows", weapon: { dice: "1d6" } }), "weapon is not a consumable");
ok(itemCategory(it("Hammer of Thunderbolts")) !== "ammo", "thunderbolts is not ammo");
ok(itemCategory(it("Wand of Lightning Bolts")) !== "ammo", "lightning bolts is not ammo");
ok(itemCategory(it("Crossbow Bolts")) === "ammo", "bolts are ammo");
// weights
ok(unitWeight({ name: "Greatsword", weight: 0 }) === 6, "import zero does not hide the table weight");
ok(unitWeight({ name: "Greatsword", weight: 0, wset: true }) === 0, "zero set on purpose stays");
ok(unitWeight({ name: "Greatsword", weight: 9 }) === 9, "custom weight wins");
ok(unitWeight({ name: "Greatsword", weight: -4 }) === 6, "negative weight ignored");
ok(unitWeight({ name: "Greatsword", weight: NaN }) === 6, "NaN weight ignored");
ok(unitWeight({ name: "Zorgblat Frumious" }) === null, "unknown stays unknown");
ok(qtyOf({ qty: 0 }) === 0 && qtyOf({}) === 1 && qtyOf({ qty: -3 }) === 0 && qtyOf({ qty: "x" }) === 0, "qty reading");
const c = { abilities: { str: 10 }, coins: { gp: 100 }, inventory: [{ name: "Greatsword", qty: 1, weapon: { dice: "1d12" } }, { name: "Rope", qty: 2 }, { name: "Mystery" }, { name: "Dagger", qty: 0 }, { name: "Shield", qty: -2 }] };
const w = carried(c);
ok(w.total === 6 + 10 + 2, "total: sword 6 + rope 10 + coins 2 = " + w.total);
ok(w.unknown === 1, "one unknown");
const b = weightBreakdown(c, itemCategory);
ok(b.total === w.total, "breakdown sums to total");
ok(b.rows[0].key === "gear" && b.rows[0].lb === 10, "biggest group first");
ok(b.rows.some(r => r.key === "coins" && r.lb === 2), "coins listed");
ok(b.heaviest[0].it.name === "Rope", "heaviest stack");
ok(b.unknown.length === 1 && b.unknown[0].name === "Mystery", "unknown items listed");
console.log(`inventory: ${n} checks passed`);
// estimates (0.1.153): rule-of-thumb weights are flagged, table and saved weights are not, a saved weight wins
import { weightInfo, isEstimate } from "../js/weights.js";
ok(weightInfo(it("Longsword")).est === false && unitWeight(it("Longsword")) === 3, "table weight is not an estimate");
ok(isEstimate(it("Ring of Protection")) && unitWeight(it("Ring of Protection")) === 0, "ring estimate 0");
ok(isEstimate(it("Dwarven Plate")) && unitWeight(it("Dwarven Plate")) === 65, "dwarven plate estimate");
ok(isEstimate({ name: "Armor +1", armor: { type: "Medium" } }) && unitWeight({ name: "Armor +1", armor: { type: "Medium" } }) === 25, "armor +1 estimate");
ok(isEstimate({ name: "Mystery Plate", armor: { type: "Heavy" } }) && unitWeight({ name: "Mystery Plate", armor: { type: "Heavy" } }) === 55, "armor type fallback");
ok(!isEstimate({ name: "Ring of Protection", weight: 1, wset: true }) && unitWeight({ name: "Ring of Protection", weight: 1, wset: true }) === 1, "saved weight beats estimate");
ok(unitWeight(it("Crossbow, Light")) === 5, "comma names flip to the table");
ok(unitWeight(it("Pot, Iron")) === 10, "comma table keys still match");
ok(unitWeight(it("Zorgblat Frumious")) === null, "nonsense stays unknown");
console.log(`inventory (estimates): ok`);
