// Things a character can add to a roll: Lucky's advantage before a d20, Primal
// Strike's extra damage after a weapon hit, and so on. Each entry is the app's
// reading of the rules text; the player can always ignore it. No DOM in here.
// ASCII only.
import { findByName } from "./data.js";
import { trackersOf } from "./effects.js";
import { live } from "./duration.js";
import { slotRows } from "./rules.js";

export const pbOf = level => Math.ceil((level || 1) / 4) + 1;
const modOf = s => Math.floor((Number(s || 10) - 10) / 2);

// Lucky gives Luck Points equal to the Proficiency Bonus. Keep a tracker for them.
const PB_TRACKERS = [
  { name: "Luck Points", note: "From the Lucky feat", when: c => (c.feats || []).some(f => /^Lucky\b/.test(f)) },
  { name: "Fury of the Small", note: "Goblin trait: extra damage equal to your Proficiency Bonus", when: c => c.species === "Goblin" }
];
export function ensureLuck(c) {
  const pb = pbOf(c.level);
  // An item's counter goes with the item (js/magic.js keeps the count on the item itself).
  if ((c.resources || []).some(r => r.item && !(c.inventory || []).some(i => i.id === r.item))) c.resources = c.resources.filter(r => !r.item || (c.inventory || []).some(i => i.id === r.item));
  trackersOf(c).forEach(t => {
    const r = (c.resources || []).find(x => x.name === t.name);
    if (!r) {
      const it = t.item && (c.inventory || []).find(i => i.id === t.item);
      c.resources.push({ name: t.name, max: t.max, used: Math.min(t.max, (it && it.spent && it.spent[t.name]) || 0), reset: t.reset || "long", note: t.note || "", ...(t.shortRegain ? { shortRegain: t.shortRegain } : {}), ...(t.regain ? { regain: t.regain } : {}), ...(t.item ? { item: t.item } : {}) });
    } else {
      if (t.item && r.item !== t.item && !(r.item && (c.inventory || []).some(i => i.id === r.item))) r.item = t.item;
      if ((r.regain || "") !== (t.regain || "")) { if (t.regain) r.regain = t.regain; else delete r.regain; }
      if (r.max !== t.max) { r.max = t.max; r.used = Math.min(r.used, t.max); }
      if (r.reset !== (t.reset || "long")) r.reset = t.reset || "long"; // e.g. Bardic Inspiration at level 5
      if ((r.shortRegain || 0) !== (t.shortRegain || 0)) { if (t.shortRegain) r.shortRegain = t.shortRegain; else delete r.shortRegain; }
    }
  });
  if (c.class === "Paladin" && (c.level || 1) >= 2 && !(c.resources || []).some(x => x.name === "Paladin's Smite")) c.resources.push({ name: "Paladin's Smite", max: 1, used: 0, reset: "long", note: "Cast Divine Smite once without a spell slot" });
  PB_TRACKERS.forEach(t => {
    if (!t.when(c)) return;
    const r = (c.resources || []).find(x => x.name === t.name);
    if (!r) c.resources.push({ name: t.name, max: pb, used: 0, reset: "long", note: t.note });
    else if (r.max !== pb) { r.max = pb; r.used = Math.min(r.used, pb); }
  });
}

// What a short rest gives back: "short" counters refill; others with shortRegain come back that many at a time (Rage, Channel Divinity...).
export function shortRestRefill(resources) {
  (resources || []).forEach(r => { if (r.reset === "short") r.used = 0; else if (r.shortRegain) r.used = Math.max(0, r.used - r.shortRegain); });
}

// Ways to reroll a die on this roll. mode "die" = pick one die and reroll it (the new roll stands),
// "set" = roll the damage dice again and keep the better set, "d20" = reroll the d20.
// ctx: { weapon, piercing, hasD20, hasDmg }
export function rerollsFor(c, ctx) {
  const out = [];
  if (c.inspiration) out.push({ id: "insp", label: "Heroic Inspiration", mode: "die", any: true, insp: true, note: "Reroll one die. You must use the new roll." });
  const has = n => (c.feats || []).some(f => f === n || f.startsWith(n + " ("));
  if (ctx.weapon && ctx.hasDmg && has("Savage Attacker")) out.push({ id: "savage", label: "Savage Attacker", mode: "set", once: true, note: "Once per turn: roll the weapon's damage dice twice, keep the better." });
  if (ctx.piercing && ctx.hasDmg && has("Piercer")) out.push({ id: "piercer", label: "Piercer", mode: "die", once: true, note: "Once per turn: reroll one damage die and use the new roll." });
  if (ctx.hasD20 && c.species === "Halfling") out.push({ id: "hlf", label: "Halfling Lucky", mode: "d20", onNat1: true, note: "Reroll the 1. You must use the new roll." });
  return out;
}

function hasFeature(app, c, name) {
  const L = app.library, cls = findByName(L.classes, c.class), sub = c.subclass ? findByName(L.subclasses, c.subclass) : null;
  const pool = [...((cls && cls.features) || []), ...((sub && sub.features) || [])];
  return pool.some(f => f.name === name && f.lv <= c.level) || (c.feats || []).includes(name);
}

export function starryOn(c) { return live(c.active).some(a => /Starry Form/.test(a.id)); }

// Smite spells: a Bonus Action taken right after a melee hit, so the prompt belongs on a weapon roll.
// die = the die size; base = dice at the spell's own level; one more die per slot level above it.
export const SMITES = {
  "Divine Smite": { lv: 1, base: 2, die: 8, type: "radiant", note: "+1d8 against a Fiend or Undead" },
  "Searing Smite": { lv: 1, base: 1, die: 6, type: "fire", note: "Burns each turn; Con save ends it" },
  "Thunderous Smite": { lv: 1, base: 2, die: 6, type: "thunder", note: "Str save or pushed 10 ft and Prone" },
  "Wrathful Smite": { lv: 1, base: 1, die: 6, type: "necrotic", note: "Wis save or Frightened" },
  "Shining Smite": { lv: 2, base: 2, die: 6, type: "radiant", note: "Concentration; attacks against it have Advantage" },
  "Blinding Smite": { lv: 3, base: 3, die: 8, type: "radiant", note: "Con save or Blinded" },
  "Staggering Smite": { lv: 4, base: 4, die: 6, type: "psychic", note: "Wis save or Stunned to the end of your next turn" },
  "Banishing Smite": { lv: 5, base: 5, die: 10, type: "force", fixed: true, note: "At 50 HP or fewer: Cha save or banished" }
};
const smiteKnown = (c, name) => (c.spellcasting && c.spellcasting.spells || []).some(x => x.name === name && (x.prepared || x.always)) || (name === "Divine Smite" && c.class === "Paladin" && (c.level || 1) >= 2);
// One chip per spell per slot level you still have, plus the Paladin's free Divine Smite.
export function smiteRiders(c) {
  const out = [], rows = slotRows(c.class, c.level || 1), used = (c.spellcasting && c.spellcasting.slotsUsed) || [];
  const free = (c.resources || []).find(r => r.name === "Paladin's Smite");
  Object.entries(SMITES).forEach(([name, sm]) => {
    if (!smiteKnown(c, name)) return;
    if (name === "Divine Smite" && free && free.max - free.used > 0) out.push({ id: "smite-free", label: "Divine Smite, free", type: sm.type, dice: `${sm.base}d${sm.die}`, note: `Paladin's Smite, no slot. ${sm.note}`, res: "Paladin's Smite" });
    rows.filter(r => r.level >= sm.lv && r.max - (used[r.level - 1] || 0) > 0).slice(0, 5).forEach(r => {
      out.push({ id: `smite-${name}-${r.level}`, label: `${name} (level ${r.level})`, type: sm.type, dice: `${sm.base + (sm.fixed ? 0 : r.level - sm.lv)}d${sm.die}`, note: `${sm.type[0].toUpperCase() + sm.type.slice(1)}. ${sm.note}`, res: `slot:${r.level}` });
    });
  });
  return out;
}

// ctx: { kind: "weapon" | "spell" | "check", cantrip, heal }
// Returns { pre, attack, damage }: arrays of { id, label, note, dice?, flat?, once?, adv?, res? }.
export function ridersFor(app, c, d, ctx) {
  const out = { pre: [], attack: [], damage: [] };
  const wis = modOf(c.abilities && c.abilities.wis);
  const luck = (c.resources || []).find(r => r.name === "Luck Points");
  if (luck && luck.max - luck.used > 0) {
    out.pre.push({ id: "lucky", label: "Lucky: Advantage", note: `${luck.max - luck.used} Luck Point${luck.max - luck.used === 1 ? "" : "s"} left`, adv: true, res: "Luck Points" });
  }
  const pb = pbOf(c.level), fury = (c.resources || []).find(r => r.name === "Fury of the Small");
  if (c.species === "Goblin" && !ctx.heal && (ctx.kind === "weapon" || ctx.kind === "spell") && fury && fury.max - fury.used > 0) {
    out.damage.push({ id: "fury", label: "Fury of the Small", flat: pb, note: `Target is larger than you. ${fury.max - fury.used} use${fury.max - fury.used === 1 ? "" : "s"} left`, res: "Fury of the Small" });
  }
  if (ctx.kind === "weapon" && ctx.melee) out.damage.push(...smiteRiders(c));
  if (ctx.kind === "weapon" && c.class === "Druid" && hasFeature(app, c, "Elemental Fury") && c.furyChoice !== "Potent Spellcasting") {
    out.damage.push({ id: "primal", label: "Primal Strike", dice: "1d8", types: ["cold", "fire", "lightning", "thunder"], note: "Cold, Fire, Lightning or Thunder. Once per turn, on a hit.", once: true });
  }
  if (ctx.kind === "spell" && ctx.cantrip && !ctx.heal && c.class === "Druid" && hasFeature(app, c, "Elemental Fury") && c.furyChoice === "Potent Spellcasting") {
    out.damage.push({ id: "potent", label: "Potent Spellcasting", flat: wis, note: "Add your Wisdom modifier to Druid cantrip damage." });
  }
  if (ctx.kind === "spell" && ctx.heal && starryOn(c)) {
    out.damage.push({ id: "chalice", label: "Chalice", type: "healing", dice: c.level >= 10 ? "2d8" : "1d8", flat: wis, note: "Starry Form: you or a creature within 30 feet also regains this much." });
  }
  return out;
}
