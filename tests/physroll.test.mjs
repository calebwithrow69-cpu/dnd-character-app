import fs from "fs"; import assert from "assert";
import { rollPhys, applyRoll, heightRange, ageRange, physTyped } from "../js/phys.js";
import { parseSpecies } from "../js/species.js";
const lib = JSON.parse(fs.readFileSync(process.env.CR_LIBRARY || "data/library.json", "utf8"));
const spOf = n => { const s = lib.species.find(x => x.name === n); return { ...parseSpecies(s), desc: s.desc }; };
const base = { name: "Gandork", id: "a", species: "Dwarf", abilities: { str: 10, con: 14 } };
// deterministic
assert.deepEqual(rollPhys(base, spOf("Dwarf"), 0), rollPhys(base, spOf("Dwarf"), 0));
assert.notDeepEqual(rollPhys(base, spOf("Dwarf"), 0), rollPhys(base, spOf("Dwarf"), 1));
// every species stays in its own ranges, across many seeds
for (const s of lib.species) {
  const sp = { ...parseSpecies(s), desc: s.desc }, h = heightRange(sp, "Medium"), a = ageRange(sp);
  for (let i = 0; i < 40; i++) {
    const r = rollPhys({ ...base, name: "n" + i, species: s.name }, sp, i), m = r.height.match(/(\d+) ft (\d+) in/), inch = +m[1] * 12 + +m[2];
    assert(inch >= h.lo - 1 && inch <= h.hi + 1, s.name + " height " + r.height);
    assert(+r.age >= a.adult && +r.age <= a.max, s.name + " age " + r.age);
    assert(/^\d+ lb$/.test(r.weight) && parseInt(r.weight) >= 10, s.name + " weight");
  }
}
// species data is used: Halfling shorter than Goliath; Dwarf age beyond a human lifetime possible
assert(heightRange(spOf("Halfling")).hi <= 36 && heightRange(spOf("Goliath")).lo >= 84);
assert.equal(ageRange(spOf("Dwarf")).max, 350);
// Small chosen picks the small range for a Human
assert(heightRange(spOf("Human"), "Small").hi <= 48 && heightRange(spOf("Human"), "Medium").hi === 84);
// strength raises weight on average
const avg = str => { let t = 0; for (let i = 0; i < 200; i++) t += parseInt(rollPhys({ ...base, name: "x" + i, abilities: { str, con: 10 } }, spOf("Human"), 0).weight); return t / 200; };
assert(avg(18) > avg(8));
// manual values are never overwritten unless asked
const roll = { age: "30", height: "5 ft 0 in", weight: "100 lb" };
assert.deepEqual(applyRoll({ age: "41", height: "", weight: "" }, roll), { age: "41", height: "5 ft 0 in", weight: "100 lb" });
assert.equal(applyRoll({ age: "41" }, roll, true).age, "30");
assert(physTyped({ age: "1" }) && !physTyped({ eyes: "x", age: " " }));
console.log("physroll ok");
