// Writes counters, choices, effects and buttons for abilities the text reader cannot work out, onto the UNLOCKED data/library.json.
//   node tools/apply-interactions.mjs [--dry] [path]
// Holds names and numbers only: the text of a choice is copied from the library's own paragraphs. Idempotent.
// Shapes: trackers in tools/apply-trackers.mjs, effects in js/effects.js, `actions` in js/combat.js, `picks` in js/featpicks.js.
import fs from "node:fs";
import { validateEffect } from "../js/effects.js";
const args = process.argv.slice(2), dry = args.includes("--dry"), path = args.find(a => !a.startsWith("--")) || "data/library.json";
const L = JSON.parse(fs.readFileSync(path, "utf8"));
const log = [], bad = [];
const abil = a => ({ abil: a, min: 1 });
const byName = (list, n, k = "name") => list.find(x => x[k] === n);
const put = (f, key, id, items) => { // replace entries of the same name, keep the rest
  const same = new Set(items.map(x => x[id]));
  f[key] = [...(f[key] || []).filter(x => !same.has(x[id])), ...items];
};
const sub = n => { const s = byName(L.subclasses, n); if (!s) bad.push("no subclass " + n); return s; };
// The raw feature that holds a named ability: its own entry, or the text block that has it as a heading.
const feat = (owner, name, lv) => {
  const o = byName(L.classes, owner) || sub(owner); if (!o) return null;
  const f = o.features.find(x => x.name === name) || o.features.find(x => (lv == null || x.lv === lv) && x.text.includes(name));
  if (!f) bad.push(`no ${name} in ${owner}`);
  return f;
};

// ---- counters
const TRACK = [
  ["Purification Domain", "Cleanse with Fire", { add: [{ abil: "wis" }, { prof: true }] }, "short"],
  ["War Domain", "War Priest", abil("wis"), "short"],
  ["Harvest Domain", "Cornucopia", 1, "long"],
  ["Banneret", "Bolstering Presence", abil("cha"), "long"],
  ["Banneret", "Heroic Effort", abil("cha"), "long"],
  ["Bulwark Warrior", "Weather the Storm", 1, "short"],
  ["Nightwatcher", "Ever Vigilant", 1, "long"],
  ["Green Reaper", "Envenomed Attack", abil("wis"), "long", { resetAt: [[11, "short"]] }],
  ["Arachnoid Stalker", "Web spell", 2, "long", { shortRegain: 1, find: "Web" }],
  ["Misfortune Bringer", "Jinx Points", { steps: [[3, 4], [13, 6]] }, "short"],
  ["Scion of the Three", "Bloodthirst", abil("int"), "long"],
  ["Clockwork Sorcery", "Restore Balance", abil("cha"), "long"],
  ["Wild Magic  Sorcery", "Tides of Chaos", 1, "long"],
  ["Divine Sorcery", "Favored by the Gods", abil("cha"), "long"],
  ["Archfey Patron", "Steps of the Fey", abil("cha"), "long"],
  ["Coven Patron", "Hag's Eye", abil("cha"), "long"],
  ["Great Fool Patron", "Killing Joke", abil("cha"), "long", { shortRegain: 1 }],
  ["Bladesinger", "Bladesong", abil("int"), "long"],
  ["Samurai", "Precision", 4, "long", { shortRegain: 1 }]
];
TRACK.forEach(([owner, name, max, reset, x = {}]) => {
  const { find, ...rest } = x, f = feat(owner, find || name); if (!f) return;
  put(f, "trackers", "name", [{ name, max, reset, ...rest }]); log.push(`${owner}: ${name}`);
});

// ---- Battle Master
const SD = "Superiority Dice", DIE = { dice: "1d8", steps: [[10, "1d10"], [18, "1d12"]] };
{
  const f = feat("Battle Master", "Combat Superiority"), opt = feat("Battle Master", "Maneuver Options");
  if (f && opt) {
    const own = n => ({ pick: ["Maneuvers", n] }), on = n => ({ all: [own(n), { toggle: "Battle Master:" + n }] });
    const texts = []; let cur = null; // a maneuver can run over several paragraphs
    opt.text.split(/\n+/).forEach(p => { const m = /^([A-Z][A-Za-z'\u2019 ]{2,28})\. (.+)$/s.exec(p.trim()); if (m && !/^Roll the/.test(m[1])) { cur = { v: m[1].replace(/\u2019/g, "'"), text: m[2] }; texts.push(cur); } else if (cur && p.trim()) cur.text += "\n\n" + p.trim(); });
    put(f, "picks", "key", [{ key: "Maneuvers", label: "Maneuvers", n: { 3: 3, 7: 5, 10: 7, 15: 9 }, change: "Change one each time you learn new ones", options: texts }]);
    put(f, "trackers", "name", [{ name: SD, max: { steps: [[3, 4], [7, 5], [15, 6]] }, reset: "short" }]);
    f.noUse = true; opt.noUse = true;
    const hit = ["Disarming Attack", "Distracting Strike", "Goading Attack", "Maneuvering Attack", "Menacing Attack", "Pushing Attack", "Trip Attack"];
    put(f, "effects", "name", [
      ...hit.map(n => ({ t: "dmg", v: DIE, rider: true, res: SD, name: n, when: own(n) })),
      { t: "atk", v: DIE, rider: true, res: SD, name: "Precision Attack", note: "After a miss.", when: own("Precision Attack") },
      { t: "atk", op: "adv", name: "Feinting Attack", when: on("Feinting Attack") },
      { t: "dmg", v: DIE, rider: true, once: true, name: "Feinting Attack", when: on("Feinting Attack") },
      { t: "dmg", v: DIE, rider: true, once: true, name: "Lunging Attack", note: "Melee, after moving 5 ft in a straight line.", when: { all: [on("Lunging Attack"), { attack: "melee" }] } }
    ]);
    const roll = (name, cost, label, x = {}) => ({ name, cost, dice: DIE, label, res: SD, when: own(name), ...x });
    put(f, "actions", "name", [
      roll("Ambush", "Other", "Add to the roll"), roll("Commanding Presence", "Other", "Add to the roll"), roll("Tactical Assessment", "Other", "Add to the roll"),
      roll("Bait and Switch", "Other", "AC bonus", { fx: { t: "ac" } }), roll("Evasive Footwork", "Bonus", "AC bonus", { fx: { t: "ac" } }),
      roll("Commander's Strike", "Other", "Extra damage", { swing: true }), roll("Sweeping Attack", "Other", "Damage", { type: "same as the attack" }),
      roll("Rally", "Bonus", "Temporary HP", { flat: { half: { lvl: true } } }),
      roll("Parry", "Reaction", "Damage reduced", { mod: ["str", "dex"], type: "damage reduced" }),
      { name: "Riposte", cost: "Reaction", res: SD, strikes: 1, with: "melee", plus: DIE, when: own("Riposte") },
      { name: "Feinting Attack", cost: "Bonus", res: SD, on: 1, next: true, when: own("Feinting Attack") },
      { name: "Lunging Attack", cost: "Bonus", res: SD, std: ["dash"], on: 1, when: own("Lunging Attack") }
    ]);
    log.push("Battle Master: maneuvers " + texts.length);
  }
}

// ---- Monk's Focus
{
  const f = feat("Monk", "Monk's Focus");
  if (f) {
    f.noUse = true;
    put(f, "actions", "name", [
      { name: "Flurry of Blows", cost: "Bonus", res: "Focus Points", strikes: { steps: [[2, 2], [10, 3]] }, with: "unarmed" },
      { name: "Patient Defense", cost: "Bonus", std: ["disengage"] },
      { name: "Patient Defense: Focus", of: "Patient Defense", cost: "Bonus", res: "Focus Points", apply: ["disengage", "dodge"], temp: { dice: { dice: "0", steps: [[10, "2d8"], [11, "2d10"], [17, "2d12"]] } } },
      { name: "Step of the Wind", cost: "Bonus", std: ["dash"] },
      { name: "Step of the Wind: Focus", of: "Step of the Wind", cost: "Bonus", res: "Focus Points", apply: ["disengage", "dash"] }
    ]);
    log.push("Monk: Focus actions");
  }
}

// ---- Path of the Experiment and Path of the Wild Heart: what each Rage choice does
{
  const v = feat("Path of the Experiment", "Volatile Serum"), a = feat("Path of the Experiment", "Augmentation Compounds"), w = feat("Path of the Wild Heart", "Rage of the Wilds");
  const RAGE = { steps: [[1, 2], [9, 3], [16, 4]] }, is = (f, n) => ({ toggle: `${f}:${n}` });
  if (v) {
    put(v, "effects", "name", [{ t: "atk", v: RAGE, rider: true, once: true, allAttacks: true, name: "Monstrosity", note: "After a miss with a Strength attack.", when: { all: [is("Volatile Serum", "Monstrosity"), { abil: "str" }] } }]);
    put(v, "actions", "name", [{ name: "Reconstruction", cost: "Other", heal: { hd: 1, abil: "con", over: true }, when: is("Volatile Serum", "Reconstruction") }]);
  }
  if (a) put(a, "actions", "name", [{ name: "Corrosive Expulsion", cost: "Other", swing: true, dice: { dice: "2d8", steps: [[9, "3d8"], [16, "4d8"]] }, type: "acid", save: "Dexterity", dcAbil: "con", half: true, when: is("Augmentation Compounds", "Corrosive Expulsion") }]);
  if (w) put(w, "effects", "t", ["Acid", "Cold", "Fire", "Lightning", "Poison", "Thunder"].map(t => ({ t: "grant.resist." + t, op: "grant", name: "Bear", when: is("Rage of the Wilds", "Bear") })));
  if (w) put(w, "actions", "name", [{ name: "Eagle", cost: "Bonus", apply: ["disengage", "dash"], when: is("Rage of the Wilds", "Eagle") }]);
  log.push("Rage choices");
}

// ---- Samurai: Precision is free with an attack; Armorer: each model's own button
{
  const s = feat("Samurai", "Fighting Spirit", 3);
  if (s) {
    put(s, "actions", "name", [{ name: "Precision", cost: "Other", res: "Precision", on: 1, temp: { dice: "", times: 0.5, per: "level", abil: "wis" } }]);
    put(s, "effects", "name", [{ t: "atk", op: "adv", name: "Precision", when: { toggle: "Samurai:Precision" } }]);
  }
  const m = feat("Armorer", "Armor Model");
  if (m) {
    m.noUse = true;
    put(m, "actions", "name", [
      { name: "Giant Stature", cost: "Bonus", res: "Giant Stature", on: 10, when: { pick: ["Armor Model", "Dreadnaught"] } },
      { name: "Defensive Field", cost: "Bonus", temp: { dice: "", times: 1, per: "level", abil: "" }, when: { pick: ["Armor Model", "Guardian"] } }
    ]);
    m.trackers = (m.trackers || []).map(t => t.name === "Giant Stature" ? { ...t, when: { pick: ["Armor Model", "Dreadnaught"] } } : t);
    put(m, "effects", "name", [{ t: "dmg", v: "1d6", rider: true, once: true, name: "Launcher, extra bolt", note: "Once per turn. Lightning damage.", allAttacks: true, dtype: "lightning", when: { via: "Lightning Launcher" } }, ]);
  }
  log.push("Samurai, Armorer");
}

// ---- feats
{
  const h = byName(L.feats, "Hulking Figure");
  if (h) {
    const old = (h.effects || []).filter(e => e.name !== "Hulking Figure");
    h.effects = [...old, { t: "dmg", v: "1d4", rider: true, once: true, allAttacks: true, name: "Hulking Figure", note: "Once per turn, Unarmed Strike. Bludgeoning damage.", when: { wield: "unarmed" } },
      ...["intimidation", "performance", "persuasion"].map(k => ({ t: "skill." + k, v: { abil: "str" }, name: "Hulking Figure" }))];
    log.push("Hulking Figure");
  }
}

// ---- healing potions: the standard dice (Caleb, 2026-12-23). Drinking one as an Action for its maximum is now a
// setting (Experimental > Full potions), so the item text no longer states it as the rule.
[["Potion of Healing", "2d4+2", "2d6+4", /As a Utilize action, you can drink this potion, restoring \d+ hit points\. Alternatively, you/, "You"],
  ["Potion of Greater Healing", "4d4+4", "3d10+6"], ["Potion of Superior Healing", "8d4+8", "5d12+12"], ["Potion of Ultimate Healing", "10d4+20", "1d100+50"]
].forEach(([n, dice, was, cut = / When used as an action, it restores \d+ Hitpoints\./, put = ""]) => {
  const p = byName(L.items, n); if (!p) { bad.push("no " + n); return; }
  p.text = p.text.replace(cut, put).replace(was, dice);
  if (!p.text.includes(dice) || p.text.includes(was) || cut.test(p.text)) bad.push("text of " + n);
  log.push(n);
});

[...L.classes, ...L.subclasses].forEach(o => o.features.forEach(f => (f.effects || []).forEach(e => validateEffect(e).forEach(x => bad.push(`${o.name} ${f.name} ${e.name}: ${x}`)))));
console.log(log.join("\n"));
if (bad.length) { console.log("PROBLEMS\n" + bad.join("\n")); process.exit(1); }
if (!dry) fs.writeFileSync(path, JSON.stringify(L));
