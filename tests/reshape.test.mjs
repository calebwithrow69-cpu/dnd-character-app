// Change of CR and merge of two stat blocks. ASCII only.
import assert from "node:assert/strict";
import * as r from "../js/reshape.js";

let n = 0; const t = (name, f) => { f(); n++; };
const ogre = () => ({ id: "ogre", name: "Ogre", size: "Large", type: "giant", ac: 11, hp: 68, hpRoll: "8d10 + 24", speed: "40 ft.", abil: [19, 8, 16, 5, 7, 7], saves: {}, skills: {}, dr: [], dv: [], di: [], ci: [], senses: "Darkvision 60 ft., Passive Perception 8", langs: "Common, Giant", cr: "2", xp: 450, pb: 2, traits: [], bonus: [], reactions: [], legendary: [], actions: [{ n: "Greatclub", d: "Melee Attack Roll: +6, reach 5 ft. Hit: 13 (2d8 + 4) Bludgeoning damage." }] });
const wyrm = () => ({ ...ogre(), id: "w", name: "Wyrm", size: "Huge", cr: "8", pb: 3, ac: 18, hp: 150, hpRoll: "12d12 + 72", speed: "30 ft., Fly 80 ft.", abil: [22, 10, 22, 12, 12, 16], saves: { dex: 3 }, skills: { Perception: 7 }, di: ["fire"], senses: "Blindsight 30 ft., Darkvision 120 ft., Passive Perception 17", langs: "Draconic", actions: [{ n: "Multiattack", d: "The wyrm makes two Rend attacks." }, { n: "Rend", d: "Melee Attack Roll: +9, reach 10 ft. Hit: 17 (2d10 + 6) Slashing damage plus 4 (1d8) Fire damage." }, { n: "Fire Breath", d: "Dexterity Saving Throw: DC 17, each creature in a 30-foot Cone. Failure: 45 (10d8) Fire damage." }] });
const hit = d => Number(/Hit: (\d+)/.exec(d)[1]), atk = d => Number(/Attack Roll: \+(\d+)/.exec(d)[1]);

t("a higher CR raises HP, AC, attack and damage", () => {
  const m = ogre(); r.scaleTo(m, "8");
  assert.equal(m.cr, "8"); assert.equal(m.xp, 3900); assert.equal(m.pb, 3); assert.ok(m.hp > 100 && m.ac > 11);
  assert.equal(m.actions[0].n, "Multiattack"); assert.ok(atk(m.actions[1].d) > 6 && hit(m.actions[1].d) > 13, m.actions[1].d);
});
t("a lower CR reduces them, never below 1", () => {
  const m = wyrm(); r.scaleTo(m, "1/4");
  assert.ok(m.hp < 40 && m.ac < 18 && atk(m.actions[1].d) < 9 && hit(m.actions[1].d) < 8, JSON.stringify(m.actions[1]));
  assert.ok(m.actions[2].d.includes("DC 14")); assert.ok(!/\(0d|- -|NaN/.test(JSON.stringify(m)));
});
t("Hit Dice and HP agree", () => { const m = ogre(); r.scaleTo(m, "5"); const [, c, s, f] = /(\d+)d(\d+) \+ (\d+)/.exec(m.hpRoll); assert.equal(m.hp, Math.floor(c * (+s + 1) / 2 + +f)); });
t("healing follows HP", () => { const k = { atk: 0, mod: 0, dmg: 2, hp: 2 }; assert.equal(r.scaleText("The troll regains 15 Hit Points. Bite: 2 (1d4) damage. Hit: 1 Piercing damage.", k), "The troll regains 30 Hit Points. Bite: 5 (2d4) damage. Hit: 2 Piercing damage."); });
t("the same CR changes nothing", () => { const m = ogre(); assert.equal(r.scaleTo(m, "2"), false); assert.deepEqual(m, ogre()); });
t("average CR", () => { assert.equal(r.averageCr("2", "8"), "5"); assert.equal(r.averageCr("1", "4"), "3"); assert.equal(r.averageCr("0", "1/2"), "1/4"); assert.equal(r.averageCr("30", "30"), "30"); });
t("merge takes the average CR and both sets of parts", () => {
  const a = ogre(), b = wyrm(), m = r.mergeFoes(a, b);
  assert.equal(m.cr, "5"); assert.equal(m.name, "Ogre-Wyrm"); assert.equal(m.size, "Huge"); assert.equal(m.speed, "40 ft., Fly 80 ft.");
  assert.deepEqual(m.actions.map(x => x.n), ["Multiattack", "Greatclub", "Rend", "Fire Breath"]); assert.deepEqual(m.di, ["fire"]);
  assert.ok(/Darkvision 120 ft\./.test(m.senses) && /Blindsight 30 ft\./.test(m.senses)); assert.equal(m.langs, "Common, Giant, Draconic");
  assert.deepEqual(a, ogre()); assert.deepEqual(b, wyrm());
});
t("two parts with one name both stay", () => { const b = ogre(); b.name = "Troll"; b.actions = [{ n: "Greatclub", d: "Other." }]; assert.deepEqual(r.mergeFoes(ogre(), b).actions.map(x => x.n), ["Greatclub", "Greatclub (Troll)"]); });
t("an ability score moves what depends on it", () => {
  const m = wyrm(); r.setAbility(m, 4, 16); assert.equal(m.skills.Perception, 9); assert.ok(/Passive Perception 19/.test(m.senses));
  r.setAbility(m, 1, 14); assert.equal(m.saves.dex, 5); assert.equal(r.setAbility(m, 1, 14), false); r.setAbility(m, 0, 99); assert.equal(m.abil[0], 30);
});
console.log(`reshape: ${n} checks passed`);
