// Writes the always-on traits of each species (senses, resistances, movement, saves with Advantage, natural armor) as
// effects, so the sheet, the dice and the PDF show them. Run it on the unlocked rules, then lock them:
//   node tools/apply-species-effects.mjs [--dry] [data/library.json]
// Safe to repeat: the effects it writes carry `trait: true` and are replaced; everything else on a species stays.
import fs from "fs";
import { validateEffect } from "../js/effects.js";

const args = process.argv.slice(2), dry = args.includes("--dry"), file = args.find(a => !a.startsWith("--")) || "data/library.json";
const grant = (t, v) => ({ t: "grant." + t, op: "grant", ...(v == null ? {} : { v }) });
const dark = n => grant("sense.Darkvision", n), res = n => grant("resist." + n), move = (k, v) => grant("move." + k, v || { ctx: "speed" });
const saves = (note, t = "save.all") => ({ t, op: "adv", rider: true, note }), adv = t => ({ t, op: "adv" });
const CH = saves("Against being Charmed"), PO = saves("Against the Poisoned condition"), FR = saves("Against being Frightened"), SP = saves("Against spells"), GR = ["skill.athletics", "skill.acrobatics"].map(t => saves("To end the Grappled condition", t));
const when = (sp, label, opt, ...e) => e.map(x => ({ ...x, when: { pick: [`${sp}: ${label}`, opt] } }));
const hide = (n, ab = "dex") => ({ t: "ac.base", op: "max", v: { add: [n, { abil: ab }] }, when: { armor: "none" } });
const DRAGON = { Black: "Acid", Blue: "Lightning", Brass: "Fire", Bronze: "Lightning", Copper: "Acid", Gold: "Fire", Green: "Poison", Red: "Fire", Silver: "Cold", White: "Cold" };

const S = {
  "Aasimar": [res("Necrotic"), res("Radiant"), dark(60)],
  "Ardling": [...when("Ardling", "Animal Ancestry", "Climber", move("climb")), ...when("Ardling", "Animal Ancestry", "Swimmer", move("swim"), res("Cold"))],
  "Bugbear": [dark(60), CH],
  "Bullywug": [{ t: "init", v: { prof: true } }],
  "Deepborn": [dark(60), move("swim")],
  "Dhampir": [dark(60), move("climb"), res("Necrotic")],
  "Dragonborn": [dark(60), ...Object.entries(DRAGON).flatMap(([k, d]) => when("Dragonborn", "Draconic Ancestry", k, res(d)))],
  "Dryad": GR,
  "Duergar": [dark(120), res("Poison"), PO, saves("Against being Charmed or Stunned")],
  "Dwarf": [dark(120), res("Poison"), PO],
  "Eladrin": [dark(60), CH],
  "Elf": [dark(60), CH, ...when("Elf", "Elven Lineage", "Drow", dark(120)), ...when("Elf", "Elven Lineage", "Sea Elf", move("swim")), ...when("Elf", "Elven Lineage", "Snow Elf", res("Cold"))],
  "Genasi (Air)": [dark(60), res("Lightning")],
  "Genasi (Earth)": [dark(60)],
  "Genasi (Fire)": [dark(60), res("Fire")],
  "Genasi (Water)": [dark(60), res("Acid"), move("swim")],
  "Githyanki": [res("Psychic")],
  "Githzerai": [res("Psychic"), saves("Against being Charmed or Frightened")],
  "Gnome": [dark(60), adv("save.int"), adv("save.wis"), adv("save.cha")],
  "Goblin": [dark(60), CH],
  "Goliath": GR,
  "Half-Troll": [dark(60), ...GR],
  "Halfling": [FR],
  "Hobgoblin": [dark(60), CH],
  "Kalashtar": [adv("save.wis"), adv("save.cha"), res("Psychic")],
  "Kobold": [dark(60), ...when("Kobold", "Kobold Legacy", "Defiance", FR)],
  "Leonin": [dark(60)],
  "Lizardfolk": [move("swim"), hide(13)],
  "Locathah": [move("swim", 30), hide(12), saves("Against being Charmed, Frightened, Paralyzed, Poisoned, Stunned or put to sleep")],
  "Minotaur": [saves("To navigate or track", "skill.survival")],
  "Orc": [dark(120)],
  "Ratfolk": [dark(60), move("climb"), PO],
  "Satyr": [SP],
  "Shadar-Kai": [dark(60), CH, res("Necrotic")],
  "Shifter": [dark(60)],
  "Simian": [move("climb")],
  "Tabaxi": [dark(60), move("climb")],
  "Tiefling": [dark(60), ...when("Tiefling", "Fiendish Legacy", "Abyssal", res("Poison")), ...when("Tiefling", "Fiendish Legacy", "Chthonic", res("Necrotic")), ...when("Tiefling", "Fiendish Legacy", "Infernal", res("Fire"))],
  "Tiradhel": [dark(60), CH],
  "Yuan-Ti": [dark(60), SP, res("Poison")]
};

const L = JSON.parse(fs.readFileSync(file, "utf8")), bad = []; let changed = 0;
for (const n of Object.keys(S)) if (!L.species.some(s => s.name === n)) bad.push("no species called " + n);
for (const sp of L.species) {
  const was = JSON.stringify(sp.effects || []), keep = (sp.effects || []).filter(e => !e.trait), mine = (S[sp.name] || []).map(e => ({ ...e, trait: true }));
  mine.forEach(e => validateEffect(e).forEach(m => bad.push(`${sp.name}: ${m}`)));
  // Checked against the text: a number or damage type written here has to be in the species' own traits.
  mine.forEach(e => { const w = (/^grant\.resist\.(.+)$/.exec(e.t) || [])[1]; if (w && !new RegExp(w, "i").test(sp.traits)) bad.push(`${sp.name}: ${w} is not in its text`); if (e.t === "grant.sense.Darkvision" && !new RegExp(`\\b${e.v} feet`).test(sp.traits)) bad.push(`${sp.name}: ${e.v} feet is not in its text`); });
  const list = [...keep, ...mine]; if (list.length) sp.effects = list; else delete sp.effects;
  if (JSON.stringify(sp.effects || []) !== was) changed++;
}
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`${changed} species changed, ${Object.keys(S).length} with always-on traits`);
if (!dry) fs.writeFileSync(file, JSON.stringify(L));
