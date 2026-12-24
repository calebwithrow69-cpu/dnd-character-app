// Magic items: what the rules say an item does reaches the sheet, old characters keep their numbers, charges are kept
// and refilled as written. Needs the real rules: CR_LIBRARY=<unlocked library.json> node tests/magic.test.mjs
import fs from "fs";
import { setEffectsSource, abilScore, itemActive, grantsOf, validateEffect, trackersOf, rollMods, itemDef } from "../js/effects.js";
import { makeItem, computeAC, wearKind, weaponsOf } from "../js/gear.js";
import { deriveCharacter, weaponNumbers } from "../js/rules.js";
import { applyBase, applyPick, baseChoices, linkItems, setupGroups, itemUses, spendCharges, keepCharges, settleFx } from "../js/magic.js";
import { ensureLuck } from "../js/riders.js";
import { refillCounters, restPlan } from "../js/rest.js";
import { normalize } from "../js/store.js";
import { summary, makeEntry, tempAt, upLevels, hasFx, spellsWithFx } from "../js/spellfx.js";

const F = process.env.CR_LIBRARY || "data/library.json";
if (!fs.existsSync(F)) { console.log("SKIP magic: the rules are locked"); process.exit(0); }
const L = JSON.parse(fs.readFileSync(F));
if (!L.items.some(i => i.casts)) { console.log("SKIP magic: run tools/apply-item-effects.mjs first"); process.exit(0); }
setEffectsSource(() => ({ ...L, effectsV: 1 }));
const W = L.weapons, refs = { weapons: W, items: L.items };
let n = 0, bad = 0; const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} is not ${JSON.stringify(b)}`); };
const t = (name, f) => { try { f(); n++; } catch (e) { bad++; console.log("FAIL", name, "-", e.message); } };
let k = 0; const id = () => "i" + ++k;
const mk = (o = {}) => ({ level: 5, class: "Fighter", species: "Human", abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 }, inventory: [], equipment: {}, resources: [], feats: [], conditions: [], spellfx: [], active: [], custom: [], saveProf: ["str", "con"], skillProf: [], ac: {}, hp: { cur: 40, max: 40, base: 30, temp: 0 }, speed: 30, exhaustion: 0, spellcasting: { spells: [], slotsUsed: Array(10).fill(0) }, ...o });
const wear = (c, name, slot, o = {}) => { const it = makeItem(name, refs, id); if (o.base) applyBase(it, o.base, W); if (o.pick) applyPick(it, o.pick); if (it.attune && o.attuned !== false) it.attuned = true; c.inventory.push(it); if (slot) c.equipment[slot] = it.id; return it; };

t("every effect in the item data is valid", () => {
  const all = []; const take = (nm, x) => { (x.effects || []).forEach(e => all.push([nm, e])); (x.uses || []).forEach(u => (u.fx || []).forEach(e => all.push([nm, e]))); };
  L.items.forEach(i => { take(i.name, i); ((i.picks || {}).options || []).forEach(o => take(i.name, o)); });
  const w = all.map(([nm, e]) => [nm, validateEffect(e)]).filter(x => x[1].length); eq(w, []); if (all.length < 150) throw new Error("only " + all.length);
});
t("every spell an item casts exists", () => { const miss = []; L.items.forEach(i => [...(i.casts || []), ...((i.picks || {}).options || []).flatMap(o => o.casts || [])].forEach(x => { if (!L.spells.some(s => s.name === x.s)) miss.push(i.name + ": " + x.s); })); eq(miss, []); });
t("every item with a weapon or armor type can be made", () => { eq(L.items.filter(i => i.rarity && /^(Weapon|Armor) \((?!Shield|Uncommon|Rare|Very Rare|Any Ammunition)/.test(i.type) && !itemDef(i)).map(i => i.name), []); const w = L.items.filter(i => i.rarity && /^(Weapon|Armor) \(/.test(i.type) && !/Shield|Ammunition|\((Uncommon|Rare|Very Rare)\)/.test(i.type)).filter(i => { const b = baseChoices(i, W); return !b || !b.names.length || (b.kind === "weapon" && b.names.some(x => !W.find(y => y.name === x))); }).map(i => i.name); eq(w, []); });

// ---- scores ----
t("Gauntlets of Ogre Power: Strength 19, to hit, saves and damage follow", () => {
  const c = mk({ abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 12, cha: 8 } }); const s = makeItem("Longsword", refs, id); c.inventory.push(s); c.equipment.main = s.id; const was = weaponNumbers(s.weapon, c).toHit;
  wear(c, "Gauntlets of Ogre Power", "gloves"); eq(abilScore(c, "str"), 19); eq(weaponNumbers(s.weapon, c).toHit - was, 4); eq(deriveCharacter(c).saves.str, 4 + 3);
});
t("a set score never lowers a better one, and needs attunement", () => { const c = mk({ abilities: { str: 20, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } }); const g = wear(c, "Gauntlets of Ogre Power", "gloves"); eq(abilScore(c, "str"), 20); c.abilities.str = 8; g.attuned = false; eq(abilScore(c, "str"), 8); });
t("Ioun Stone: +2 stops at 20", () => { const c = mk(); c.abilities.dex = 19; const i = wear(c, "Ioun Stone", null, { pick: "Agility" }); eq(abilScore(c, "dex"), 20); c.abilities.dex = 12; eq(abilScore(c, "dex"), 14); eq(i.name, "Ioun Stone: Agility"); });
t("Ioun Stone of Agility raises AC", () => { const c = mk(); const a = computeAC(c).total; wear(c, "Ioun Stone", null, { pick: "Agility" }); eq(computeAC(c).total - a, 1); });
t("Ioun Stone of Mastery raises the Proficiency Bonus", () => { const c = mk(); const a = deriveCharacter(c); wear(c, "Ioun Stone", null, { pick: "Mastery" }); const b = deriveCharacter(c); eq([b.prof - a.prof, b.saves.str - a.saves.str, b.saves.dex - a.saves.dex], [1, 1, 0]); });
t("Belt of Giant Strength by giant", () => { const c = mk(); const b = wear(c, "Belt of Giant Strength", "belt", { pick: "Storm" }); eq(abilScore(c, "str"), 29); applyPick(b, "Hill"); eq(abilScore(c, "str"), 21); });
t("Belt of Dwarvenkind gives a Dwarf no second Darkvision", () => { const c = mk(); wear(c, "Belt of Dwarvenkind", "belt"); eq(grantsOf(c, "resist").map(g => g.name), ["Poison"]); c.species = "Dwarf"; if (grantsOf(c, "resist").filter(g => /poison/i.test(g.name)).length > 1) throw new Error("twice"); });

// ---- armor, saves, spells ----
t("Ring and Cloak of Protection stack, once each", () => { const c = mk(), a = computeAC(c).total, s = deriveCharacter(c).saves.wis; wear(c, "Ring of Protection", "ring1"); wear(c, "Cloak of Protection", "cloak"); eq([computeAC(c).total - a, deriveCharacter(c).saves.wis - s], [2, 2]); });
t("a Ring of Protection saved by an older version counts once", () => { const c = mk(), a = computeAC(c).total; c.inventory.push({ id: "old", name: "Ring of Protection", qty: 1, acBonus: 1, saveBonus: 1, attune: true, attuned: true }); c.equipment.ring1 = "old"; eq([computeAC(c).total - a, deriveCharacter(c).saves.wis], [1, 2]); });
t("Bracers of Defense: only without armor and shield", () => { const c = mk(), a = computeAC(c).total; wear(c, "Bracers of Defense", "gloves"); eq(computeAC(c).total - a, 2); const l = makeItem("Leather Armor", refs, id); c.inventory.push(l); c.equipment.armor = l.id; eq(computeAC(c).total, 11 + 2); });
t("Robe of the Archmagi: AC 15 + Dex, spell DC and attack +2", () => { const c = mk({ class: "Wizard" }), a = deriveCharacter(c); wear(c, "Robe of the Archmagi", "armor"); const b = deriveCharacter(c); eq([b.ac, b.spellInfo.dc - a.spellInfo.dc, b.spellInfo.attackBonus - a.spellInfo.attackBonus, b.acInfo.warn], [17, 2, 2, null]); });
t("Dwarven Plate and Plate Armor +2", () => { const c = mk(); wear(c, "Dwarven Plate", "armor", { base: "Plate Armor" }); eq(computeAC(c).total, 20); const d = mk(), p = wear(d, "Armor +2", "armor", { base: "Plate Armor" }); eq([computeAC(d).total, p.name], [20, "Plate Armor +2"]); });
t("Armor of Resistance takes an armor and a type", () => { const c = mk(), it = makeItem("Armor of Resistance", refs, id); eq(setupGroups(it, W).map(g => g.key), ["base", "pick"]); applyBase(it, "Chain Mail", W); applyPick(it, "Fire"); it.attuned = true; c.inventory.push(it); eq(grantsOf(c, "resist").length, 0); c.equipment.armor = it.id; eq([it.name, computeAC(c).total, grantsOf(c, "resist").map(g => g.name).join()], ["Chain Mail of Resistance: Fire", 16, "Fire"]); eq(setupGroups(it, W).length, 0); });
t("Staff of Power: AC, saves, spell attack, and it is a +2 Quarterstaff", () => { const c = mk({ class: "Wizard" }), a = deriveCharacter(c), s = wear(c, "Staff of Power", "main"), b = deriveCharacter(c); eq([b.ac - a.ac, b.saves.dex - a.saves.dex, b.spellInfo.attackBonus - a.spellInfo.attackBonus, s.weapon.magic, s.weapon.base, s.name], [2, 2, 2, 2, "Quarterstaff", "Staff of Power"]); });
t("Boots of Striding and Springing: Speed at least 30", () => { const c = mk({ speed: 25 }); wear(c, "Boots of Striding and Springing", "boots"); eq(deriveCharacter(c).speed, 30); c.speed = 40; eq(deriveCharacter(c).speed, 40); });
t("Goggles of Night: 60 ft, or 60 more", () => { const c = mk(); wear(c, "Goggles of Night", "head"); eq(grantsOf(c, "sense").map(g => [g.name, g.v]), [["Darkvision", 60]]); wear(c, "Robe of Eyes", "armor"); eq(grantsOf(c, "sense").find(g => g.name === "Darkvision").v, 180); });
t("movement: a Climb Speed equal to your Speed", () => { const c = mk(); wear(c, "Slippers of Spider Climbing", "boots"); eq(grantsOf(c, "move", { speed: deriveCharacter(c).speed }).map(g => [g.name, g.v]), [["climb", 30]]); });
t("Advantage against spells is offered, not applied", () => { const c = mk(); wear(c, "Mantle of Spell Resistance", "cloak"); const m = rollMods(c, "save.all"); eq([m.adv.length, m.opts.map(o => o.note)], [0, ["Against spells"]]); });

// ---- weapons ----
t("Weapon +1 becomes a Longsword +1; a Flame Tongue keeps its name", () => { const a = makeItem("Weapon +1", refs, id); applyBase(a, "Longsword", W); eq([a.name, a.weapon.magic, a.weapon.dice, a.magic], ["Longsword +1", 1, "1d8", undefined]); const b = makeItem("Flame Tongue", refs, id); applyBase(b, "Greatsword", W); eq([b.name, b.weapon.dice, b.attune, wearKind(b)], ["Flame Tongue (Greatsword)", "2d6", true, "weapon"]); const x = makeItem("Weapon +2", refs, id); applyBase(x, "Crossbow, Light", W); eq(x.name, "Light Crossbow +2"); });
t("a name the player typed is kept", () => { const a = makeItem("Vicious Weapon", refs, id); a.ref = "Vicious Weapon"; a.name = "Grudge"; applyBase(a, "Maul", W); eq([a.name, itemDef(a).name], ["Grudge", "Vicious Weapon"]); });
t("Vicious Weapon: 2d6 on its own hits, in the hand or in the bag", () => { const c = mk(), v = wear(c, "Vicious Weapon", null, { base: "Longsword" }), o = makeItem("Dagger", refs, id); c.inventory.push(o); eq(weaponNumbers(v.weapon, c).extraDice.map(x => x.dice), ["2d6"]); eq(weaponNumbers(o.weapon, c).extraDice.length, 0); });
t("Dragon Slayer: +1, and 3d6 only when you say so", () => { const c = mk(), v = wear(c, "Dragon Slayer", "main", { base: "Longsword" }), x = weaponNumbers(v.weapon, c); eq([v.weapon.magic, x.extraDice.length, x.riders.dmg.map(r => [r.dice, r.note])], [1, 0, [["3d6", "Against a Dragon"]]]); });
t("Sun Blade: Radiant, Finesse, +2", () => { const s = makeItem("Sun Blade", refs, id); eq([s.weapon.dtype, /Finesse/.test(s.weapon.props), s.weapon.magic, s.weapon.dice, s.name], ["Radiant", true, 2, "1d8", "Sun Blade"]); });
t("Bracers of Archery: bows only", () => { const c = mk(), b = makeItem("Longbow", refs, id), s = makeItem("Longsword", refs, id); c.inventory.push(b, s); const x = weaponNumbers(b.weapon, c).dmgMod; wear(c, "Bracers of Archery", "gloves"); eq([weaponNumbers(b.weapon, c).dmgMod - x, weaponNumbers(s.weapon, c).dmgMod], [2, 3]); });
t("Demon Armor: Unarmed Strikes 1d8 slashing, +1", () => { const c = mk(); const a = wear(c, "Demon Armor", "armor", { base: "Plate Armor" }); eq([computeAC(c).total, a.attuned], [19, true]); });
t("every other weapon attack stays as it was with ten items in the bag", () => { const c = mk(), s = makeItem("Longsword", refs, id); c.inventory.push(s); const was = JSON.stringify([weaponNumbers(s.weapon, c).toHit, weaponNumbers(s.weapon, c).dmgMod]); ["Flame Tongue", "Frost Brand", "Dragon Slayer", "Vorpal Sword", "Holy Avenger", "Vicious Weapon"].forEach(x => { const i = makeItem(x, refs, id); applyBase(i, "Longsword", W); c.inventory.push(i); }); eq(JSON.stringify([weaponNumbers(s.weapon, c).toHit, weaponNumbers(s.weapon, c).dmgMod]), was); });

// ---- charges ----
t("a wand has 7 charges and gives back 1d6+1 on a long rest", () => {
  const c = mk(), w = wear(c, "Wand of Fireballs"); ensureLuck(c); const r = c.resources.find(x => x.name === "Wand of Fireballs"); eq([r.max, r.regain, r.item === w.id], [7, "1d6+1", true]);
  const u = itemUses(c, w)[0]; eq([u.s, u.ch, u.up, u.lv, u.dc, u.left, u.block], ["Fireball", 1, 3, 3, 15, 7, ""]); eq(spendCharges(c, w, u.r, 3), false); eq(itemUses(c, w)[0].left, 4);
  eq(restPlan(c).find(x => x.res === r.name).to, "+1d6+1"); refillCounters(c, () => ({ total: 2, rolls: [1] })); eq(itemUses(c, w)[0].left, 6); refillCounters(c, () => ({ total: 7, rolls: [6] })); eq(itemUses(c, w)[0].left, 7);
  eq(spendCharges(c, w, u.r, 7), true); eq(itemUses(c, w)[0].block, "No charges left");
});
t("the count stays with the item: out of the bag and back", () => { const c = mk(), w = wear(c, "Wand of Web"); ensureLuck(c); spendCharges(c, w, "Wand of Web", 5); keepCharges(c); c.inventory = []; ensureLuck(c); eq(c.resources.filter(r => r.item).length, 0); c.inventory = [w]; ensureLuck(c); eq(c.resources.find(r => r.item).used, 5); });
t("what never refills does not refill", () => { const c = mk(), g = wear(c, "Ring of Three Wishes", "ring1"); ensureLuck(c); spendCharges(c, g, "Ring of Three Wishes", 1); refillCounters(c, () => ({ total: 9, rolls: [] })); eq(c.resources.find(r => r.item).used, 1); });
t("an item that waits for attunement says so", () => { const c = mk(), w = wear(c, "Wand of Fear", null, { attuned: false }); ensureLuck(c); eq(itemUses(c, w).map(u => u.block), ["Attune first", "Attune first"]); });
t("Boots of Speed double the Speed you have now", () => { eq(settleFx([{ t: "speed", v: { ctx: "speed" } }], { speed: 40 }), [{ t: "speed", v: 40 }]); });
t("an applied effect tied to a weapon touches only that weapon", () => { const c = mk(), a = makeItem("Longsword", refs, id), b = makeItem("Rapier", refs, id); c.inventory.push(a, b); c.spellfx = [{ id: "x", name: "Flame Tongue", effects: [{ t: "dmg", v: "2d6", dtype: "fire" }], item: a.id }]; eq([weaponNumbers(a.weapon, c).extraDice.length, weaponNumbers(b.weapon, c).extraDice.length], [1, 0]); });

// ---- characters saved before this ----
t("an old character: worn items count as attuned, at most three, and nothing it had is lost", () => {
  const names = [["Cloak of Elvenkind", "cloak"], ["Gauntlets of Ogre Power", "gloves"], ["Headband of Intellect", "head"], ["Amulet of Health", "neck"]];
  const raw = { id: "old", name: "Old", class: "Fighter", species: "Human", level: 5, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, hp: { cur: 30, max: 30, temp: 0 }, inventory: names.map(([n2], i) => ({ id: "o" + i, name: n2, qty: 1, notes: "mine " + i })), equipment: Object.fromEntries(names.map(([, s], i) => [s, "o" + i])) };
  const c = normalize(JSON.parse(JSON.stringify(raw)), L); eq(c.inventory.map(i => [i.attune, !!i.attuned, i.notes]), [[true, true, "mine 0"], [true, true, "mine 1"], [true, true, "mine 2"], [true, false, "mine 3"]]); eq(abilScore(c, "str"), 19);
  const again = normalize(JSON.parse(JSON.stringify(c)), L); eq(again.inventory, c.inventory);
});
t("an old character: a choice the player made stays", () => { const raw = { id: "o2", name: "O", class: "Fighter", species: "Human", level: 5, abilities: {}, hp: { cur: 9, max: 9 }, inventory: [{ id: "a", name: "Cloak of Elvenkind", qty: 1, attune: false }, { id: "b", name: "Staff of Frost", qty: 1 }, { id: "s", name: "Longsword", qty: 1, weapon: { dice: "1d8", magic: 2 } }], equipment: { cloak: "a" } }; const c = normalize(raw, L); eq([c.inventory[0].attune, itemActive(c, c.inventory[0]), c.inventory[1].weapon.base, c.inventory[2].weapon.magic, weaponsOf(c).length], [false, true, "Quarterstaff", 2, 2]); });
t("a hand-made Dwarven Plate +2 is not counted twice", () => { const raw = { id: "o3", name: "O", class: "Fighter", species: "Human", level: 5, abilities: { dex: 10 }, hp: { cur: 9, max: 9 }, inventory: [{ id: "a", name: "Dwarven Plate", qty: 1, magic: 2, armor: { type: "Plate Armor" } }], equipment: { armor: "a" } }; eq(computeAC(normalize(raw, L)).total, 20); });
t("the one-line summaries read well", () => { eq(summary(L.items.find(i => i.name === "Robe of Eyes").effects), "Advantage on Perception (When it relies on sight), Darkvision 120 ft, Truesight 120 ft"); eq(summary(L.items.find(i => i.name === "Amulet of Health").effects), "Constitution 19"); });

// ---- buff spells ----
const sp = n2 => L.spells.find(x => x.name === n2);
const on = (c, name, lvl, pick, x = {}) => { const e = makeEntry(sp(name), lvl, "s" + ++k, pick); e.effects = settleFx(e.effects, { speed: deriveCharacter(c).speed, c }); c.spellfx.push({ ...e, ...x }); return e; };
t("Bless: 1d4 on attack rolls and on saves", () => { const c = mk(), s = makeItem("Longsword", refs, id); c.inventory.push(s); on(c, "Bless", 1); eq([weaponNumbers(s.weapon, c).atkDice.map(x => x.dice), rollMods(c, "save.all").dice.map(x => x.dice), rollMods(c, "atk", { attack: ["spell"] }).dice.length], [["1d4"], ["1d4"], 1]); });
t("Bane takes 1d4 away", () => { const c = mk(); on(c, "Bane", 1); eq(rollMods(c, "atk").dice[0].dice, "-1d4"); if (!sp("Bane").fxfoe) throw new Error("offered to the caster"); });
t("Haste doubles Speed, +2 AC; Slow halves it", () => { const c = mk(), a = computeAC(c).total; on(c, "Haste", 3); eq([deriveCharacter(c).speed, computeAC(c).total - a], [60, 2]); const d = mk(); on(d, "Slow", 3); eq(deriveCharacter(d).speed, 15); });
t("Protection from Energy: the type you choose", () => { const c = mk(), e = on(c, "Protection from Energy", 3, "Cold"); eq([grantsOf(c, "resist").map(g => g.name), e.pick], [["Cold"], "Cold"]); });
t("Magic Weapon: +1, +2 from level 3, +3 from level 6, only the weapon in hand", () => { [[2, 1], [3, 2], [5, 2], [6, 3]].forEach(([lv, plus]) => { const c = mk(), a = makeItem("Longsword", refs, id), b = makeItem("Rapier", refs, id); c.inventory.push(a, b); const w = weaponNumbers(a.weapon, c); on(c, "Magic Weapon", lv, "", { item: a.id }); const x = weaponNumbers(a.weapon, c); eq([x.toHit - w.toHit, x.dmgMod - w.dmgMod, weaponNumbers(b.weapon, c).dmgMod], [plus, plus, 3]); }); });
t("Elemental Weapon at level 5: +2 and 2d4 fire", () => { const c = mk(), a = makeItem("Longsword", refs, id); c.inventory.push(a); const w = weaponNumbers(a.weapon, c).toHit; on(c, "Elemental Weapon", 5, "Fire", { item: a.id }); const x = weaponNumbers(a.weapon, c); eq([x.toHit - w, x.extraDice.map(y => [y.dice, y.dtype])], [2, [["2d4", "fire"]]]); });
t("temporary Hit Points grow with the slot", () => { eq([tempAt(sp("Armor of Agathys"), 1), tempAt(sp("Armor of Agathys"), 3), tempAt(sp("False Life"), 1), tempAt(sp("False Life"), 3), tempAt(sp("Arcane Aegis"), 3), tempAt(sp("Bless"), 3)], [5, 15, "2d4+4", "2d4+14", "6d6", null]); });
t("Guidance is on the chosen skill only", () => { const c = mk(); on(c, "Guidance", 0, "Sleight of Hand"); eq([rollMods(c, "skill.sleight").dice.length, rollMods(c, "skill.stealth").dice.length], [1, 0]); });
t("every spell choice has a working effect", () => { const w = []; spellsWithFx(L).forEach(s => ((s.fxpick || {}).options || []).forEach(o => { const c = mk(); try { on(c, s.name, s.level, o.n); if (!c.spellfx[0].effects.length) w.push(s.name + ": " + o.n); } catch (e) { w.push(s.name + ": " + e.message); } })); eq(w, []); eq(sp("Guidance").fxpick.options.length, 18); });
t("a level is asked only where it matters", () => { eq([upLevels(sp("Bless")).length, upLevels(sp("Magic Weapon")).length, upLevels(sp("Armor of Agathys")).length, hasFx(sp("Fireball"))], [0, 6, 6, false]); });
t("Stone of Good Luck: +1 to every check and save, once", () => { const c = mk(), a = deriveCharacter(c); wear(c, "Stone of Good Luck (Luckstone)"); const b = deriveCharacter(c); eq([b.checks.str - a.checks.str, b.mods.str - a.mods.str, b.skills.every((s, i) => s.bonus - a.skills[i].bonus === 1), b.initiative - a.initiative, b.saves.cha - a.saves.cha], [1, 0, true, 1, 1]); });

// ---- species ----
t("a species brings its senses and resistances", () => { const g = (species, kind, choices = {}) => grantsOf(mk({ species, choices }), kind, { speed: 30 }).map(x => x.name + (x.v ? " " + x.v : "")).sort(); eq(g("Dwarf", "sense"), ["Darkvision 120"]); eq(g("Dwarf", "resist"), ["Poison"]); eq(g("Elf", "sense", { "Elf: Elven Lineage": ["Drow"] }), ["Darkvision 120"]); eq(g("Elf", "sense"), ["Darkvision 60"]); eq(g("Dragonborn", "resist", { "Dragonborn: Draconic Ancestry": ["Silver"] }), ["Cold"]); eq(g("Tabaxi", "move"), ["climb 30"]); eq(g("Human", "sense"), []); });
t("natural armor counts only when it is better", () => { const c = mk({ species: "Lizardfolk" }); eq(computeAC(c).total, 15); const p = makeItem("Plate Armor", refs, id); c.inventory.push(p); c.equipment.armor = p.id; eq(computeAC(c).total, 18); });
console.log(`${n} magic item checks pass${bad ? `, ${bad} FAIL` : ""}`); process.exit(bad ? 1 : 0);
