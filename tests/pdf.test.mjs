#!/usr/bin/env node
// Character sheet PDF: the attack table, picks and training text for the level 6 heroes, and a PDF for every class and subclass at level 20.
//   CR_LIBRARY=<unlocked library.json> node tests/pdf.test.mjs      ASCII only.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
if (!process.env.CR_LIBRARY) { console.error("Set CR_LIBRARY=<unlocked library.json> first."); process.exit(1); }
const L = JSON.parse(readFileSync(process.env.CR_LIBRARY, "utf8")), here = p => new URL("../" + p, import.meta.url);
const store = await import("../js/store.js"), { deriveCharacter } = await import("../js/rules.js"), { setEffectsSource } = await import("../js/effects.js"), P = await import("../js/pdf.js");
const PDFLib = createRequire(import.meta.url)(here("js/vendor/pdf-lib.min.js").pathname);
setEffectsSource(() => ({ feats: L.feats, classes: L.classes, subclasses: L.subclasses, species: L.species, effectsV: L.effectsV || 0 }));
let n = 0; const t = async (name, f) => { await f(); n++; console.log("ok  " + name); };
const heroes = Object.fromEntries(JSON.parse(readFileSync(here("data/oneshot.json"), "utf8")).chars.map(x => [x.char.name, store.normalize(x.char, L)]));
const rows = c => P.attackRows(c, L, deriveCharacter(c)), sub = c => L.subclasses.find(s => s.cls === c.class && s.name === c.subclass), cls = c => L.classes.find(x => x.name === c.class);
const pages = async c => (await PDFLib.PDFDocument.load(await P.buildFullPdf(PDFLib, c, L, null))).getPageCount();

await t("attacks that are not carried weapons are listed", () => {
  const [a] = rows(heroes["Steel Man"]); assert.equal(a.name, "Lightning Launcher"); assert.equal(a.atk, "+7"); assert.equal(a.dmg, "1d6+4 Lightning"); assert.match(a.note, /\+1d6 once a turn/);
  assert.deepEqual(rows(heroes["Spider Boy"]).map(r => r.name).sort(), ["Spider Kick", "Spider Punch", "Unarmed Strike", "Web-Shooter"]);
});
await t("damage that costs a use is left out of the attack", () => assert.ok(!rows(heroes["Captain Canada"]).some(r => /Disarming/.test(r.note))));
await t("damage cantrips are listed with their numbers", () => {
  const c = JSON.parse(JSON.stringify(heroes["Steel Man"])); c.spellcasting.spells.push({ name: "Fire Bolt", prepared: true }, { name: "Acid Splash", prepared: true });
  const r = rows(c), f = r.find(x => x.name === "Fire Bolt"), s = r.find(x => x.name === "Acid Splash"); assert.equal(f.atk, "+7"); assert.match(f.dmg, /^2d10 Fire$/); assert.match(s.atk, /DC 15/); assert.ok(!r.some(x => x.name === "Light"));
});
await t("picks go with their feature", () => {
  const pk = n2 => P.pickLines(heroes[n2], cls(heroes[n2]), sub(heroes[n2]));
  assert.match(pk("Captain Canada").sub.join(), /Maneuvers: Commander's Strike/); assert.match(pk("Steel Man").sub.join(), /Armor Model: Infiltrator/); assert.match(pk("Steel Man").cls.join(), /Magic Item Plans: Armor \+1/);
  assert.deepEqual(pk("The Incredible Bulk").feat.Altered, ["Natural Weapons"]);
});
await t("weapon and tool training are separate", () => { const x = P.training(heroes["Spider Boy"]); assert.match(x.weapons, /Finesse or Light/); assert.ok(!/Tools|armor/i.test(x.weapons)); assert.match(x.tools, /Thieves' Tools/); });
await t("every hero makes a PDF", async () => { for (const c of Object.values(heroes)) assert.ok(await pages(c) >= 4, c.name); });
await t("every subclass at level 20 makes a PDF, in both layouts", async () => {
  const plain = { ...L, sheetTemplate: null };
  for (const s of L.subclasses) {
    const base = heroes["Steel Man"], c = store.normalize({ ...JSON.parse(JSON.stringify(base)), class: s.cls, subclass: s.name, level: 20, choices: {} }, L);
    try { assert.ok(await pages(c) >= 4); await P.buildFullPdf(PDFLib, c, plain, null, false); } catch (e) { throw new Error(s.cls + " / " + s.name + ": " + e.message); }
  }
});
console.log(n + " checks passed");
