#!/usr/bin/env node
// How many dice a spell rolls: cantrips by level, higher slots, darts and rays, two damage types, damage of a chosen type, and that every die is fair. ASCII only.
// The texts below are short made-up sentences in the book's pattern, not book text.
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
globalThis.window = globalThis; if (!globalThis.crypto) globalThis.crypto = webcrypto;
const { analyzeSpell, castRoll, rollText } = await import("../js/spells.js"), { spellNumberBits, scaleRows } = await import("../js/spellinfo.js"), { rollDie } = await import("../js/rules.js");
let n = 0; const t = (name, f) => { f(); n++; console.log("ok  " + name); };
const roll = (level, text, slot = level, char = 6, mod = 4) => castRoll(analyzeSpell({ level, text }), { charLevel: char, slotLevel: slot, spellLevel: level }, mod);
const txt = (...a) => rollText(roll(...a));
t("cantrips grow in every wording", () => {
  ["The damage increases by 1d8 when you reach levels 5 (2d8)", "This increases by 1d8 when you reach 5th level (2d8)", "The damage increases by one die when you reach levels 5 (2d8 or 2d12)"].forEach(s => { assert.equal(txt(0, "It takes 1d8 Fire damage. " + s, 0, 4), "1d8"); assert.equal(txt(0, "It takes 1d8 Fire damage. " + s), "2d8", s); assert.equal(txt(0, "It takes 1d8 Fire damage. " + s, 0, 17), "4d8"); });
  assert.equal(txt(0, "It takes 1d4 + 2 Psychic damage. The damage increases by 1d4 + 2 when you reach levels 5"), "2d4+4");
});
t("darts are added together", () => { const s = "You create three glowing darts of force. A dart deals 1d4 + 1 Force damage. The spell creates one more dart for each spell slot level above 1."; const r = roll(1, s); assert.equal(rollText(r), "3d4+3"); assert.equal(r.each, "1d4+1"); assert.equal(r.split, false); assert.equal(txt(1, s, 3), "5d4+5"); });
t("rays and beams are separate attacks", () => {
  const s = "You hurl three fiery rays. Make a ranged spell attack for each ray. It takes 2d6 Fire damage. You create one additional ray for each spell slot level above 2."; const r = roll(2, s);
  assert.deepEqual([r.count, r.dice, r.split], [3, "2d6", true]); assert.equal(roll(2, s, 4).count, 5);
  const b = "Make a ranged spell attack. It takes 1d10 Force damage. The spell creates two beams at level 5, three beams at level 11"; assert.deepEqual([1, 5, 11, 17].map(l => roll(0, b, 0, l).count), [1, 2, 3, 4]); assert.equal(roll(0, b, 0, 1).split, false);
});
t("higher slots grow in every wording", () => {
  ["for each spell slot level above 1", "for every spell slot level above 1", "for each slot level above 1st", "for each spell slot above level 1"].forEach(w => assert.equal(txt(1, `It takes 2d8 Cold damage. The damage (both initial and later) increases by 1d8 ${w}.`, 3), "4d8", w));
  assert.equal(txt(1, "It takes 1d6 Force damage. For each spell slot level above 1, the damage increases by 1d6.", 2), "2d6");
});
t("two damage types roll both, and the named one grows", () => {
  const s = "Taking 2d10 Bludgeoning damage and 4d6 Cold damage. "; assert.equal(txt(4, s), "2d10+4d6");
  assert.equal(txt(4, s + "The Bludgeoning damage increases by 1d10 for each spell slot level above 4.", 5), "3d10+4d6");
  assert.equal(txt(4, "Taking 5d6 Fire damage and 5d6 Radiant damage. The Fire damage and the Radiant damage increase by 1d6 for each spell slot level above 4.", 6), "7d6+7d6");
  assert.equal(txt(2, "It takes 4d4 Acid damage and 2d4 Acid damage at the end of its next turn."), "4d4");
  assert.equal(txt(1, "It takes 1d10 Piercing damage. The Cold damage increases by 1d10 for each spell slot level above 1.", 3), "1d10");
});
t("damage of a chosen type and 'damage equal to' are read, extra damage on weapons is not", () => {
  assert.equal(txt(1, "The target takes 3d8 damage of the chosen type."), "3d8"); assert.equal(txt(5, "It takes 2d6 Acid, Cold, or Fire damage (your choice)."), "2d6");
  assert.equal(txt(2, "It takes Force damage equal to 1d8 plus your spellcasting ability modifier."), "1d8+4");
  assert.equal(roll(1, "The target takes an extra 1d6 damage of the triggering type."), null); assert.equal(roll(2, "It subtracts 1d8 from its damage rolls."), null);
});
t("damage beats healing when a spell has both", () => { const r = roll(7, "It regains Hit Points equal to 4d12 plus your spellcasting ability modifier. Another takes 6d12 Radiant damage."); assert.equal(r.heal, false); assert.equal(rollText(r), "6d12"); });
t("the numbers in the list match the cast", () => {
  const ray = { level: 2, text: "You hurl three fiery rays. Make a ranged spell attack for each ray. It takes 2d6 Fire damage. You create one additional ray for each spell slot level above 2." };
  assert.deepEqual(spellNumberBits(ray, 6, { attackBonus: 7, dc: 15, mod: 4 }), ["+7 ranged spell attack", "2d6 fire, 3 rays"]); assert.deepEqual(scaleRows(ray)[1], ["3rd", "4 x 2d6"]);
});
t("every die is fair", () => { // chi-square, limit far above chance (about 1 in 100,000 runs fails by luck)
  [4, 6, 8, 10, 12, 20].forEach(s => { const N = 60000, c = Array(s + 1).fill(0); for (let i = 0; i < N; i++) c[rollDie(s)]++; const e = N / s, x = c.slice(1).reduce((a, v) => a + (v - e) ** 2 / e, 0), df = s - 1; assert.equal(c[0], 0); assert.ok(x < df + 4.5 * Math.sqrt(2 * df) + 12, `d${s} chi2 ${x.toFixed(1)}`); });
});
console.log(n + " checks passed");
