// Bestiary filters, group building, cautions and marks. ASCII only.
import assert from "node:assert/strict";
import * as bs from "../js/bestiary.js";
import * as dm from "../js/dmmode.js";

let n = 0; const t = (name, f) => { f(); n++; };
const mon = (name, cr, xp, type, speed = "30", extra = {}) => ({ id: name, name, cr, xp, type, size: "Medium", hp: 10, ac: 12, book: "SRD", block: { speed, traits: [], actions: [], ...extra } });
const list = [mon("Wolf", "1/4", 50, "beast", "40"), mon("Bat", "0", 10, "beast", "5, Fly 30"), mon("Archer", "1", 200, "humanoid", "30", { actions: [{ n: "Bow", d: "Ranged Attack Roll: +4" }] }),
  mon("Shark", "1/2", 100, "beast", "5, Swim 40"), mon("Ogre", "2", 450, "giant"), mon("Giant", "9", 5000, "giant")];
const names = (f, marks) => bs.filterBestiary(list, f, marks).map(m => m.name);

t("CR range takes a single CR", () => assert.deepEqual(names({ crMin: "1/4", crMax: "1/4" }), ["Wolf"]));
t("traits", () => { assert.deepEqual(names({ traits: ["fly"] }), ["Bat"]); assert.deepEqual(names({ traits: ["ranged"] }), ["Archer"]); });
t("pins, tags, notes", () => {
  const marks = { Ogre: { pin: true, tags: ["Hill"], note: "toll bridge" } };
  assert.deepEqual(names({ view: "pins" }, marks), ["Ogre"]); assert.deepEqual(names({ tag: "Hill" }, marks), ["Ogre"]); assert.deepEqual(names({ q: "toll" }, marks), ["Ogre"]);
});
t("ability text only when asked", () => { assert.deepEqual(names({ q: "attack roll" }), []); assert.deepEqual(names({ q: "attack roll", deep: true }), ["Archer"]); });
t("sort", () => assert.equal(names({ sort: "cr", desc: true })[0], "Giant"));
t("groups stay within budget, level and headcount", () => {
  const levels = [3, 3, 3, 3];
  for (const diff of ["low", "moderate", "high"]) for (let i = 0; i < 200; i++) {
    const g = bs.buildGroup(list, levels, diff), by = g.map(p => ({ ...list.find(m => m.id === p.id), qty: p.qty }));
    assert.ok(g.length);
    assert.ok(by.reduce((s, m) => s + m.xp * m.qty, 0) <= dm.partyBudget(levels, diff));
    assert.ok(by.every(m => bs.crNum(m.cr) <= 3 && m.name !== "Shark"));
    assert.ok(by.reduce((s, m) => s + m.qty, 0) <= 8);
  }
});
t("cautions", () => assert.deepEqual(bs.cautions([1, 1], [{ cr: "2", qty: 5 }]), ["CR above party level", "Over 2 per player"]));
t("marks: empty entries drop, restore keeps them", () => {
  const d = dm.blank(); dm.editMark(d, "m:ogre", { pin: true }); dm.editMark(d, "m:ogre", { pin: false }); assert.deepEqual(d.marks, {});
  dm.editMark(d, "m:ogre", { tags: ["Hill", "Hill", ""] }); assert.deepEqual(dm.clean(JSON.parse(JSON.stringify(d))).marks["m:ogre"].tags, ["Hill"]);
  const other = dm.blank(); dm.mergeImport(other, d); assert.deepEqual(other.marks["m:ogre"].tags, ["Hill"]);
});
console.log(`bestiary: ${n} checks passed`);
