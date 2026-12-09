#!/usr/bin/env node
// Feature picks (Armor Model, plans...). CR_LIBRARY=<unlocked library.json> node tests/featpicks.test.mjs
import { readFileSync } from "fs";
import * as fp from "../js/featpicks.js";
import { validateEffect } from "../js/effects.js";
const lib = JSON.parse(readFileSync(process.env.CR_LIBRARY || "data/library.json", "utf8"));
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log("  ok  " + n); } catch (e) { fail++; console.log("  FAIL " + n + ": " + e.message); } };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + " != " + JSON.stringify(b)); };
const mk = (level, sub) => ({ class: "Artificer", level, subclass: sub || "", choices: {}, profs: { armor: [], weapons: [] }, profsText: "Simple weapons", abilities: { int: 16 } });

t("count by level", () => { eq([fp.countAt({ 2: 4, 6: 5 }, 1), fp.countAt({ 2: 4, 6: 5 }, 2), fp.countAt({ 2: 4, 6: 5 }, 9), fp.countAt(3, 1)], [0, 4, 5, 3]); });
t("level 1 has no picks, level 2 has plans", () => { eq(fp.picksOf(lib, mk(1)).length, 0); const p = fp.picksOf(lib, mk(2)); eq(p.length, 1); eq(p[0].n, 4); eq(p[0].options.every(o => o.minLv <= 2), true); });
t("plan tiers unlock by level", () => { const n = l => fp.picksOf(lib, mk(l))[0].options.length; eq([n(2), n(6), n(10), n(14)], [16, 38, 49, 56]); });
t("armor model appears with the subclass at level 3", () => { eq(fp.picksOf(lib, mk(3, "Armorer")).map(p => p.key), ["Magic Item Plans", "Tools of the Trade", "Armor Model"]); eq(fp.pending(lib, mk(3, "Armorer")).map(p => p.key), ["Magic Item Plans", "Armor Model"]); });
t("setPicks keeps legal values, caps the count", () => {
  const c = mk(3, "Armorer"), d = fp.picksOf(lib, c).find(p => p.key === "Armor Model");
  eq(fp.setPicks(c, d, ["Guardian", "Infiltrator", "Nope"]), ["Guardian"]); eq(c.choices["Armor Model"], ["Guardian"]);
});
t("free plans are typed and repeatable", () => {
  const c = mk(2), d = fp.picksOf(lib, c)[0];
  eq(fp.setPicks(c, d, ["Bag of Holding", "Common magic item that isn't a Potion, a Scroll, or cursed: Cloak of Billowing", "Common magic item that isn't a Potion, a Scroll, or cursed: Hat of Wizardry", "Common magic item that isn't a Potion, a Scroll, or cursed:"]).length, 3);
});
t("strange modifications: one at 5, two at 9, more options at 9", () => {
  const a = fp.picksOf(lib, mk(5, "Reanimator")).find(p => p.key === "Strange Modifications"), b = fp.picksOf(lib, mk(9, "Reanimator")).find(p => p.key === "Strange Modifications");
  eq([a.n, a.options.length, b.n, b.options.length], [1, 2, 2, 5]);
});
t("grants: heavy armor, tools, idempotent", () => {
  const c = mk(3, "Armorer"); fp.syncGrants(c, lib); const once = JSON.stringify([c.profs, c.profsText, c.ptText]); fp.syncGrants(c, lib);
  eq(JSON.stringify([c.profs, c.profsText, c.ptText]), once); eq(c.profs.armor, ["heavy"]); eq(c.profsText, "Simple weapons. Tools: Smith's Tools");
  c.choices["Tools of the Trade"] = ["Weaver's Tools"]; fp.syncGrants(c, lib); eq(c.profsText, "Simple weapons. Tools: Smith's Tools, Weaver's Tools");
  c.choices["Tools of the Trade"] = []; fp.syncGrants(c, lib); eq(c.profsText, "Simple weapons. Tools: Smith's Tools");
});
t("every Artificer effect is valid", () => {
  const bad = [];
  const all = [...lib.classes.find(c => c.name === "Artificer").features, ...lib.subclasses.filter(s => s.cls === "Artificer").flatMap(s => s.features)];
  all.forEach(f => (f.effects || []).forEach(e => validateEffect(e).forEach(p => bad.push(f.name + ": " + p))));
  eq(bad, []);
});
t("stat blocks exist", () => { eq(["eldritch-cannon", "steel-defender", "reanimated-companion"].every(id => lib.monsters.some(m => m.id === id && m.abil.length === 6)), true); });
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
