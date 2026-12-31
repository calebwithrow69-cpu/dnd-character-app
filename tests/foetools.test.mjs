// Studio tools: node tests/foetools.test.mjs
import assert from "assert";
import * as t from "../js/foetools.js";
let n = 0; const ok = (name, f) => { f(); n++; };
const club = "Melee Attack Roll: +6, reach 5 ft. Hit: 13 (2d8 + 4) Bludgeoning damage, and the target has the Prone condition.";
const foe = () => ({ abil: [18, 14, 12, 8, 10, 8], pb: 2, ac: 15, acNote: "", dr: ["cold"], di: [], dv: [], gear: "Greatclub", traits: [{ n: "A", d: "" }], actions: [{ n: "X", d: "" }, { n: "Y", d: "" }, { n: "Z", d: "" }], bonus: [] });
ok("reads an attack", () => assert.deepEqual(t.readAttack(club), { hit: 6, dice: 2, die: 8, flat: 4, type: "Bludgeoning" }));
ok("nothing to read", () => { assert.deepEqual(t.readAttack("It makes two attacks."), {}); assert.equal(t.writeAttack("It makes two attacks.", { dice: 3 }), "It makes two attacks."); });
ok("writes only what changed", () => assert.equal(t.writeAttack(club, { dice: 3, type: "Fire", hit: 9 }), "Melee Attack Roll: +9, reach 5 ft. Hit: 17 (3d8 + 4) Fire damage, and the target has the Prone condition."));
ok("no change keeps the text", () => assert.equal(t.writeAttack(club, { dice: 2 }), club));
ok("a bonus of 0 goes away, below 0 is a minus", () => { assert.ok(/9 \(2d8\) /.test(t.writeAttack(club, { flat: 0 }))); assert.ok(/8 \(2d8 - 1\) /.test(t.writeAttack(club, { flat: -1 }))); });
ok("save DC", () => assert.equal(t.writeAttack("Dexterity Saving Throw: DC 15. Failure: 10 (3d6) Fire damage.", { dc: 17, die: 8 }), "Dexterity Saving Throw: DC 17. Failure: 13 (3d8) Fire damage."));
ok("plain attack uses the monster", () => assert.ok(/\+6, reach 5 ft\. Hit: 8 \(1d8 \+ 4\) Bludgeoning/.test(t.plainAttack(foe()))));
ok("armor sets AC, note and gear", () => {
  const m = foe(); t.wearArmor(m, "Plate"); assert.equal(m.ac, 18); assert.equal(m.gear, "Plate, Greatclub");
  t.toggleShield(m); assert.equal(m.ac, 20); assert.equal(m.acNote, "Plate, Shield"); assert.equal(t.wornArmor(m), "Plate");
  t.wearArmor(m, "Studded Leather"); assert.equal(m.ac, 16); assert.equal(t.wornArmor(m), "Studded Leather"); t.toggleShield(m); assert.equal(m.ac, 14);
});
ok("a Shield on natural armor adds and removes 2", () => { const m = foe(); t.toggleShield(m); assert.equal(m.ac, 17); assert.equal(m.gear, "Shield, Greatclub"); t.toggleShield(m); assert.equal(m.ac, 15); assert.equal(m.acNote, ""); assert.equal(m.gear, "Greatclub"); });
ok("damage types", () => { const m = foe(); assert.equal(t.paintedAs(m, "Cold"), "dr"); t.paintDamage(m, "Cold", "di"); assert.deepEqual([m.dr, m.di], [[], ["Cold"]]); t.paintDamage(m, "Cold", "di"); assert.deepEqual(m.di, []); });
ok("move", () => {
  const m = foe(), names = () => m.actions.map(e => e.n).join("");
  assert.equal(t.moveEntry(m, "actions:0", "actions:3"), "actions:2"); assert.equal(names(), "YZX");
  assert.equal(t.moveEntry(m, "actions:2", "actions:0"), "actions:0"); assert.equal(names(), "XYZ");
  assert.equal(t.moveEntry(m, "actions:1", "actions:2"), ""); assert.equal(t.moveEntry(m, "actions:1", "bonus:0"), "bonus:0"); assert.equal(names(), "XZ"); assert.equal(m.bonus[0].n, "Y");
});
console.log(`foetools: ${n} checks passed`);
