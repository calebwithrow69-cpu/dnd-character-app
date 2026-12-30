// Studio versions, changed lines, hand-set numbers, and versions in saves and backups. ASCII only.
import assert from "node:assert/strict";
import * as v from "../js/monver.js";
import * as dm from "../js/dmmode.js";
import { setNumber } from "../js/foegen.js";

let n = 0; const t = (name, f) => { f(); n++; };
const foe = () => dm.cleanMon({ id: "u-1", name: "Orc", abil: [16, 12, 14, 8, 10, 10], hp: 30, ac: 16, xp: 200, hpRoll: "4d8 + 8", actions: [{ n: "Greataxe", d: "Melee Attack Roll: +5" }] });

t("a version holds a copy, not a link", () => { const m = foe(), a = v.addVersion(m, "Base", 1); m.actions[0].n = "Club"; assert.equal(a.m.actions[0].n, "Greataxe"); assert.ok(!("vers" in a.m) && !("id" in a.m)); });
t("blank names are numbered", () => { const m = foe(); assert.equal(v.addVersion(m, " ", 1).name, "Version 1"); assert.equal(v.addVersion(m, "", 2).name, "Version 2"); });
t("a full list takes no more and removes nothing", () => { const m = foe(); for (let i = 0; i < v.MAX_VERS; i++) v.addVersion(m, "v" + i, i); assert.equal(v.addVersion(m, "extra", 99), null); assert.equal(m.vers.length, v.MAX_VERS); });
t("load keeps the unsaved state first", () => {
  const m = foe(), a = v.addVersion(m, "Base", 1); m.hp = 55; assert.ok(v.loadVersion(m, a.id, 2)); assert.equal(m.hp, 30);
  assert.equal(m.vers[0].name, "Before load"); assert.equal(m.vers[0].m.hp, 55); assert.ok(v.loadVersion(m, m.vers[0].id, 3)); assert.equal(m.hp, 55); assert.equal(m.vers.length, 2);
  assert.ok(!v.loadVersion(m, m.vers[0].id, 4));
});
t("delete and bring back", () => { const m = foe(), a = v.addVersion(m, "A", 1), r = v.removeVersion(m, a.id); assert.equal(m.vers.length, 0); assert.ok(v.restoreVersion(m, r)); assert.equal(m.vers[0].name, "A"); });
t("versions stay through save, backup and import", () => {
  const m = foe(); v.addVersion(m, "Base", 5); m.hp = 40; v.loadVersion(m, m.vers[0].id, 6);
  const d = dm.blank(); d.mons = [m];
  const back = dm.clean(JSON.parse(JSON.stringify(d))).mons[0];
  assert.deepEqual(back.vers.map(x => [x.name, x.m.hp, !!x.auto]), [["Before load", 40, true], ["Base", 30, false]]);
  const into = dm.blank(); dm.mergeImport(into, JSON.parse(JSON.stringify(d))); assert.equal(into.mons[0].vers.length, 2);
});
t("an old saved enemy has no versions field", () => assert.ok(!("vers" in foe())));
t("an edited copy of a stat block does not take versions", () => { const m = foe(); v.addVersion(m, "A", 1); assert.ok(!("vers" in dm.customFrom(m, { name: "Orc 2", hp: 30, ac: 16, bonus: 1 }, 0, 0))); });
t("hand-set HP drops the written dice; values are limited", () => { const m = foe(); setNumber(m, "hp", 45); assert.equal(m.hp, 45); assert.equal(m.hpRoll, ""); setNumber(m, "ac", 99); assert.equal(m.ac, 40); assert.equal(setNumber(m, "ac", 40), false); });
t("changed lines are marked", () => {
  const block = (name, hp, extra = "") => `<article><header><h2>${name}</h2></header><p class="sbl"><b>AC</b> 16</p><p class="sbl"><b>HP</b> ${hp}</p><p class="sbe"><b>Axe.</b> Hit</p>${extra}</article>`;
  const out = v.markLines(block("Orc", 40), block("Orc", 30), block("Orc", 35));
  assert.ok(out.includes('<p class="sbl st-changed st-fresh"><b>HP</b> 40')); assert.ok(out.includes('<p class="sbl"><b>AC</b>')); assert.ok(out.includes("<h2>Orc</h2>"));
  assert.ok(v.markLines(block("Gruk", 30), block("Orc", 30), "").includes('<h2 class="st-changed">Gruk'));
  assert.equal(v.markLines(block("Orc", 30), "", ""), block("Orc", 30));
});
t("saved stat block text keeps its lines", () => assert.equal(dm.cleanMon({ ...foe(), actions: [{ n: "Spellcasting", d: "At Will: Light\n1/Day: Sleep\u0007" }] }).actions[0].d, "At Will: Light\n1/Day: Sleep"));
console.log(`monver: ${n} checks passed`);
