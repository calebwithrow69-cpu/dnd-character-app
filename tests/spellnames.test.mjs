import { readFileSync } from "node:fs";
import { SPELL_RENAMES, spellName } from "../js/spellnames.js";
import { findByName } from "../js/data.js";
import { findSpellName } from "../js/subclassspells.js";
import { normalize } from "../js/store.js";
import { matCost } from "../js/spellinfo.js";
const lib = JSON.parse(readFileSync(process.env.CR_LIBRARY || "data/library.json", "utf8"));
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log("FAIL", m); } };
for (const [o, n] of Object.entries(SPELL_RENAMES)) {
  ok(lib.spells.some(s => s.name === n), "library has " + n);
  ok(!lib.spells.some(s => s.name === o), "library dropped " + o);
  ok(findByName(lib.spells, o)?.name === n, "findByName old " + o);
  ok(findSpellName(lib, o) === n, "subclass table old " + o);
}
const c = normalize({ name: "T", level: 5, class: "Wizard", abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, spellcasting: { spells: [{ name: "Tiny Hut", prepared: true }] }, hotbar: [{ kind: "spell", name: "Tiny Hut" }], prepBase: ["Tiny Hut"], concentration: "Tiny Hut" }, lib);
ok(c.spellcasting.spells[0].name === "Leomund's Tiny Hut", "saved spell");
ok(c.hotbar.length === 1 && c.hotbar[0].name === "Leomund's Tiny Hut", "hotbar");
ok(c.prepBase[0] === "Leomund's Tiny Hut" && c.concentration === "Leomund's Tiny Hut", "prep + concentration");
for (const s of lib.spells.filter(s => /components worth/.test(s.comp))) ok(matCost(s)?.gp === s.level * 5, "price " + s.name);
ok(spellName("Fireball") === "Fireball", "unrelated untouched");
console.log(bad ? bad + " failed" : "spellnames ok"); process.exit(bad ? 1 : 0);
