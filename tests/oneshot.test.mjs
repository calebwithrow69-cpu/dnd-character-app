// TEMPORARY, goes with js/views/oneshot.js: the ready-made characters load, keep their favorites, and hide when switched off. Pure Node.
import { readFileSync } from "fs";
import assert from "assert";
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const { normalize, saveCharacter, getCharacter } = await import("../js/store.js");
const { osCard, osFind, osOn } = await import("../js/views/oneshot.js");
const d = JSON.parse(readFileSync("data/oneshot.json", "utf8")), app = { oneshot: d };
assert.equal(d.chars.length, 4);
assert.equal(new Set(d.chars.map(x => x.char.id)).size, 4, "ids are unique");
for (const x of d.chars) {
  const c = normalize(JSON.parse(JSON.stringify(x.char)), null), n = c.name;
  assert.equal(c.level, 6, n); assert.equal(c.hp.cur, c.hp.max, n + " starts at full HP");
  assert.deepEqual(c.hotbar, x.char.hotbar, n + " keeps every favorite");
  Object.values(c.equipment).forEach(id => assert.ok(c.inventory.some(i => i.id === id), n + " wears what it carries"));
  assert.ok(x.role && x.line && x.ease && x.good.length && x.guide.length >= 4, n + " has a guide");
  for (const s of [...x.guide, ...d.basics]) for (const t of s.s) assert.ok((t.match(/\[/g) || []).length === (t.match(/\]/g) || []).length, n + ": " + t);
  saveCharacter(c); assert.equal(getCharacter(c.id).name, n);
}
assert.ok(osOn(app) && osCard(app).includes("osOpen"));
const off = { oneshot: { ...d, on: false } };
assert.ok(!osOn(off) && osCard(off) === "" && osFind(off, d.chars[0].char.id) === null, "off hides everything");
assert.equal(osCard({ oneshot: null }), "", "file missing");
console.log("oneshot: ok");
