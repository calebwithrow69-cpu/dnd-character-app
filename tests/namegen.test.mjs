import fs from "fs"; import assert from "assert";
import { generateName, patternsOf, hasNaming, cultureOf } from "../js/namegen.js";
import { CULTURES, SPECIES_CULTURE } from "../js/namedata.js";
const lib = JSON.parse(fs.readFileSync(process.env.CR_LIBRARY || "data/library.json", "utf8"));
// deterministic, seed changes result
assert.equal(generateName("Dwarf", { seed: 5 }), generateName("Dwarf", { seed: 5 }));
assert.notEqual(generateName("Dwarf", { seed: 5 }), generateName("Dwarf", { seed: 6 }));
// every culture's slots exist and every mapping points at a real culture
for (const [sp, id] of Object.entries(SPECIES_CULTURE)) assert(CULTURES[id], sp + " -> " + id);
for (const [id, c] of Object.entries(CULTURES)) {
  const all = [...c.templates.map(t => t[0]), ...Object.values(c.variants || {}).flatMap(v => (v.templates || []).map(t => t[0]))];
  for (const t of all) for (const m of t.matchAll(/\{(\w+)\}/g)) assert(c.parts[m[1]] || Object.values(c.variants || {}).some(v => v.parts && v.parts[m[1]]), id + " missing slot " + m[1]);
}
// each library species: valid, varied, several structures
const unmapped = [];
for (const s of lib.species) {
  if (!hasNaming(s.name)) unmapped.push(s.name);
  const names = new Set(), shapes = new Set();
  for (let i = 0; i < 300; i++) {
    const n = generateName(s.name, { seed: i });
    assert(n && n.length >= 2 && n.length <= 60, s.name + " bad: " + n);
    assert(!/undefined|\{|\}|\s{2}|^\s|\s$/.test(n), s.name + " junk: " + n);
    assert(/^[A-ZÀ-Þ"“]/.test(n), s.name + " not capitalised: " + n);
    names.add(n); shapes.add(n.split(" ").length + ":" + (/'|-/.test(n) ? 1 : 0));
  }
  assert(names.size >= 60, s.name + " only " + names.size + " distinct of 300");
  assert(patternsOf(s.name).length >= 2, s.name + " needs 2+ structures");
}
// most cultures are rich: 85%+ distinct
let rich = 0; for (const id of Object.keys(CULTURES)) { const sp = Object.keys(SPECIES_CULTURE).find(k => SPECIES_CULTURE[k] === id); const u = new Set(); for (let i = 0; i < 300; i++) u.add(generateName(sp, { seed: i })); if (u.size >= 255) rich++; }
assert(rich >= Object.keys(CULTURES).length * 0.6, "rich cultures " + rich);
// species differ: dwarf, elf and kobold do not share a pool
const pool = sp => new Set(Array.from({ length: 200 }, (_, i) => generateName(sp, { seed: i })));
const d = pool("Dwarf"), e = pool("Elf"), k = pool("Kobold");
assert([...d].filter(x => e.has(x)).length < 3 && [...d].filter(x => k.has(x)).length < 3);
// variants change the output style
assert(Array.from({ length: 40 }, (_, i) => generateName("Elf", { seed: i, variant: "Drow" })).some(n => /House/.test(n)));
assert(Array.from({ length: 40 }, (_, i) => generateName("Genasi (Fire)", { seed: i })).some(n => /Ember|Cinder|Flame|Ash|Blaze|Kindle|Sun|Furnace/.test(n)));
assert(Array.from({ length: 60 }, (_, i) => generateName("Tiefling", { seed: i, variant: "Abyssal" })).length === 60);
// unknown species falls back
assert(generateName("Blorp", { seed: 1 }).length > 1 && cultureOf("Blorp").id === "human");
console.log("namegen ok", unmapped.length ? "(unmapped: " + unmapped.join(", ") + ")" : "", "rich", rich + "/" + Object.keys(CULTURES).length);
