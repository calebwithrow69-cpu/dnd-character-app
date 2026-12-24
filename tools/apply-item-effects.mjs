// Writes what each magic item DOES (numbers, charges, spells it casts, whether it needs attunement) onto the rules items.
// Format: the top of js/magic.js. Run it on the unlocked rules, then lock them:
//   node tools/apply-item-effects.mjs [--dry] [data/library.json]
// Safe to repeat: every key below is written fresh each time. Item text is never touched. The numbers and the attunement
// list were read from the items' text and checked against the SRD 5.2 (CC-BY-4.0), entry by entry.
import fs from "fs";
import { validateEffect } from "../js/effects.js";

const args = process.argv.slice(2), dry = args.includes("--dry"), file = args.find(a => !a.startsWith("--")) || "data/library.json";
const KEYS = ["effects", "trackers", "attune", "plus", "slot", "on", "weapon", "uses", "casts", "picks", "drink", "trained"];

// ---- short words for the table below ----
const add = (t, v, x) => ({ t, v, ...x }), adv = (t, note) => ({ t, op: "adv", ...(note ? { rider: true, note } : {}) }), dis = t => ({ t, op: "dis" });
const grant = (t, v) => ({ t: "grant." + t, op: "grant", ...(v == null ? {} : { v }) });
const res = (...n) => n.map(x => grant("resist." + x)), imm = (...n) => n.map(x => grant("immune." + x)), vuln = (...n) => n.map(x => grant("vuln." + x));
const move = (k, v) => grant("move." + k, v === "speed" ? { ctx: "speed" } : v), sense = (n, v, x) => ({ ...grant("sense." + n, v), ...x }), lang = n => grant("language." + n);
const atLeast = (ab, v) => ({ t: "abil." + ab, op: "max", v }), raise = (ab, cap = 20) => ({ t: "abil." + ab, v: 2, cap });
const extra = (v, note, x) => ({ t: "dmg", v, rider: true, note, ...x }), always = (v, dtype, x) => ({ t: "dmg", v, ...(dtype ? { dtype } : {}), ...x });
const ac = (n, x) => add("ac", n, x), saves = n => add("save.all", n), VS = "Against spells", POIS = "Against the Poisoned condition";
const count = (name, max, regain, x) => ({ name, max, reset: "long", ...(regain ? { regain } : {}), ...x }), wand = (name, max = 7, regain = "1d6+1") => count(name, max, regain, { brk: true });
const gone = (name, max, note) => ({ name, max, reset: "none", ...(note ? { note } : {}) }), daily = name => count(name, 1);
const save = (ab, dc, x) => ({ save: ab, dc, ...x });
const SIX = ["str", "dex", "con", "int", "wis", "cha"], INVIS = [adv("atk"), adv("init")]; // Invisible: the parts that are yours to roll
const TEN = ["Acid", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Poison", "Psychic", "Radiant", "Thunder"], BPS = ["Bludgeoning", "Piercing", "Slashing"];
const resPick = { label: "Damage type", options: TEN.map(n => ({ n, effects: res(n) })) };
const giants = [["Hill", 21], ["Frost or stone", 23], ["Fire", 25], ["Cloud", 27], ["Storm", 29]];
const at = (list, x) => list.map(([s, ch, y]) => ({ s, ...(ch ? { ch } : {}), ...x, ...y }));
const BLESS = [{ t: "atk", v: "1d4" }, { t: "save.all", v: "1d4" }], STR = [["check.str"], ["save.str"]];
const inHand = { any: [{ attack: "weapon" }, { attack: "unarmed" }] };

const ATTUNE = `Amulet of Health; Amulet of Proof against Detection and Location; Amulet of the Planes; Animated Shield; Armor of Invulnerability; Armor of
  Resistance; Armor of Vulnerability; Arrow-Catching Shield; Belt of Dwarvenkind; Belt of Giant Strength; Berserker Axe; Boots of Levitation; Boots of
  Speed; Boots of Striding and Springing; Boots of the Winterlands; Bracers of Archery; Bracers of Defense; Brooch of Shielding; Broom of Flying; Candle
  of Invocation; Cloak of Arachnida; Cloak of Displacement; Cloak of Elvenkind; Cloak of Protection; Cloak of the Bat; Cloak of the Manta Ray; Crystal
  Ball; Crystal Ball of Mind Reading; Crystal Ball of Telepathy; Crystal Ball of True Seeing; Cube of Force; Dancing Sword; Defender; Demon Armor;
  Dragon Orb; Dragon Scale Mail; Dwarven Thrower; Eyes of Charming; Flame Tongue; Frost Brand; Gauntlets of Ogre Power; Gem of Seeing; Gloves of Missile
  Snaring; Gloves of Swimming and Climbing; Hammer of Thunderbolts; Hat of Disguise; Headband of Intellect; Helm of Brilliance; Helm of Telepathy; Helm
  of Teleportation; Holy Avenger; Instant Fortress; Ioun Stone; Luck Blade; Mace of Disruption; Mace of Terror; Mantle of Spell Resistance; Medallion of
  Thoughts; Necklace of Adaptation; Necklace of Prayer Beads; Nine Lives Stealer; Oathbow; Pearl of Power; Periapt of Health; Periapt of Proof against
  Poison; Periapt of Wound Closure; Pipes of the Sewers; Plate Armor of Etherealness; Ring of Djinni Summoning; Ring of Elemental Command; Ring of
  Evasion; Ring of Feather Falling; Ring of Free Action; Ring of Invisibility; Ring of Jumping; Ring of Mind Shielding; Ring of Protection; Ring of
  Regeneration; Ring of Shooting Stars; Ring of Spell Storing; Ring of Spell Turning; Ring of Telekinesis; Ring of the Ram; Ring of Warmth; Ring of
  X-ray Vision; Robe of Eyes; Robe of Scintillating Colors; Robe of Stars; Robe of the Archmagi; Rod of Absorption; Rod of Alertness; Rod of Lordly
  Might; Rod of Rulership; Scarab of Protection; Scimitar of Speed; Shield of Missile Attraction; Slippers of Spider Climbing; Spellguard Shield; Staff
  of Charming; Staff of Fire; Staff of Frost; Staff of Healing; Staff of Power; Staff of Striking; Staff of Swarming Insects; Staff of the Magi; Staff
  of the Python; Staff of the Woodlands; Staff of Thunder and Lightning; Staff of Withering; Stone of Good Luck (Luckstone); Sun Blade; Sword of Life
  Stealing; Sword of Sharpness; Sword of Wounding; Talisman of Pure Good; Talisman of the Sphere; Talisman of Ultimate Evil; Trident of Fish Command;
  Vorpal Sword; Wand of Binding; Wand of Enemy Detection; Wand of Fear; Wand of Fireballs; Wand of Lightning Bolts; Wand of Paralysis; Wand of
  Polymorph; Wand of the War Mage +1; Wand of the War Mage +2; Wand of the War Mage +3; Wand of Web; Wand of Wonder; Weapon of Warning; Winged Boots;
  Wings of Flying`.split(/;\s*/).map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);

const I = {
  "Amulet of Health": { effects: [atLeast("con", 19)] },
  "Amulet of the Planes": { casts: [{ s: "Plane Shift", note: "First a DC 15 Intelligence (Arcana) check" }] },
  "Armor of Invulnerability": { effects: res(...BPS), trackers: [daily("Armor of Invulnerability")], uses: [{ n: "Immunity", c: "Action", ch: 1, fx: imm(...BPS), mins: 10 }] },
  "Armor of Resistance": { picks: resPick },
  "Armor of Vulnerability": { picks: { label: "Resistance", options: BPS.map(n => ({ n, effects: [...res(n), ...vuln(...BPS.filter(x => x !== n))] })) } },
  "Bead of Force": { drink: true, uses: [{ n: "Throw", c: "Action", roll: save("Dex", 15, { dice: "5d4", type: "Force" }) }] },
  "Belt of Dwarvenkind": { effects: [raise("con"), lang("Dwarvish"), adv("skill.persuasion", "With dwarves and duergar"), ...[sense("Darkvision", 60), ...res("Poison"), adv("save.all", POIS)].map(e => ({ ...e, when: { not: { species: "Dwarf" } } }))] },
  "Belt of Giant Strength": { picks: { label: "Giant", options: giants.map(([n, v]) => ({ n, effects: [atLeast("str", v)] })) } },
  "Berserker Axe": { plus: 1, effects: [add("hp.max", { perLevel: 1 })] },
  "Boots of Elvenkind": { effects: [adv("skill.stealth")] },
  "Boots of Levitation": { casts: at([["Levitate"]]) },
  "Boots of Speed": { trackers: [daily("Boots of Speed")], uses: [{ n: "Click heels", c: "Bonus", ch: 1, fx: [add("speed", { ctx: "speed" })], mins: 10 }] },
  "Boots of Striding and Springing": { effects: [{ t: "speed", op: "max", v: 30 }] },
  "Boots of the Winterlands": { effects: res("Cold") },
  "Bowl of Commanding Water Elementals": { trackers: [daily("Bowl: Water Elemental")], uses: [{ n: "Summon Water Elemental", c: "Action", ch: 1 }] },
  "Bracers of Archery": { effects: [{ t: "dmg", v: 2, allAttacks: true, when: { base: ["Longbow", "Shortbow"] } }, grant("prof.weapon.Longbow"), grant("prof.weapon.Shortbow")] },
  "Bracers of Defense": { effects: [ac(2, { when: "unarmoredNoShield" })] },
  "Brazier of Commanding Fire Elementals": { trackers: [daily("Brazier: Fire Elemental")], uses: [{ n: "Summon Fire Elemental", c: "Action", ch: 1 }] },
  "Brooch of Shielding": { effects: [...res("Force"), ...imm("Magic Missile")] },
  "Broom of Flying": { slot: "none", uses: [{ n: "Ride", c: "Free", fx: [move("fly", 50)], on: true }] },
  "Candle of Invocation": { uses: [{ n: "Light", c: "Action", fx: ["save.all", "atk", ...SIX.map(a => "check." + a)].map(t => adv(t)), mins: 240 }] },
  "Cape of the Mountebank": { trackers: [daily("Cape of the Mountebank")], casts: at([["Dimension Door", 1]]) },
  "Carpet of Flying": { slot: "none", picks: { label: "Size", options: [["3 ft. x 5 ft.", 80], ["4 ft. x 6 ft.", 60], ["5 ft. x 7 ft.", 40], ["6 ft. x 9 ft.", 30]].map(([n, v]) => ({ n, uses: [{ n: "Ride", c: "Action", fx: [move("fly", v)], on: true }] })) } },
  "Censer of Controlling Air Elementals": { trackers: [daily("Censer: Air Elemental")], uses: [{ n: "Summon Air Elemental", c: "Action", ch: 1 }] },
  "Chime of Opening": { trackers: [gone("Chime of Opening", 10)], casts: at([["Knock", 1]]) },
  "Circlet of Blasting": { trackers: [daily("Circlet of Blasting")], casts: at([["Scorching Ray", 1]], { atk: 5 }) },
  "Cloak of Arachnida": { effects: [...res("Poison"), move("climb", "speed")], trackers: [daily("Cloak of Arachnida")], casts: at([["Web", 1]], { dc: 13 }) },
  "Cloak of Elvenkind": { effects: [adv("skill.stealth")] },
  "Cloak of Protection": { effects: [ac(1), saves(1)] },
  "Cloak of the Bat": { effects: [adv("skill.stealth")], trackers: [daily("Cloak of the Bat")], uses: [{ n: "Fly in darkness", c: "Free", fx: [move("fly", 40)], on: true }], casts: [{ s: "Polymorph", ch: 1, note: "Yourself, into a Bat" }] },
  "Cloak of the Manta Ray": { effects: [move("swim", 60)] },
  "Crystal Ball": { casts: at([["Scrying"]], { dc: 17 }) },
  "Crystal Ball of Mind Reading": { casts: at([["Scrying"], ["Detect Thoughts", 0, { note: "While scrying, on a creature near the sensor" }]], { dc: 17 }) },
  "Crystal Ball of Telepathy": { trackers: [daily("Crystal Ball: Suggestion")], casts: at([["Scrying"], ["Suggestion", 1, { note: "While scrying, on a creature near the sensor" }]], { dc: 17 }) },
  "Crystal Ball of True Seeing": { casts: at([["Scrying", 0, { note: "Truesight 120 ft from the sensor" }]], { dc: 17 }) },
  "Cube of Force": { trackers: [count("Cube of Force", 10, "1d6")], casts: at([["Mage Armor", 1], ["Shield", 1], ["Tiny Hut", 3], ["Private Sanctum", 4], ["Resilient Sphere", 4], ["Wall of Force", 5]], { dc: 17 }) },
  "Cubic Gate": { trackers: [count("Cubic Gate", 3, "1d3")], casts: at([["Gate", 1], ["Plane Shift", 1]]) },
  "Dagger of Venom": { plus: 1, trackers: [daily("Dagger of Venom")], uses: [{ n: "Coat with poison", c: "Bonus", ch: 1, scope: "item", fx: [extra("2d10", "Poison. DC 15 Con save avoids it and the Poisoned condition", { dtype: "poison" })], mins: 1 }] },
  "Defender": { plus: 3, uses: [1, 2, 3].map(n => ({ n: `Shift ${n} to AC`, c: "Free", scope: "item", fx: [ac(n), add("atk", -n), add("dmg", -n)], rounds: 1 })) },
  "Demon Armor": { effects: [ac(1), lang("Abyssal"), { t: "unarmed", op: "grant", v: { dice: "1d8", dtype: "slashing", abil: "str" } }, ...["atk", "dmg"].map(t => add(t, 1, { allAttacks: true, when: { attack: "unarmed" } }))] },
  "Dragon Orb": { trackers: [count("Dragon Orb", 7, "1d4+3")], casts: at([["Cure Wounds", 4, { lv: 9 }], ["Daylight", 1], ["Death Ward", 2], ["Detect Magic"], ["Scrying", 3, { dc: 18 }]]) },
  "Dragon Scale Mail": { effects: [ac(1), adv("save.all", "Against a Dragon's breath weapon")], picks: { label: "Dragon", options: [["Black", "Acid"], ["Blue", "Lightning"], ["Brass", "Fire"], ["Bronze", "Lightning"], ["Copper", "Acid"], ["Gold", "Fire"], ["Green", "Poison"], ["Red", "Fire"], ["Silver", "Cold"], ["White", "Cold"]].map(([n, d]) => ({ n, effects: res(d) })) } },
  "Dragon Slayer": { plus: 1, effects: [extra("3d6", "Against a Dragon")] },
  "Dwarven Plate": { effects: [ac(2)] },
  "Dwarven Thrower": { plus: 3, weapon: { props: "Versatile (1d10), Thrown (Range 20/60)" }, effects: [extra("1d8", "When thrown", { dtype: "force", name: "Thrown" }), extra("2d8", "When thrown at a Giant", { dtype: "force", name: "Thrown at a Giant" })] },
  "Elven Chain": { trained: true, effects: [ac(1)] },
  "Eyes of Charming": { trackers: [count("Eyes of Charming", 3)], casts: at([["Charm Person", 1, { up: 3 }]], { dc: 13 }) },
  "Eyes of Minute Seeing": { effects: [adv("skill.investigation", "Within 1 foot")] },
  "Eyes of the Eagle": { effects: [adv("skill.perception", "When it relies on sight")] },
  "Flame Tongue": { uses: [{ n: "Ablaze", c: "Bonus", scope: "item", fx: [always("2d6", "fire")], on: true }] },
  "Frost Brand": { effects: [always("1d6", "cold"), ...res("Fire")] },
  "Gauntlets of Ogre Power": { effects: [atLeast("str", 19)] },
  "Gem of Brightness": { slot: "none", trackers: [gone("Gem of Brightness", 50)], uses: [{ n: "Beam", c: "Action", ch: 1, roll: save("Con", 15), note: "Failed save: Blinded for 1 minute" }, { n: "Flare", c: "Action", ch: 5, roll: save("Con", 15), note: "30-foot Cone. Failed save: Blinded for 1 minute" }] },
  "Gem of Seeing": { slot: "none", trackers: [count("Gem of Seeing", 3, "1d3")], uses: [{ n: "Peer", c: "Action", ch: 1, fx: [sense("Truesight", 120)], mins: 10 }] },
  "Giant Slayer": { plus: 1, effects: [extra("2d6", "Against a Giant. DC 15 Str save or Prone")] },
  "Glamoured Studded Leather": { effects: [ac(1)] },
  "Gloves of Missile Snaring": { uses: [{ n: "Snare missile", c: "Reaction", roll: { dice: "1d10", abil: "dex", label: "Damage reduced" } }] },
  "Gloves of Swimming and Climbing": { effects: [move("climb", "speed"), move("swim", "speed"), add("skill.athletics", 5, { rider: true, note: "To climb or swim" })] },
  "Goggles of Night": { effects: [sense("Darkvision", 60, { stack: true })] },
  "Hammer of Thunderbolts": { plus: 1, trackers: [count("Hammer of Thunderbolts", 5, "1d4+1")], uses: [{ n: "Thunderclap", c: "Free", ch: 1, roll: save("Con", 17), note: "On a hit with a hurled attack. Within 30 feet: Stunned until the end of your next turn" }] },
  "Hat of Disguise": { casts: at([["Disguise Self"]]) },
  "Headband of Intellect": { effects: [atLeast("int", 19)] },
  "Helm of Brilliance": { effects: res("Fire"), uses: [{ n: "Flaming weapon", c: "Action", scope: "hand", fx: [always("1d6", "fire")], on: true }], casts: [["Daylight", "Uses an opal"], ["Fireball", "Uses a fire opal"], ["Prismatic Spray", "Uses a diamond"], ["Wall of Fire", "Uses a ruby"]].map(([s, note]) => ({ s, dc: 18, note })) },
  "Helm of Comprehending Languages": { casts: at([["Comprehend Languages"]]) },
  "Helm of Telepathy": { trackers: [daily("Helm: Detect Thoughts"), daily("Helm: Suggestion")], casts: [{ s: "Detect Thoughts", ch: 1, dc: 13, r: "Helm: Detect Thoughts" }, { s: "Suggestion", ch: 1, dc: 13, r: "Helm: Suggestion" }] },
  "Helm of Teleportation": { trackers: [count("Helm of Teleportation", 3, "1d3")], casts: at([["Teleport", 1]]) },
  "Holy Avenger": { plus: 3, effects: [extra("2d10", "Against a Fiend or Undead", { dtype: "radiant" }), adv("save.all", VS)] },
  "Horn of Blasting": { uses: [{ n: "Blow", c: "Action", roll: save("Con", 15, { dice: "5d8", type: "Thunder", half: true }), note: "30-foot Cone. Failed save: Deafened for 1 minute" }] },
  ...Object.fromEntries(["Silver", "Brass", "Bronze", "Iron"].map(m => [`${m} Horn of Valhalla`, { trackers: [gone(`${m} Horn of Valhalla`, 1, "Back after 7 days")], uses: [{ n: "Summon spirits", c: "Action", ch: 1 }] }])),
  "Ioun Stone": { slot: "none", picks: { label: "Stone", options: [
    { n: "Absorption", trackers: [gone("Ioun Stone: spell levels", 20)] }, { n: "Agility", effects: [raise("dex")] }, { n: "Awareness", effects: [adv("init"), adv("skill.perception")] }, { n: "Fortitude", effects: [raise("con")] },
    { n: "Greater Absorption", trackers: [gone("Ioun Stone: spell levels", 20)] }, { n: "Insight", effects: [raise("wis")] }, { n: "Intellect", effects: [raise("int")] }, { n: "Leadership", effects: [raise("cha")] }, { n: "Mastery", effects: [add("prof", 1)] },
    { n: "Protection", effects: [ac(1)] }, { n: "Regeneration", uses: [{ n: "One hour passes", c: "Free", heal: 15 }] }, { n: "Reserve", trackers: [gone("Ioun Stone: stored levels", 4)] }, { n: "Strength", effects: [raise("str")] }, { n: "Sustenance" }] } },
  "Iron Bands": { trackers: [daily("Iron Bands")], uses: [{ n: "Throw", c: "Action", ch: 1, roll: { atk: { add: [{ abil: "dex" }, { prof: true }] } }, note: "On a hit: Restrained. DC 20 Strength (Athletics) breaks it" }] },
  "Javelin of Lightning": { trackers: [daily("Javelin of Lightning")], uses: [{ n: "Lightning bolt", c: "Attack", ch: 1, roll: save("Dex", 13, { dice: "4d6", type: "Lightning", half: true }), note: "Line to a target within 120 feet" }] },
  "Luck Blade": { plus: 1, effects: [saves(1)], trackers: [daily("Luck Blade: reroll"), gone("Luck Blade: wishes", 3)], uses: [{ n: "Reroll", c: "Free", ch: 1, r: "Luck Blade: reroll", note: "Reroll one failed D20 Test. You must use the new roll" }], casts: [{ s: "Wish", ch: 1, r: "Luck Blade: wishes" }] },
  "Mace of Disruption": { effects: [extra("2d6", "Against a Fiend or Undead. At 25 HP or fewer: DC 15 Wis save or destroyed", { dtype: "radiant" })] },
  "Mace of Smiting": { plus: 1, effects: [{ t: "atk", v: 2, rider: true, name: "Construct", note: "Against a Construct" }, extra(2, "Against a Construct", { name: "Construct" }), extra(7, "On a 20", { name: "Rolled a 20" }), extra(14, "On a 20 against a Construct", { name: "Rolled a 20, Construct" })] },
  "Mace of Terror": { trackers: [count("Mace of Terror", 3, "1d3")], uses: [{ n: "Wave of terror", c: "Action", ch: 1, roll: save("Wis", 15), note: "Within 30 feet. Failed save: Frightened for 1 minute" }] },
  "Mantle of Spell Resistance": { effects: [adv("save.all", VS)] },
  ...Object.fromEntries([["Manual of Bodily Health", "con"], ["Manual of Gainful Exercise", "str"], ["Manual of Quickness of Action", "dex"], ["Tome of Clear Thought", "int"], ["Tome of Leadership and Influence", "cha"], ["Tome of Understanding", "wis"]].map(([n, ab]) => [n, { drink: true, uses: [{ n: "Finish studying", c: "Free", perm: { abil: ab, v: 2, cap: 30 }, note: "48 hours of study within 6 days" }] }])),
  "Medallion of Thoughts": { trackers: [count("Medallion of Thoughts", 5, "1d4")], casts: at([["Detect Thoughts", 1]], { dc: 13 }) },
  "Necklace of Adaptation": { effects: [adv("save.all", POIS)] },
  "Necklace of Fireballs": { trackers: [gone("Necklace of Fireballs", 9, "1d6+3 beads when found")], casts: [{ s: "Fireball", ch: 1, up: 7, lv: 3, dc: 15 }] },
  "Nine Lives Stealer": { plus: 2, trackers: [gone("Nine Lives Stealer", 9, "1d8+1 when found")] },
  "Oathbow": { effects: [adv("atk", "Against your sworn enemy"), extra("3d6", "Piercing, against your sworn enemy", { dtype: "piercing" })] },
  "Oil of Sharpness": { drink: true, uses: [{ n: "Coat the weapon in hand", c: "Free", scope: "hand", fx: [add("atk", 3), add("dmg", 3)], on: true, note: "Takes 1 minute. A nonmagical Slashing or Piercing weapon" }] },
  "Pearl of Power": { slot: "none", trackers: [daily("Pearl of Power")], uses: [{ n: "Regain a spell slot", c: "Action", ch: 1, slot: 3 }] },
  "Periapt of Health": { effects: [adv("save.all", POIS)], trackers: [daily("Periapt of Health")], uses: [{ n: "Heal", c: "Action", ch: 1, heal: "2d4+2" }] },
  "Periapt of Proof against Poison": { effects: imm("Poison", "Poisoned") },
  "Periapt of Wound Closure": { effects: [{ t: "hd.double", v: 1 }] },
  "Pipes of Haunting": { trackers: [count("Pipes of Haunting", 3, "1d3")], uses: [{ n: "Play", c: "Action", ch: 1, roll: save("Wis", 15), note: "Within 30 feet. Failed save: Frightened for 1 minute" }] },
  "Pipes of the Sewers": { trackers: [count("Pipes of the Sewers", 3, "1d3")], uses: [{ n: "Call rats", c: "Action", ch: 1, up: 3 }] },
  "Plate Armor of Etherealness": { trackers: [daily("Plate Armor of Etherealness")], casts: at([["Etherealness", 1]]) },
  "Philter of Love": {},
  "Potion of Animal Friendship": { drink: true, casts: at([["Animal Friendship"]], { dc: 13, lv: 3 }) },
  "Potion of Clairvoyance": { drink: true, casts: [{ s: "Clairvoyance", nc: true }] },
  "Potion of Climbing": { drink: true, uses: [{ n: "Drink", c: "Bonus", fx: [move("climb", "speed"), adv("skill.athletics", "To climb")], mins: 60 }] },
  "Potion of Diminution": { drink: true, uses: [{ n: "Drink", c: "Bonus", fx: STR.map(([t]) => dis(t)), mins: 60, note: "Lasts 1d4 hours. Your weapon and Unarmed Strike hits deal 1d4 less" }] },
  "Potion of Flying": { drink: true, uses: [{ n: "Drink", c: "Bonus", fx: [move("fly", "speed")], mins: 60 }] },
  "Potion of Gaseous Form": { drink: true, uses: [{ n: "Drink", c: "Bonus", fx: [...res(...BPS), ...["str", "dex", "con"].map(a => adv("save." + a)), move("fly", 10), ...imm("Prone")], mins: 60 }] },
  "Potion of Giant Strength": { drink: true, picks: { label: "Giant", options: giants.map(([n, v]) => ({ n, uses: [{ n: "Drink", c: "Bonus", fx: [atLeast("str", v)], mins: 60 }] })) } },
  "Potion of Growth": { drink: true, uses: [{ n: "Drink", c: "Bonus", fx: [...STR.map(([t]) => adv(t)), { t: "dmg", v: "1d4", when: inHand }], mins: 10 }] },
  "Potion of Heroism": { drink: true, uses: [{ n: "Drink", c: "Bonus", fx: BLESS, temp: 10, mins: 60 }] },
  "Potion of Invisibility": { drink: true, uses: [{ n: "Drink", c: "Bonus", fx: INVIS, mins: 60, note: "Ends when you attack, deal damage or cast a spell" }] },
  "Potion of Mind Reading": { drink: true, casts: [{ s: "Detect Thoughts", dc: 13, nc: true }] },
  "Potion of Poison": { drink: true, uses: [{ n: "Drink", c: "Bonus", roll: { dice: "4d6", type: "Poison" }, note: "DC 13 Con save or Poisoned for 1 hour" }] },
  "Potion of Resistance": { drink: true, picks: { label: "Damage type", options: TEN.map(n => ({ n, uses: [{ n: "Drink", c: "Bonus", fx: res(n), mins: 60 }] })) } },
  "Potion of Speed": { drink: true, uses: [{ n: "Drink", c: "Bonus", fx: [ac(2), adv("save.dex"), add("speed", { ctx: "speed" })], mins: 1, note: "One extra action each turn, as Haste" }] },
  "Potion of Water Breathing": {},
  "Ring of Animal Influence": { trackers: [count("Ring of Animal Influence", 3, "1d3")], casts: at([["Animal Friendship", 1], ["Fear", 1, { note: "Beasts only" }], ["Speak with Animals", 1]], { dc: 13 }) },
  "Ring of Djinni Summoning": { trackers: [count("Ring of Djinni Summoning", 1)], uses: [{ n: "Summon the djinni", c: "Action", ch: 1 }] },
  "Ring of Elemental Command": { effects: [adv("atk", "Against an Elemental")].map(e => ({ ...e, allAttacks: true })), trackers: [count("Ring of Elemental Command", 5, "1d4+1")], uses: [{ n: "Compel an Elemental", c: "Action", roll: save("Wis", 18), note: "Within 60 feet. Failed save: Charmed until your next turn" }], picks: { label: "Plane", options: [
    { n: "Air", effects: [lang("Auran"), ...res("Lightning"), move("fly", "speed")], casts: at([["Chain Lightning", 3], ["Feather Fall"], ["Gust of Wind", 2], ["Wind Wall", 1]], { dc: 18 }) },
    { n: "Earth", effects: [lang("Terran"), ...res("Acid")], casts: at([["Earthquake", 5], ["Stone Shape", 2], ["Stoneskin", 3], ["Wall of Stone", 3]], { dc: 18 }) },
    { n: "Fire", effects: [lang("Ignan"), ...imm("Fire")], casts: at([["Burning Hands", 1], ["Fireball", 2], ["Fire Storm", 4], ["Wall of Fire", 3]], { dc: 18 }) },
    { n: "Water", effects: [lang("Aquan"), move("swim", 60)], casts: at([["Create or Destroy Water", 1], ["Ice Storm", 2], ["Tsunami", 5], ["Wall of Ice", 3], ["Water Walk", 2]], { dc: 18 }) }] } },
  "Ring of Evasion": { trackers: [count("Ring of Evasion", 3, "1d3")], uses: [{ n: "Succeed on a Dexterity save", c: "Reaction", ch: 1 }] },
  "Ring of Invisibility": { uses: [{ n: "Turn invisible", c: "Action", fx: INVIS, on: true, note: "Attacks against you have Disadvantage" }] },
  "Ring of Jumping": { casts: at([["Jump"]]) },
  "Ring of Protection": { effects: [ac(1), saves(1)] },
  "Ring of Regeneration": { uses: [{ n: "10 minutes pass", c: "Free", heal: "1d6" }] },
  "Ring of Resistance": { picks: resPick },
  "Ring of Shooting Stars": { trackers: [count("Ring of Shooting Stars", 6, "1d6")], uses: [{ n: "Lightning Spheres", c: "Action", ch: 2, roll: save("Dex", 15), note: "Up to four spheres within 120 feet. Damage by the number of spheres is in the text" }, { n: "Shooting Stars", c: "Action", ch: 1, up: 3, roll: save("Dex", 15, { dice: "5d4", type: "Radiant", half: true }), note: "One 15-foot Cube per charge, rolled for each" }], casts: at([["Dancing Lights"], ["Light"], ["Faerie Fire", 1]]) },
  "Ring of Spell Storing": { trackers: [gone("Ring of Spell Storing: levels", 5)] },
  "Ring of Spell Turning": { effects: [adv("save.all", VS)] },
  "Ring of Swimming": { effects: [move("swim", 40)] },
  "Ring of Telekinesis": { casts: at([["Telekinesis"]]) },
  "Ring of the Ram": { trackers: [count("Ring of the Ram", 3, "1d3")], uses: [{ n: "Ram", c: "Action", ch: 1, up: 3, roll: { atk: 7, dice: "2d10", per: true, type: "Force" }, note: "Within 60 feet. Pushed 5 feet for each charge" }] },
  "Ring of Three Wishes": { trackers: [gone("Ring of Three Wishes", 3)], casts: at([["Wish", 1]]) },
  "Ring of Warmth": { uses: [{ n: "Reduce Cold damage", c: "Free", roll: { dice: "2d8", label: "Damage reduced" } }] },
  "Ring of Water Walking": { casts: at([["Water Walk"]]) },
  "Robe of Eyes": { effects: [adv("skill.perception", "When it relies on sight"), sense("Darkvision", 120), sense("Truesight", 120)] },
  "Robe of Scintillating Colors": { trackers: [count("Robe of Scintillating Colors", 3, "1d3")], uses: [{ n: "Dazzle", c: "Action", ch: 1, roll: save("Wis", 15), note: "Failed save: Stunned until the end of your next turn. Attacks against you have Disadvantage" }] },
  "Robe of Stars": { effects: [saves(1)], trackers: [count("Robe of Stars", 6, "1d6")], casts: [{ s: "Magic Missile", ch: 1, lv: 5 }] },
  "Robe of the Archmagi": { effects: [{ t: "ac.base", op: "max", v: { add: [15, { abil: "dex" }] }, when: "unarmored" }, adv("save.all", VS), add("spell.dc", 2), add("spell.atk", 2)] },
  "Rod of Absorption": { trackers: [gone("Rod of Absorption: levels", 50)] },
  "Rod of Alertness": { effects: [adv("init"), adv("skill.perception")], trackers: [daily("Rod of Alertness")], uses: [{ n: "Protective Aura", c: "Action", ch: 1, fx: [ac(1), saves(1)], mins: 10 }], casts: at([["Detect Evil and Good"], ["Detect Magic"], ["Detect Poison and Disease"], ["See Invisibility"]]) },
  "Rod of Lordly Might": { on: ["Mace"], plus: 3, trackers: ["Drain Life", "Paralyze", "Terrify"].map(n => daily("Rod: " + n)), effects: [extra("4d6", "On a hit. DC 17 Con save avoids it; you regain half", { dtype: "necrotic", name: "Drain Life", res: "Rod: Drain Life" })],
    uses: [{ n: "Flaming blade", c: "Bonus", scope: "item", fx: [always("2d6", "fire")], on: true }, { n: "Paralyze", c: "Free", ch: 1, r: "Rod: Paralyze", roll: save("Con", 17), note: "On a hit. Failed save: Paralyzed for 1 minute" }, { n: "Terrify", c: "Action", ch: 1, r: "Rod: Terrify", roll: save("Wis", 17), note: "Within 30 feet. Failed save: Frightened for 1 minute" }] },
  "Rod of Rulership": { trackers: [daily("Rod of Rulership")], uses: [{ n: "Command obedience", c: "Action", ch: 1, roll: save("Wis", 15), note: "Within 120 feet. Failed save: Charmed for 8 hours" }] },
  "Rod of Security": { trackers: [gone("Rod of Security", 1, "Back after 10 days")], uses: [{ n: "Travel to the demiplane", c: "Action", ch: 1 }] },
  "Scarab of Protection": { effects: [ac(1), adv("save.all", VS)], trackers: [gone("Scarab of Protection", 12)], uses: [{ n: "Succeed on a save", c: "Reaction", ch: 1, note: "Against a Necromancy spell or an Undead" }] },
  "Scimitar of Speed": { plus: 2, uses: [{ n: "Extra attack", c: "Bonus", strike: true }] },
  "Slippers of Spider Climbing": { effects: [move("climb", "speed")] },
  "Spellguard Shield": { effects: [adv("save.all", VS)] },
  "Staff of Charming": { trackers: [wand("Staff of Charming", 10, "1d8+2")], casts: at([["Charm Person", 1], ["Command", 1], ["Comprehend Languages", 1]]) },
  "Staff of Fire": { effects: res("Fire"), trackers: [wand("Staff of Fire", 10, "1d6+4")], casts: at([["Burning Hands", 1], ["Fireball", 3], ["Wall of Fire", 4]]) },
  "Staff of Frost": { effects: res("Cold"), trackers: [wand("Staff of Frost", 10, "1d6+4")], casts: at([["Cone of Cold", 5], ["Fog Cloud", 1], ["Ice Storm", 4], ["Wall of Ice", 4]]) },
  "Staff of Healing": { trackers: [wand("Staff of Healing", 10, "1d6+4")], casts: at([["Cure Wounds", 1, { lv: 1, up: 4 }], ["Lesser Restoration", 2], ["Mass Cure Wounds", 5]]) },
  "Staff of Power": { plus: 2, effects: [ac(2), saves(2), add("spell.atk", 2)], trackers: [count("Staff of Power", 20, "2d8+4")], casts: at([["Cone of Cold", 5], ["Fireball", 5, { lv: 5 }], ["Globe of Invulnerability", 6], ["Hold Monster", 5], ["Levitate", 2], ["Lightning Bolt", 5, { lv: 5 }], ["Magic Missile", 1], ["Ray of Enfeeblement", 1], ["Wall of Force", 5]]) },
  "Staff of Striking": { plus: 3, trackers: [wand("Staff of Striking", 10, "1d6+4")], effects: [1, 2, 3].map(n => extra(`${n}d6`, `Force. Spends ${n} charge${n === 1 ? "" : "s"}`, { dtype: "force", name: `${n} charge${n === 1 ? "" : "s"}`, res: "Staff of Striking", resn: n, when: { attack: "melee" } })) },
  "Staff of Swarming Insects": { trackers: [wand("Staff of Swarming Insects", 10, "1d6+4")], uses: [{ n: "Insect Cloud", c: "Action", ch: 1, note: "30-foot Emanation, Heavily Obscured for others, 10 minutes" }], casts: at([["Giant Insect", 4], ["Insect Plague", 5]]) },
  "Staff of the Magi": { plus: 2, effects: [add("spell.atk", 2), adv("save.all", VS)], trackers: [count("Staff of the Magi", 50, "4d6+2")], casts: at([["Arcane Lock"], ["Conjure Elemental", 7], ["Detect Magic"], ["Dispel Magic", 3], ["Enlarge/Reduce"], ["Fireball", 7, { lv: 7 }], ["Flaming Sphere", 2], ["Ice Storm", 4], ["Invisibility", 2], ["Knock", 2], ["Light"], ["Lightning Bolt", 7, { lv: 7 }], ["Mage Hand"], ["Passwall", 5], ["Plane Shift", 7], ["Protection from Evil and Good"], ["Telekinesis", 5], ["Wall of Fire", 4], ["Web", 2]]) },
  "Staff of the Python": { uses: [{ n: "Throw", c: "Action", note: "Becomes a Giant Constrictor Snake" }] },
  "Staff of the Woodlands": { plus: 2, effects: [add("spell.atk", 2)], trackers: [wand("Staff of the Woodlands", 6, "1d6")], uses: [{ n: "Tree Form", c: "Action", ch: 1 }], casts: at([["Animal Friendship", 1], ["Awaken", 5], ["Barkskin", 2], ["Locate Animals or Plants", 2], ["Pass without Trace", 2], ["Speak with Animals", 1], ["Speak with Plants", 3], ["Wall of Thorns", 6]]) },
  "Staff of Thunder and Lightning": { plus: 2, trackers: ["Lightning", "Thunder", "Both", "Lightning Strike", "Thunderclap"].map(n => daily("Staff: " + n)), effects: [extra("2d6", "Lightning, once a day", { dtype: "lightning", name: "Lightning", res: "Staff: Lightning", when: { attack: "melee" } })],
    uses: [{ n: "Thunder", c: "Free", ch: 1, r: "Staff: Thunder", roll: save("Con", 17), note: "On a hit. Failed save: Stunned until the end of your next turn" }, { n: "Thunder and Lightning", c: "Bonus", ch: 1, r: "Staff: Both", roll: save("Con", 17, { dice: "2d6", type: "Lightning", full: true }), note: "On a hit. The damage always applies. Failed save: Stunned until the end of your next turn" }, { n: "Lightning Strike", c: "Action", ch: 1, r: "Staff: Lightning Strike", roll: save("Dex", 17, { dice: "9d6", type: "Lightning", half: true }), note: "Line, 5 feet wide and 120 feet long" }, { n: "Thunderclap", c: "Action", ch: 1, r: "Staff: Thunderclap", roll: save("Con", 17, { dice: "2d6", type: "Thunder", half: true }), note: "60-foot Emanation. Failed save: Deafened for 1 minute" }] },
  "Staff of Withering": { trackers: [count("Staff of Withering", 3, "1d3")], effects: [extra("2d10", "Necrotic. DC 15 Con save or Disadvantage on Strength and Constitution", { dtype: "necrotic", res: "Staff of Withering", when: { attack: "melee" } })] },
  "Stone of Controlling Earth Elementals": { slot: "none", trackers: [daily("Stone: Earth Elemental")], uses: [{ n: "Summon Earth Elemental", c: "Action", ch: 1 }] },
  "Stone of Good Luck (Luckstone)": { slot: "none", effects: [saves(1), ...SIX.map(a => add("check." + a, 1))] },
  "Sun Blade": { plus: 2, weapon: { dtype: "Radiant", props: "Finesse, Versatile (1d10)" }, effects: [extra("1d8", "Against an Undead", { dtype: "radiant" })] },
  "Sword of Life Stealing": { effects: [extra(15, "On a 20. Not a Construct or Undead. You gain as many Temporary Hit Points", { dtype: "necrotic" })] },
  "Sword of Sharpness": { effects: [extra(14, "On a 20 against a creature, with 1 Exhaustion level", { dtype: "slashing" })] },
  "Sword of Wounding": { effects: [always("2d6", "necrotic")] },
  "Talisman of Pure Good": { effects: [add("spell.atk", 2)], trackers: [gone("Talisman of Pure Good", 7)], uses: [{ n: "Pure Rebuke", c: "Action", ch: 1, roll: save("Dex", 20, { dice: "4d6", type: "Psychic", onPass: true }), note: "Failed save: destroyed. The damage is for a successful save" }] },
  "Talisman of the Sphere": { effects: [adv("skill.arcana", "To control a Sphere of Annihilation")] },
  "Talisman of Ultimate Evil": { effects: [add("spell.atk", 2)], trackers: [gone("Talisman of Ultimate Evil", 6)], uses: [{ n: "Ultimate End", c: "Action", ch: 1, roll: save("Dex", 20, { dice: "4d6", type: "Psychic", onPass: true }), note: "Failed save: destroyed. The damage is for a successful save" }] },
  "Trident of Fish Command": { trackers: [count("Trident of Fish Command", 3, "1d3")], casts: [{ s: "Dominate Beast", ch: 1, dc: 15, note: "A Beast with a Swim Speed" }] },
  "Vicious Weapon": { effects: [always("2d6")] },
  "Vorpal Sword": { plus: 3, effects: [extra(30, "On a 20, when it cannot lose its head", { dtype: "slashing" })] },
  "Wand of Binding": { trackers: [wand("Wand of Binding")], casts: at([["Hold Monster", 5], ["Hold Person", 2]], { dc: 17 }) },
  "Wand of Enemy Detection": { trackers: [wand("Wand of Enemy Detection")], uses: [{ n: "Sense enemies", c: "Action", ch: 1, note: "1 minute, within 60 feet" }] },
  "Wand of Fear": { trackers: [wand("Wand of Fear")], casts: at([["Command", 1, { note: "Flee or grovel only" }], ["Fear", 3, { note: "60-foot Cone" }]], { dc: 15 }) },
  "Wand of Fireballs": { trackers: [wand("Wand of Fireballs")], casts: at([["Fireball", 1, { lv: 3, up: 3 }]], { dc: 15 }) },
  "Wand of Lightning Bolts": { trackers: [wand("Wand of Lightning Bolts")], casts: at([["Lightning Bolt", 1, { lv: 3, up: 3 }]], { dc: 15 }) },
  "Wand of Magic Detection": { trackers: [count("Wand of Magic Detection", 3, "1d3")], casts: at([["Detect Magic", 1]]) },
  "Wand of Magic Missiles": { trackers: [wand("Wand of Magic Missiles")], casts: at([["Magic Missile", 1, { lv: 1, up: 3 }]]) },
  "Wand of Paralysis": { trackers: [wand("Wand of Paralysis")], uses: [{ n: "Paralyzing ray", c: "Action", ch: 1, roll: save("Con", 15), note: "Within 60 feet. Failed save: Paralyzed for 1 minute" }] },
  "Wand of Polymorph": { trackers: [wand("Wand of Polymorph")], casts: at([["Polymorph", 1]], { dc: 15 }) },
  "Wand of Secrets": { trackers: [count("Wand of Secrets", 3, "1d3")], uses: [{ n: "Find a secret door or trap", c: "Action", ch: 1, note: "Within 60 feet" }] },
  ...Object.fromEntries([1, 2, 3].map(n => [`Wand of the War Mage +${n}`, { effects: [add("spell.atk", n)] }])),
  "Wand of Web": { trackers: [wand("Wand of Web")], casts: at([["Web", 1]], { dc: 13 }) },
  "Wand of Wonder": { trackers: [wand("Wand of Wonder")], uses: [{ n: "Wonder", c: "Action", ch: 1, roll: { dice: "1d100", label: "Wonder table" } }] },
  ...Object.fromEntries([1, 2, 3].flatMap(n => [[`Weapon +${n}`, { plus: n }], [`Armor +${n}`, { plus: n }]])),
  "Weapon of Warning": { effects: [adv("init")] },
  "Wind Fan": { casts: at([["Gust of Wind"]], { dc: 13 }) },
  "Winged Boots": { trackers: [count("Winged Boots", 4, "1d4")], uses: [{ n: "Fly", c: "Action", ch: 1, fx: [move("fly", 30)], mins: 60 }] },
  "Wings of Flying": { slot: "cloak", uses: [{ n: "Spread wings", c: "Action", fx: [move("fly", 60)], mins: 60, note: "Then not again for 1d12 hours" }] }
};

// ---- write ----
const L = JSON.parse(fs.readFileSync(file, "utf8")), bad = [];
const items = new Map(L.items.map(i => [i.name, i])), counts = new Set();
// The rules keep the older names of a few spells ("Leomund's Tiny Hut").
const spell = n => L.spells.find(s => s.name === n) || L.spells.find(s => s.name.replace(/^\w+'s /, "") === n);
const check = (name, e) => validateEffect(e).forEach(m => bad.push(`${name}: ${m}`));
function part(name, x) {
  (x.effects || []).forEach(e => check(name, e));
  (x.trackers || []).forEach(t => { if (counts.has(t.name) && !/^Ioun/.test(t.name)) bad.push(`${name}: counter "${t.name}" is used twice`); counts.add(t.name); });
  (x.uses || []).forEach(u => { (u.fx || []).forEach(e => check(name + ", " + u.n, e)); if (u.scope === "item" && !u.fx) bad.push(`${name}: scope without effects`); });
  const known = [...(x.trackers || []), ...((I[name] || {}).trackers || [])].map(t => t.name);
  [...(x.uses || []), ...(x.casts || [])].forEach(u => { if (u.r && !known.includes(u.r)) bad.push(`${name}: no counter "${u.r}"`); if (u.ch && !known.length) bad.push(`${name}: ${u.n || u.s} needs a counter`); });
  if (x.casts) x.casts = x.casts.map(k => { const sp = spell(k.s); if (!sp) { bad.push(`${name}: no spell "${k.s}"`); return k; } return { ...k, s: sp.name }; });
}
for (const n of [...ATTUNE, ...Object.keys(I)]) if (!items.has(n)) bad.push("no item called " + n);
let changed = 0;
for (const it of L.items) {
  const x = { ...(I[it.name] || {}), ...(ATTUNE.includes(it.name) ? { attune: true } : {}) };
  part(it.name, x); ((x.picks || {}).options || []).forEach(o => part(it.name, o));
  const was = JSON.stringify(KEYS.map(k => it[k]));
  KEYS.forEach(k => { if (x[k] != null) it[k] = x[k]; else if (it.rarity) delete it[k]; });
  if (was !== JSON.stringify(KEYS.map(k => it[k]))) changed++;
}
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
const n = k => L.items.filter(i => i[k]).length;
console.log(`${changed} items changed. Effects ${n("effects")}, versions ${n("picks")}, uses ${n("uses")}, spells ${n("casts")}, counters ${n("trackers")}, attunement ${n("attune")}`);
if (!dry) fs.writeFileSync(file, JSON.stringify(L));
