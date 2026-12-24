// Writes what a spell changes on the sheet of the character it is on. Run it on the UNLOCKED rules, then lock them:
//   node tools/apply-spell-effects.mjs [--dry] [data/library.json]
// On a spell:   effects   as in js/effects.js. An effect may also carry
//                 up: n      v grows by n for each slot level above the spell's own     upd: "1d6" (dice, every `every` levels)
//                 at         [[slot level, v], ...]: the value from that slot level on (Magic Weapon)
//                 roll       v is dice rolled once, when the spell is applied (Heroes' Feast)
//               fxpick    { label, options: [{ n, effects }] }: a choice made when it is applied (Protection from Energy)
//               fxtemp    { v, up }: Temporary Hit Points when it is applied
//               fxscope   "hand": attack and damage effects belong to the weapon in hand
//               fxfoe     true: an enemy casts it on you, so casting it yourself does not offer it
// Safe to repeat. Only numbers and names; the rules text is never touched.
import { readFileSync, writeFileSync } from "node:fs";
import { validateEffect } from "../js/effects.js";

const args = process.argv.slice(2), dry = args.includes("--dry"), file = args.find(x => !x.startsWith("--")) || "data/library.json";
const L = JSON.parse(readFileSync(file, "utf8"));
const g = (t, v) => ({ t: "grant." + t, op: "grant", ...(v == null ? {} : { v }) }), res = (...n) => n.map(x => g("resist." + x)), imm = (...n) => n.map(x => g("immune." + x));
const adv = (t, note) => ({ t, op: "adv", ...(note ? { rider: true, note } : {}) }), dis = t => ({ t, op: "dis" }), speed = { ctx: "speed" };
const VS = "Against spells", FIVE = ["Acid", "Cold", "Fire", "Lightning", "Thunder"], BPS = ["Bludgeoning", "Piercing", "Slashing"], hand = { any: [{ attack: "weapon" }, { attack: "unarmed" }] };
const AB = [["Strength", "str"], ["Dexterity", "dex"], ["Intelligence", "int"], ["Wisdom", "wis"], ["Charisma", "cha"]], INVIS = [adv("atk"), adv("init")];
const SKILLS = "Acrobatics, Animal Handling:animal, Arcana, Athletics, Deception, History, Insight, Intimidation, Investigation, Medicine, Nature, Perception, Performance, Persuasion, Religion, Sleight of Hand:sleight, Stealth, Survival".split(", ").map(x => { const [n, k] = x.split(":"); return [n, k || n.toLowerCase()]; });
const type = (label, list, f) => ({ label, options: list.map(n => ({ n, effects: f(n) })) });
const FX = {
  "Longstrider": [{ t: "speed", v: 10 }],
  "Shield of Faith": [{ t: "ac", v: 2 }],
  "Shield": [{ t: "ac", v: 5, note: "Until the start of your next turn" }],
  "Mage Armor": [{ t: "ac.base", op: "max", v: { add: [13, { abil: "dex" }] }, when: { armor: "none" } }],
  "Barkskin": [{ t: "ac.floor", op: "max", v: 17 }],
  "Aid": [{ t: "hp.max", v: 5, up: 5 }],
  "Bless": [{ t: "atk", v: "1d4" }, { t: "save.all", v: "1d4" }],
  "Pass without Trace": [{ t: "skill.stealth", v: 10 }],
  "Divine Favor": [{ t: "dmg", v: "1d4", when: { attack: "weapon" }, note: "Radiant" }],
  "Hunter's Mark": [{ t: "dmg", v: "1d6", rider: true, note: "Force, against the marked target" }],
  "Hex": [{ t: "dmg", v: "1d6", rider: true, note: "Necrotic, against the cursed target" }],
  "Stoneskin": [{ t: "grant.resist.Bludgeoning", op: "grant" }, { t: "grant.resist.Piercing", op: "grant" }, { t: "grant.resist.Slashing", op: "grant" }],
  "Darkvision": [{ t: "grant.sense.Darkvision", op: "grant", v: 150 }],
  "Guidance": { fxpick: { label: "Skill", options: SKILLS.map(([n, k]) => ({ n, effects: [{ t: "skill." + k, v: "1d4" }] })) } },
  "Absorb Elements": { fxpick: type("Triggering damage", FIVE, n => [...res(n), { t: "dmg", v: "1d6", rider: true, once: true, upd: "1d6", dtype: n.toLowerCase(), when: { attack: "melee" }, note: "First melee hit next turn" }]) },
  "Arcane Aegis": { fxtemp: { v: "2d6", upd: "2d6" } },
  "Armor of Agathys": { fxtemp: { v: 5, up: 5 } },
  "Assisted Aim": [{ t: "atk", v: 1, when: { attack: "ranged" } }],
  "Bane": { effects: [{ t: "atk", v: "-1d4" }, { t: "save.all", v: "-1d4" }], fxfoe: true },
  "False Life": { fxtemp: { v: "2d4+4", up: 5 } },
  "Heroism": { effects: imm("Frightened"), fxtemp: { cast: true } },
  "Hungering Blade": { effects: [{ t: "dmg", v: { cast: true }, rider: true, once: true, dtype: "necrotic", when: hand, note: "First hit each turn. You gain as many Temporary Hit Points" }] },
  "Protection from Evil and Good": [adv("save.all", "Against being Charmed, Frightened or possessed by the listed creatures")],
  "Vampiric Claws": [{ t: "unarmed", op: "grant", v: { dice: "1d6", dtype: "slashing", abil: "cast" } }],
  "Alter Self": { fxpick: { label: "Option", options: [{ n: "Aquatic Adaptation", effects: [g("move.swim", speed)] }, { n: "Natural Weapons", effects: [{ t: "unarmed", op: "grant", v: { dice: "1d6", dtype: "slashing", abil: "cast" } }] }] } },
  "Elminster's Elusion": [adv("save.all", VS)],
  "Enhance Ability": { fxpick: { label: "Ability", options: AB.map(([n, k]) => ({ n, effects: [adv("check." + k)] })) } },
  "Feline Grace": [adv("check.dex"), adv("save.dex"), ...imm("Prone")],
  "Fiend Flesh": [...res("Cold", "Fire", "Lightning"), ...imm("Poison")],
  "Invisibility": INVIS,
  "Magic Weapon": { effects: ["atk", "dmg"].map(t => ({ t, v: 1, at: [[3, 2], [6, 3]] })), fxscope: "hand" },
  "Protection from Poison": [...res("Poison"), adv("save.all", "Against the Poisoned condition")],
  "Ray of Enfeeblement": { effects: [dis("check.str"), dis("save.str"), { t: "atk", op: "dis", when: { abil: "str" } }], fxfoe: true },
  "Spider Climb": [g("move.climb", speed)],
  "Warding Bond": [{ t: "ac", v: 1 }, { t: "save.all", v: 1 }, ...res("All damage")],
  "Beacon of Hope": [adv("save.wis")],
  "Cacophonic Shield": res("Thunder"),
  "Conjure Animals": [adv("save.str", "Within 5 feet of the pack")],
  "Elemental Weapon": { effects: [{ t: "atk", v: 1, at: [[5, 2], [7, 3]] }], fxpick: type("Damage type", FIVE, n => [{ t: "dmg", v: "1d4", at: [[5, "2d4"], [7, "3d4"]], dtype: n.toLowerCase() }]), fxscope: "hand" },
  "Fly": [g("move.fly", 60)],
  "Gaseous Form": [...res(...BPS), ...["str", "dex", "con"].map(a => adv("save." + a)), g("move.fly", 10), ...imm("Prone")],
  "Haste": [{ t: "ac", v: 2 }, adv("save.dex"), { t: "speed", v: speed }],
  "Protection from Energy": { fxpick: type("Damage type", FIVE, n => res(n)) },
  "Slow": { effects: [{ t: "speed", v: { mul: [speed, -0.5] } }, { t: "ac", v: -2 }, { t: "save.dex", v: -2 }], fxfoe: true },
  "Sylune's Viper": { effects: [g("move.climb", speed)], fxtemp: { v: 15, up: 5 } },
  "Aura of Purity": [...res("Poison"), adv("save.all", "Against the conditions the spell lists")],
  "Fire Shield": { fxpick: { label: "Shield", options: [{ n: "Warm", effects: res("Cold") }, { n: "Chill", effects: res("Fire") }] } },
  "Fount of Moonlight": [...res("Radiant"), { t: "dmg", v: "2d6", dtype: "radiant", when: { attack: "melee" } }],
  "Freedom of Movement": [g("move.swim", speed)],
  "Greater Invisibility": INVIS,
  "Alustriel's Mooncloak": [{ t: "ac", v: 2, name: "Half Cover" }, { t: "save.dex", v: 2, name: "Half Cover" }, ...res("Cold", "Lightning", "Radiant")],
  "Circle of Power": [adv("save.all", VS)],
  "Songal's Elemental Suffusion": { effects: [g("move.fly", 30)], fxpick: type("Damage type", FIVE, n => res(n)) },
  "Heroes' Feast": [...res("Poison"), ...imm("Frightened", "Poisoned"), { t: "hp.max", v: "2d10", roll: true }],
  "True Seeing": [{ t: "grant.sense.Truesight", op: "grant", v: 120 }],
  "Wind Walk": [g("move.fly", 300), ...imm("Prone"), ...res(...BPS)],
  "Holy Aura": [adv("save.all")],
  "Mind Blank": imm("Psychic", "Charmed"),
  "Foresight": ["atk", "save.all", ...["str", "dex", "con", "int", "wis", "cha"].map(a => "check." + a)].map(t => adv(t)),
};
const KEYS = ["effects", "fxpick", "fxtemp", "fxscope", "fxfoe"], bad = [];
let n = 0, changed = 0;
for (const [name, x] of Object.entries(FX)) {
  const sp = L.spells.find(s => s.name === name), o = Array.isArray(x) ? { effects: x } : x;
  if (!sp) { bad.push("missing spell: " + name); continue; }
  [...(o.effects || []), ...((o.fxpick || {}).options || []).flatMap(p => p.effects)].forEach(e => validateEffect(e).forEach(m => bad.push(`${name}: ${m}`)));
  const was = JSON.stringify(KEYS.map(k => sp[k])); KEYS.forEach(k => { if (o[k] != null) sp[k] = o[k]; else delete sp[k]; });
  if (was !== JSON.stringify(KEYS.map(k => sp[k]))) changed++; n++;
}
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
if (!dry) writeFileSync(file, JSON.stringify(L));
console.log(`${n} spells in the table, ${changed} changed`);
