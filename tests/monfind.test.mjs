// Studio finding and name blending (js/monfind.js). Uses made-up stat blocks, so it runs with the rules locked.
import assert from "node:assert/strict";
import { does, findMonsters, findDefault, fuseNames, typesIn } from "../js/monfind.js";

const mon = o => ({ name: "Test", type: "beast", size: "Medium", cr: "1", hp: 27, ac: 13, speed: "30 ft.", traits: [], actions: [], bonus: [], reactions: [], legendary: [], ...o });
const owl = mon({ name: "Owl Thing", cr: "3", speed: "10 ft., Fly 60 ft.", actions: [{ n: "Claw", d: "Melee Attack Roll: +5, reach 5 ft." }] });
const mage = mon({ name: "Hedge Mage", type: "humanoid", cr: "1/2", ac: 16, actions: [{ n: "Spellcasting", d: "" }, { n: "Bolt", d: "Ranged Attack Roll: +4, range 60 ft. The target has the Restrained condition." }] });

assert.deepEqual([...does(owl)].sort(), ["fast", "flies", "melee"]);
assert.deepEqual([...does(mage)].sort(), ["armored", "control", "magic", "ranged"]);
assert.ok(does(mon({ actions: [{ n: "Spear", d: "Melee or Ranged Attack Roll: +3" }] })).has("ranged"));

const rows = [{ m: owl, own: false }, { m: mage, own: true }];
const names = f => findMonsters(rows, { ...findDefault(), ...f }).map(r => r.m.name);
assert.deepEqual(names({}), ["Hedge Mage", "Owl Thing"]);
assert.deepEqual(names({ sort: "crhigh" }), ["Owl Thing", "Hedge Mage"]);
assert.deepEqual(names({ does: ["flies", "melee"] }), ["Owl Thing"]);
assert.deepEqual(names({ does: ["flies", "magic"] }), []);
assert.deepEqual(names({ src: "saved" }), ["Hedge Mage"]);
assert.deepEqual(names({ max: "1" }), ["Hedge Mage"]);
assert.deepEqual(names({ q: "cr 3" }), ["Owl Thing"]);
assert.deepEqual(names({ type: "humanoid" }), ["Hedge Mage"]);
assert.deepEqual(typesIn(rows), ["beast", "humanoid"]);

const blend = (a, b) => fuseNames(a, b).map(x => x.name);
assert.equal(blend("Owlbear", "Troll")[0], "Trollbear");
assert.equal(blend("Goblin Warrior", "Bandit Captain")[0], "Goblin Captain");
assert.deepEqual(blend("Ogre", "Ogre"), []);
assert.ok(blend("Goblin Warrior", "Goblin Boss").every(n => !/Goblin Goblin/.test(n)));
for (const x of fuseNames("Owlbear", "Troll")) assert.equal(x.parts.map(p => p[0]).join(""), x.name);
console.log("monfind: all tests passed");
