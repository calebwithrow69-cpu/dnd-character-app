// The one monster list: gathering the per-campaign lists of 0.5.3 and earlier, and keeping them safe. ASCII only.
import assert from "node:assert/strict";
import * as dm from "../js/dmmode.js";
import { packData } from "../js/dmpack.js";

const device = (seed = {}) => { const m = new Map(Object.entries(seed)); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };
const foe = (id, name, more = {}) => ({ id, name, abil: [16, 12, 14, 8, 10, 10], hp: 30, ac: 16, xp: 200, actions: [{ n: "Greataxe", d: "Melee Attack Roll: +5" }], ...more });
// A device as 0.5.3 left it: three campaigns, each with its own list in its own record.
const rec = (mons, more = {}) => JSON.stringify({ ...dm.blank(), mons, ...more });
const old = () => device({
  "dnd-dm-campaigns-v1": JSON.stringify({ active: "c2", list: [{ id: "main", name: "A", at: 1 }, { id: "c2", name: "B", at: 1 }, { id: "c3", name: "C", at: 1 }] }),
  "dnd-dm-mode-v1": rec([foe("u-1", "Orc"), foe("u-2", "Ogre", { vers: [{ id: "v1", name: "Base", at: 1, m: foe("x", "Ogre") }], folder: "Cave" })]),
  "dnd-dm-mode-v1#c2": rec([foe("u-1", "Orc"), foe("u-3", "Wolf")]),
  "dnd-dm-mode-v1#c3": rec([foe("u-2", "Other Ogre")], { creatures: [{ id: "cr1", name: "Other Ogre", mid: "u-2", hp: 30, ac: 16 }] }),
});
let n = 0; const t = (name, f) => { f(); n++; };
const names = list => list.map(m => m.name).sort();

t("every campaign's monsters end up in one list", () => {
  const s = old(), list = dm.readMons(s);
  assert.deepEqual(names(list), ["Ogre", "Orc", "Other Ogre", "Wolf"]);
  for (const id of ["main", "c2", "c3"]) assert.deepEqual(names(dm.load(s, id).mons), names(list));
});
t("versions and folders come along", () => { const m = dm.readMons(old()).find(x => x.id === "u-2"); assert.equal(m.folder, "Cave"); assert.equal(m.vers.length, 1); });
t("two monsters with one id both stay, and the campaign follows the new id", () => {
  const s = old(), other = dm.readMons(s).find(m => m.name === "Other Ogre"), d = dm.load(s, "c3");
  assert.notEqual(other.id, "u-2"); assert.equal(d.creatures[0].mid, other.id);
});
t("the old lists are not erased, so an older version still shows them", () => {
  const s = old(); dm.readMons(s); dm.save(dm.load(s, "main"), s, "main");
  assert.deepEqual(names(JSON.parse(s.m.get("dnd-dm-mode-v1")).mons), ["Ogre", "Orc"]);
});
t("a deleted monster stays deleted after a restart", () => {
  const s = old(); dm.readMons(s); assert.ok(dm.dropMon("u-3", s));
  const again = device(Object.fromEntries(s.m));
  assert.deepEqual(names(dm.readMons(again)), ["Ogre", "Orc", "Other Ogre"]);
});
t("a monster an older version adds later is taken in on the next start", () => {
  const s = old(); dm.readMons(s);
  const r = JSON.parse(s.m.get("dnd-dm-mode-v1")); r.mons.push(foe("u-9", "Late")); s.m.set("dnd-dm-mode-v1", JSON.stringify(r));
  const again = device(Object.fromEntries(s.m));
  assert.ok(dm.readMons(again).some(m => m.name === "Late"));
});
t("saving an old copy of a campaign does not overwrite the list", () => {
  const s = old(), stale = dm.load(s, "main"); dm.putMons([foe("u-4", "New")], s); dm.save(stale, s, "main");
  assert.ok(dm.readMons(s).some(m => m.name === "New"));
});
t("deleting a campaign keeps its monsters", () => { const s = old(); dm.deleteCampaign("c2", s); assert.ok(dm.readMons(s).some(m => m.name === "Wolf")); });
t("deleting a campaign before the list was ever read keeps them too", () => {
  const s = old(); dm.deleteCampaign("main", s); assert.deepEqual(names(dm.readMons(s)), ["Ogre", "Orc", "Other Ogre", "Wolf"]);
});
t("a full or broken storage says so and keeps the old list", () => {
  const s = old(); dm.readMons(s); const set = s.setItem; s.setItem = () => { throw new Error("full"); };
  assert.equal(dm.putMons([foe("u-4", "New")], s), null); s.setItem = set; assert.equal(dm.readMons(s).length, 4);
});
t("a backup carries the list once and restores it on a new device", () => {
  const s = old(); dm.putMons([foe("u-4", "New")], s);
  const out = JSON.parse(JSON.stringify(dm.exportAll(s))), to = device(); dm.mergeAll(out, to);
  assert.equal(out.reduce((k, c) => k + c.mons.length, 0), 5); assert.deepEqual(names(dm.readMons(to)), names(dm.readMons(s)));
});
t("a backup made by 0.5.3 restores every monster", () => {
  const to = device(); dm.mergeAll([{ id: "main", name: "A", mons: [foe("u-1", "Orc")] }, { id: "c2", name: "B", mons: [foe("u-3", "Wolf")] }], to);
  assert.deepEqual(names(dm.readMons(to)), ["Orc", "Wolf"]);
});
t("a campaign pack puts its monsters in the list", () => { const s = old(), d = packData({ id: "p", name: "P", mons: [foe("pk-1", "Guard")] }); dm.addMons(d.mons, s); assert.ok(dm.readMons(s).some(m => m.name === "Guard")); });

console.log(`monlist: ${n} passed`);
