// Effects engine, phase 1: what features, feats, species traits and custom bonuses
// change on the sheet. An effect is { t: target, v: value, when?, lv?, name? }.
// Targets: hp.max, ac, speed, init, pp, save.<ab>, save.all, skill.<id>, skill.all,
// skill.nonprof, spell.dc, spell.atk. Values: a number, or { perLevel }, { prof },
// { halfProf }, { abil, min }, { steps: [[level, n], ...] }. No DOM in here. ASCII only.
// Book-derived effects live in the locked rules file (an `effects` list on the entry);
// homebrew effects sit inline in campaign.json; players add their own as custom bonuses.

import { conditionEffects } from "./conditions.js";
import { encumbranceEffects } from "./encumbrance.js";
import { live } from "./duration.js";
let SRC = () => null;
// fn returns { feats, classes, subclasses, species, items, effectsV } or null while rules are locked.
export function setEffectsSource(fn) { SRC = fn; }
export function effectsReady() { const s = SRC(); return !!(s && s.effectsV >= 1); }

const pbOf = l => Math.ceil((l || 1) / 4) + 1;
const modOf = s => Math.floor((Number(s || 10) - 10) / 2);
const baseName = n => String(n || "").replace(/\s*\(.*$/, "");

// ---- magic items as effect sources ----
// A worn or wielded item (or its weapon) can carry `effects` and `trackers`, the same JSON
// a feat or feature uses. An item effect self-scopes: an `atk`/`dmg` effect only touches rolls
// with that very item (unless it sets `allAttacks`), so a +1 sword never buffs your other hand.
// Items from the rules are looked up by name each time (js/magic.js has the format), so a correction reaches items a
// player already owns. Effects written on the item itself (homebrew) win.
const nameKey = n => String(n || "").toLowerCase().replace(/\u2019/g, "'").trim();
const MECH = ["effects", "trackers", "attune", "plus", "slot", "weapon", "uses", "casts", "picks"], DEFS = new WeakMap();
export function itemDef(it) {
  const s = SRC(), list = s && s.items;
  if (!it || !Array.isArray(list)) return null;
  let m = DEFS.get(list);
  if (!m) { m = new Map(); list.forEach(x => { if (x && x.name && MECH.some(k => x[k])) m.set(nameKey(x.name), x); }); DEFS.set(list, m); }
  return m.get(nameKey(it.ref || it.name)) || null;
}
// The chosen version of an item that comes in several (Ring of Resistance: Fire), or null.
export const itemPick = (def, it) => (def && def.picks && it && it.pick && def.picks.options.find(o => o.n === it.pick)) || null;
const plain = e => (e.op || "add") === "add" && !e.when && !e.rider;
function itemEffects(it) {
  const own = [].concat((it && it.effects) || [], (it && it.weapon && it.weapon.effects) || []);
  if (own.length) return own;
  const def = itemDef(it); if (!def) return own;
  let list = [].concat(def.effects || [], (itemPick(def, it) || {}).effects || []);
  // A bonus typed into the item by hand replaces the item's own, so nothing counts twice.
  if (it.acBonus || (it.magic && !it.weapon)) list = list.filter(e => !(e.t === "ac" && plain(e)));
  if (it.saveBonus) list = list.filter(e => !(e.t === "save.all" && plain(e)));
  return list;
}
function itemTrackers(it) {
  const own = [].concat((it && it.trackers) || [], (it && it.weapon && it.weapon.trackers) || []);
  if (own.length) return own;
  const def = itemDef(it); return def ? [].concat(def.trackers || [], (itemPick(def, it) || {}).trackers || []) : own;
}
export const needsAttune = it => !!it && (it.attune != null ? !!it.attune : !!(itemDef(it) || {}).attune);
const isWorn = (c, it) => Object.values((c && c.equipment) || {}).includes(it.id);
// Live when the item is worn or wielded; an attunement item, only while attuned (armor and shields also have to be worn).
export function itemActive(c, it) {
  if (!it) return false;
  if (!needsAttune(it)) return isWorn(c, it);
  return !!it.attuned && (isWorn(c, it) || !(it.armor || (!it.weapon && /\bshield\b/i.test(it.name || ""))));
}
// Charges belong to the item, so a rules item keeps its counter for as long as it is carried.
const itemCounts = (c, it) => (it.trackers || (it.weapon && it.weapon.trackers) ? itemActive(c, it) : !!itemDef(it));

// Effects engine. A Feature (feat, class/subclass feature, species trait, item, homebrew, or a
// player's custom bonus) carries `effects: [Effect]`. An Effect is
//   { t: target, op?: "add"|"set"|"max"|"min"|"adv"|"dis"|"reroll"|"grant", v?: Expr, when?: Cond, lv?: n, name?: label }
// Targets (stat):  ac  ac.base  speed  init  hp.max  pp  save.<ab>|save.all  skill.<id>|skill.all|skill.nonprof  spell.dc  spell.atk
// Targets (roll):  atk  dmg  check.<ab> (ability checks; skills also read their ability)  (use `when` with {attack:..} / {wield:..} to narrow them), plus save.* skill.* init for adv/dis
// Targets (floor): ac.floor op max = armor class is at least this (Barkskin).
// Targets (score): abil.<ab> adds to the ability score itself (a drain is a negative value); every modifier, save, skill and attack reads it through abilScore.
//   op max = the score is at least this (Gauntlets of Ogre Power). `cap` on an add: it cannot raise the score past this (Ioun Stone).
// Targets (other): prof adds to the Proficiency Bonus. hd.double = Hit Dice restore twice as much.
// An adv effect with `rider` is offered on the roll instead of applied (Advantage against spells); its `note` says when.
// Targets (ability): abil.alt, op grant, v:{abil:"dex"} = a weapon or Unarmed Strike may use that modifier instead when it is better (Dexterous Attacks); `when` {wield:"monk"} = simple melee or Light martial weapon
// Targets (grant): grant.resist.<type>  grant.immune.<type>  grant.vuln.<type>  grant.move.<fly|swim|climb|burrow>  (v: feet; `stack` on a sense adds to the best one)
//                   grant.prof.<skill|save|armor|weapon|tool>.<name>  grant.sense.<name>  grant.language.<name>
// Expr:   a number, or { perLevel } { lvl } { prof } { halfProf } { abil, min } { classLevel } { steps:[[lvl,n]..] }
//         { add:[..] } { mul:[a,b] } { half:e } { neg:e } { max:[..] } { min:[..] } { if:Cond, then:e, else:e }
//         dice (roll targets only): "1d8" or { dice:"1d4", steps:[[9,"2d4"],[16,"4d4"]] }
// Cond:   "armored"|"unarmored"|"notHeavy"|"unarmoredNoShield" (older strings) or
//         { all:[..] } { any:[..] } { not:c } { armor:"none|any|light|medium|heavy" } { shield:bool }
//         { wield:"melee|ranged|twoHanded|oneHanded|alone|light|finesse|thrown|versatile|dual|unarmed" } { abil:"str|dex|..." } { pick:[choiceLabel, option] } { attack:"melee|ranged|spell|weapon|unarmed|cantrip" }
//         (a species/feat/feature entry may also carry trackers:[{name,max:Expr,reset,lv?,when?}]; rider effects may carry res:"Tracker name")
//         { hpBelow:fraction } { level:{gte,lte} } { class:name } { toggle:id } { condition:name } { uses:{id,gte} }
//         { cast:true } (your spellcasting modifier) and { ctx:"speed" } are filled in when a spell or an item's power is applied (js/magic.js settleFx).
// The engine is the one place that knows how to read all this; the DM block editor will only ever
// write and read this same JSON. No DOM in here. ASCII only.

export const FX_TARGETS = [
  ["ac", "Armor Class"], ["speed", "Speed (ft)"], ["init", "Initiative"], ["hp.max", "Hit point maximum"], ["pp", "Passive Perception"],
  ["save.all", "All saving throws"], ["skill.all", "All skills"], ["spell.dc", "Spell save DC"], ["spell.atk", "Spell attack"]
];
const ABS = "str|dex|con|int|wis|cha";
const TARGET_RES = [new RegExp("^(check|abil)\\.(" + ABS + ")$"), /^(ac|ac\.base|ac\.floor|speed|init|hp\.max|pp|spell\.dc|spell\.atk|atk|dmg|unarmed|attacks|abil\.alt|prof|hd\.double)$/, new RegExp("^save\\.(all|" + ABS + ")$"), /^skill\.[a-z]+$/, /^skill\.(all|nonprof)$/,
  /^grant\.(resist|immune|vuln|move|prof|sense|language)\.[A-Za-z. ]+$/];
const OPS = ["add", "set", "max", "min", "adv", "dis", "reroll", "grant"];
const EXPR_KEYS = ["cast", "attuned", "ctx", "perLevel", "lvl", "prof", "halfProf", "abil", "classLevel", "steps", "add", "mul", "half", "neg", "max", "min", "if", "dice"];
const COND_KEYS = ["all", "any", "not", "armor", "shield", "wield", "attack", "hpBelow", "level", "class", "toggle", "condition", "uses", "abil", "pick", "via", "magic", "species", "base"];
const LEGACY_COND = ["armored", "unarmored", "notHeavy", "unarmoredNoShield"];

// Returns a list of problems (empty = valid). Used by the tests, the audit tool and the DM editor.
export function validateEffect(e) {
  const bad = [];
  if (!e || typeof e !== "object") return ["effect is not an object"];
  if (!TARGET_RES.some(r => r.test(String(e.t)))) bad.push("unknown target: " + e.t);
  const op = e.op || "add";
  if (!OPS.includes(op)) bad.push("unknown op: " + op);
  const exprOk = x => {
    if (typeof x === "number") return true;
    if (typeof x === "string") return /^-?\d*d\d+([+-]\d+)?$/.test(x); // "-1d4" is rolled and taken away (Bane)
    if (!x || typeof x !== "object") return false;
    const k = Object.keys(x).filter(y => EXPR_KEYS.includes(y));
    if (!k.length) return false;
    for (const key of k) {
      const v = x[key];
      if (key === "min" && x.abil && typeof v === "number") continue; // { abil, min } = at least this much
      if (["add", "max", "min"].includes(key)) { if (!Array.isArray(v) || !v.every(exprOk)) return false; }
      else if (key === "mul") { if (!Array.isArray(v) || v.length !== 2 || !v.every(exprOk)) return false; }
      else if (key === "half" || key === "neg") { if (!exprOk(v)) return false; }
      else if (key === "if") { if (!condOk(v) || !exprOk(x.then) || (x.else != null && !exprOk(x.else))) return false; }
    }
    return true;
  };
  const condOk = c => {
    if (c == null) return true;
    if (typeof c === "string") return LEGACY_COND.includes(c);
    if (typeof c !== "object") return false;
    const k = Object.keys(c);
    if (!k.length || !k.every(y => COND_KEYS.includes(y))) return false;
    if (c.all && !(Array.isArray(c.all) && c.all.every(condOk))) return false;
    if (c.any && !(Array.isArray(c.any) && c.any.every(condOk))) return false;
    if (c.not && !condOk(c.not)) return false;
    return true;
  };
  if (e.t === "unarmed") {
    const u = e.v;
    if (!u || typeof u !== "object" || (u.dice != null && !/^\d*d\d+$/.test(String(u.dice))) || (u.flat != null && typeof u.flat !== "number") || (u.abil != null && !new RegExp("^(cast|" + ABS + ")$").test(u.abil)) || (u.kind != null && !/^(Melee|Ranged)$/.test(u.kind))) bad.push("unarmed needs { dice, dtype?, abil? }");
    if (!condOk(e.when)) bad.push("bad condition");
    return bad;
  }
  if (op === "reroll") {
    const u = e.v;
    if (!u || typeof u !== "object" || typeof u.atMost !== "number" || (u.as != null && typeof u.as !== "number")) bad.push("reroll needs { atMost, as? }");
    if (!condOk(e.when)) bad.push("bad condition");
    return bad;
  }
  if (op === "add" || op === "set" || op === "max" || op === "min" || op === "reroll" || (op === "grant" && e.v != null)) { if (e.v == null || !exprOk(e.v)) bad.push("bad value"); }
  if (!condOk(e.when)) bad.push("bad condition");
  return bad;
}

const DICE_RE = /^(\d*)d(\d+)([+-]\d+)?$/;

// ---- values ----
export function evalExpr(v, c, ctx = {}) {
  if (typeof v === "number") return v;
  if (!v || typeof v !== "object") return 0;
  const L = c.level || 1, ev = x => evalExpr(x, c, ctx);
  if (v.ctx) return Number(ctx[v.ctx]) || 0;
  if (v.attuned) return Math.min(Number(v.attuned) || 0, (c.inventory || []).filter(it => it && it.attune && it.attuned).length);
  if (v.perLevel != null) return v.perLevel * L;
  if (v.lvl) return L;
  if (v.prof) return pbOf(L) * (v.prof === true ? 1 : v.prof);
  if (v.halfProf) return Math.floor(pbOf(L) / 2);
  if (v.abil) return Math.max(v.min == null ? -99 : v.min, modOf(abilScore(c, v.abil)));
  if (v.classLevel) return c.class === v.classLevel ? L : 0;
  if (v.steps) { let r = 0; v.steps.forEach(([lv, n]) => { if (L >= lv) r = n; }); return r; }
  if (v.add) return v.add.reduce((n, x) => n + ev(x), 0);
  if (v.mul) return ev(v.mul[0]) * ev(v.mul[1]);
  if (v.half != null) return Math.floor(ev(v.half) / 2);
  if (v.neg != null) return -ev(v.neg);
  if (v.max) return Math.max(...v.max.map(ev));
  if (v.min) return Math.min(...v.min.map(ev));
  if (v.if) return evalCond(v.if, ctx, c) ? ev(v.then) : (v.else == null ? 0 : ev(v.else));
  return 0;
}
export const resolveV = evalExpr; // older name

// Dice for roll targets: "1d8" (or a scaling { dice, steps }) -> "2d6" style string at this character's level; numbers stay numbers.
export function evalDice(v, c) {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && v.dice) { let r = v.dice; (v.steps || []).forEach(([lv, d]) => { if ((c.level || 1) >= lv) r = d; }); return r; }
  return null;
}
export function diceAverage(d) { const m = DICE_RE.exec(d || ""); return m ? (Number(m[1] || 1) * (Number(m[2]) + 1)) / 2 + Number(m[3] || 0) : 0; }

// ---- conditions ----
function norm(ctx) {
  const x = { ...ctx };
  if (x.armor == null) x.armor = !x.armored ? "none" : x.heavy ? "heavy" : (x.armorCat || "any");
  x.wield = x.wield || {};
  return x;
}
export function evalCond(w, ctx = {}, c = {}) {
  if (w == null) return true;
  const x = norm(ctx);
  if (typeof w === "string") {
    if (w === "armored") return x.armor !== "none";
    if (w === "unarmored") return x.armor === "none";
    if (w === "notHeavy") return x.armor !== "heavy";
    if (w === "unarmoredNoShield") return x.armor === "none" && !x.shield;
    return true;
  }
  if (w.all) return w.all.every(y => evalCond(y, ctx, c));
  if (w.any) return w.any.some(y => evalCond(y, ctx, c));
  if (w.not) return !evalCond(w.not, ctx, c);
  let ok = true;
  if (w.armor) ok = ok && (w.armor === "any" ? x.armor !== "none" : x.armor === w.armor);
  if (w.shield != null) ok = ok && !!x.shield === !!w.shield;
  if (w.wield) ok = ok && !!x.wield[w.wield];
  if (w.attack) ok = ok && ([].concat(x.attack || [])).includes(w.attack);
  if (w.abil) ok = ok && x.abil === w.abil;
  if (w.via) ok = ok && x.via === w.via;
  if (w.magic != null) ok = ok && !!x.magic === !!w.magic;
  if (w.pick) ok = ok && [].concat((c.choices || {})[w.pick[0]] || []).includes(w.pick[1]);
  if (w.hpBelow != null) ok = ok && (c.hp ? c.hp.cur / Math.max(1, c.hp.max) : 1) < w.hpBelow;
  if (w.level) ok = ok && (w.level.gte == null || (c.level || 1) >= w.level.gte) && (w.level.lte == null || (c.level || 1) <= w.level.lte);
  if (w.class) ok = ok && c.class === w.class;
  if (w.species) ok = ok && c.species === w.species;
  if (w.base) ok = ok && [].concat(w.base).includes(x.base);
  if (w.toggle) ok = ok && ((x.toggles || live(c.active).map(a => a.id)).some(id => String(id).includes(w.toggle)));
  if (w.condition) ok = ok && ((c.conditions || []).includes(w.condition) || (x.conditions || []).includes(w.condition));
  if (w.uses) { const r = (c.resources || []).find(q => q.name === w.uses.id); ok = ok && !!r && r.max - r.used >= (w.uses.gte == null ? 1 : w.uses.gte); }
  return ok;
}
export const whenOk = (w, ctx) => evalCond(w, ctx || {}, {}); // older name (no character)

// Every effect that applies to this character (conditions are checked later, with the armor in hand).
export function collectEffects(c) {
  const s = SRC(), out = [];
  const add = (label, list) => (list || []).forEach(e => { if (e && e.t && (e.lv || 0) <= (c.level || 1)) out.push({ ...e, src: e.name || label }); });
  live(c.spellfx).forEach(sf => (sf.effects || []).forEach(e => { if (e && e.t) out.push({ ...e, src: sf.name, spellfx: sf.id, temp: true, ...(sf.item && !e.allAttacks ? { item: sf.item } : {}) }); }));
  (c.custom || []).forEach(e => { if (e && e.t) out.push({ t: e.t, v: Number(e.v) || 0, src: e.label || "Custom", custom: true, id: e.id, temp: true }); });
  conditionEffects(c).forEach(e => out.push({ ...e, temp: true }));
  encumbranceEffects(c).forEach(e => out.push({ ...e, temp: true }));
  (c.inventory || []).forEach(it => {
    const on = itemActive(c, it), own = !on && it && it.weapon && !needsAttune(it); // a weapon in the bag still hits as itself once drawn
    if (on || own) itemEffects(it).forEach(e => { if (e && e.t && (e.lv || 0) <= (c.level || 1) && (on || ((e.t === "atk" || e.t === "dmg") && !e.allAttacks))) out.push({ ...e, src: e.name || it.name, item: it.id, temp: true }); });
  });
  if (!s) return out;
  (c.feats || []).forEach(f => { const b = baseName(f), e = s.feats.find(x => x.name === f) || s.feats.find(x => x.name === b); if (e) add(b, e.effects); const opt = (/\((.+)\)$/.exec(f) || [])[1], oe = opt && s.feats.find(x => x.name === opt); if (oe) add(opt, oe.effects); });
  const cls = s.classes.find(x => x.name === c.class);
  ((cls && cls.features) || []).forEach(f => { if (f.lv <= (c.level || 1)) add(f.name, f.effects); });
  const sub = c.subclass ? s.subclasses.find(x => x.name === c.subclass) : null;
  ((sub && sub.features) || []).forEach(f => { if (f.lv <= (c.level || 1)) add(f.name, f.effects); });
  const sp = s.species.find(x => x.name === c.species);
  if (sp) add(sp.name, sp.effects);
  const sig = e => [e.t, e.op || "add", e.src, JSON.stringify(e.v), JSON.stringify(e.when)].join("|"), own = new Set(out.filter(e => !e.item).map(sig));
  return out.filter(e => !(e.item && e.name && own.has(sig(e)))); // one bonus with the same name counts once, wherever it is written
}

const applies = (e, c, ctx) => evalCond(e.when, ctx, c);

// [{ src, v }] of the plain "add" effects for the given targets, conditions applied.
export function fxList(c, targets, ctx = {}) {
  const want = [].concat(targets);
  return collectEffects(c).filter(e => want.includes(e.t) && (e.op || "add") === "add" && applies(e, c, ctx))
    .map(e => ({ src: e.src, v: evalExpr(e.v, c, ctx), custom: e.custom, id: e.id, when: e.when }));
}
// Effective ability score: the saved score, plus abil.<ab> effects, or the score an item sets when that is better. Kept within 1-30.
export function abilScore(c, ab) {
  const base = Number(((c && c.abilities) || {})[ab] || 10);
  const list = collectEffects(c).filter(e => e.t === "abil." + ab && applies(e, c, {}));
  if (!list.length) return base;
  const v = e => evalExpr(e.v, c), adds = list.filter(e => (e.op || "add") === "add");
  let s = base + adds.filter(e => e.cap == null).reduce((n, e) => n + v(e), 0);
  adds.filter(e => e.cap != null).forEach(e => { s = Math.max(s, Math.min(e.cap, s + v(e))); });
  list.filter(e => e.op === "max" || e.op === "set").forEach(e => { s = Math.max(s, v(e)); });
  return Math.max(1, Math.min(30, s));
}
export const fxSum = list => list.reduce((n, x) => n + x.v, 0);

// A stat with formulas: "set" replaces the base, "max"/"min" pick the better/worse of base and formula, then "add" bonuses stack.
// Returns { total, parts: [[source, value]] } (parts is for the breakdown screen).
export function fxStat(c, target, base, ctx = {}) {
  const list = collectEffects(c).filter(e => e.t === target && applies(e, c, ctx));
  let total = base; const parts = [];
  list.filter(e => e.op === "set").forEach(e => { total = evalExpr(e.v, c, ctx); parts.push([e.src + " (sets)", total]); });
  list.filter(e => e.op === "max").forEach(e => { const v = evalExpr(e.v, c, ctx); if (v > total) { total = v; parts.push([e.src + " (better base)", v]); } });
  list.filter(e => e.op === "min").forEach(e => { const v = evalExpr(e.v, c, ctx); if (v < total) { total = v; parts.push([e.src + " (cap)", v]); } });
  list.filter(e => (e.op || "add") === "add").forEach(e => { const v = evalExpr(e.v, c, ctx); total += v; parts.push([e.src, v]); });
  return { total, parts };
}

// A damage effect may carry dtype ("fire") when its extra damage is not the weapon's own type.
// Things that change a ROLL: flat bonuses, bonus dice, advantage, disadvantage, rerolls.
// target: "atk" | "dmg" | "init" | "save.dex" | "skill.stealth" ... ; ctx says what kind of attack/weapon this roll is.
export function rollMods(c, target, ctx = {}) {
  const out = { flat: 0, dice: [], adv: [], dis: [], reroll: [], parts: [], riders: [], opts: [] };
  const weaponTarget = target === "atk" || target === "dmg";
  collectEffects(c).filter(e => e.t === target && applies(e, c, ctx) && (!e.item || !weaponTarget || e.allAttacks || ctx.itemId === e.item)).forEach(e => {
    const op = e.op || "add";
    // rider: the player decides on the roll (once-per-turn extras, "if thrown", "if within 5 feet")
    if (e.rider && op === "add") { const d = evalDice(e.v, c); out.riders.push({ src: e.src, dice: d || null, flat: d ? 0 : evalExpr(e.v, c, ctx), once: !!e.once, note: e.note || "", res: e.res || null, ...(e.resn ? { resn: e.resn } : {}), dtype: e.dtype || "" }); return; }
    if (e.rider && op === "adv") { out.opts.push({ src: e.src, note: e.note || "", adv: true }); return; }
    if (op === "adv") out.adv.push(e.src);
    else if (op === "dis") out.dis.push(e.src);
    else if (op === "reroll") out.reroll.push({ src: e.src, ...(typeof e.v === "object" ? e.v : {}) });
    else if (op === "add") {
      const d = evalDice(e.v, c);
      if (d) { out.dice.push({ src: e.src, dice: d, once: !!e.once, dtype: e.dtype || "" }); out.parts.push([e.src, d]); }
      else { const v = evalExpr(e.v, c, ctx); out.flat += v; out.parts.push([e.src, v]); }
    }
  });
  return out;
}

// A tracker's rest type can change with level (Bardic Inspiration comes back on a Short Rest from level 5): resetAt [[level, "short"]].
function resetFor(t, level) { let r = t.reset || "long"; (t.resetAt || []).forEach(([lv, x]) => { if (level >= lv) r = x; }); return r; }
// Limited-use trackers an entry asks for: `trackers: [{name, max: Expr, reset: "long"|"short", lv?, when?, note?}]`.
export function trackersOf(c) {
  const s = SRC(), out = [];
  const add = (label, list) => (list || []).forEach(t => { if (t && t.name && (t.lv || 0) <= (c.level || 1) && evalCond(t.when, {}, c)) out.push({ ...t, reset: resetFor(t, c.level || 1), max: Math.max(1, evalExpr(t.max == null ? 1 : t.max, c)) }); });
  (c.inventory || []).forEach(it => { if (it && itemCounts(c, it)) { const from = out.length; add(it.name, itemTrackers(it)); out.slice(from).forEach(t => { t.item = it.id; }); } });
  if (!s) return out;
  (c.feats || []).forEach(f => { const b = baseName(f), e = s.feats.find(x => x.name === f) || s.feats.find(x => x.name === b); if (e) add(b, e.trackers); });
  const cls = s.classes.find(x => x.name === c.class);
  ((cls && cls.features) || []).forEach(f => { if (f.lv <= (c.level || 1)) add(f.name, f.trackers); });
  const sub = c.subclass ? s.subclasses.find(x => x.name === c.subclass) : null;
  ((sub && sub.features) || []).forEach(f => { if (f.lv <= (c.level || 1)) add(f.name, f.trackers); });
  const sp = s.species.find(x => x.name === c.species);
  if (sp) add(sp.name, sp.trackers);
  return out;
}

// Resistances, immunities, senses, languages and proficiencies a character has: ["fire", ...] or [{name, v}].
export function grantsOf(c, kind, ctx = {}) {
  const out = [], more = [];
  collectEffects(c).filter(e => (e.op === "grant" || String(e.t).startsWith("grant.")) && String(e.t).startsWith("grant." + kind + ".") && applies(e, c, ctx))
    .forEach(e => {
      const name = String(e.t).slice(("grant." + kind + ".").length), v = e.v == null ? null : evalExpr(e.v, c, ctx);
      const same = x => x.name.toLowerCase() === name.toLowerCase(), had = out.find(same);
      if (e.stack) more.push({ name, v, src: e.src });
      else if (!had) out.push({ name, v, src: e.src });
      else if (v != null && v > (had.v || 0)) { had.v = v; had.src = e.src; } // the best range counts
    });
  more.forEach(m => { const had = out.find(x => x.name === m.name); if (had && had.v != null) had.v += m.v; else if (!had) out.push(m); });
  return out;
}

// What a feat adds to the hit point maximum at a given level (for the level-up preview).
export function featHpGain(feat, level) {
  return ((feat && feat.effects) || []).filter(e => e.t === "hp.max").reduce((n, e) => n + resolveV(e.v, { level, abilities: {} }), 0);
}

// ---- Hit points: max = dice + Con per level + effects + hand adjustment ----
export function hpParts(c) {
  const level = c.level || 1, con = modOf(abilScore(c, "con"));
  const fx = fxList(c, "hp.max");
  const base = c.hp.base == null ? 0 : c.hp.base, adjust = c.hp.adjust || 0;
  const parts = [["Hit dice", base], [`Constitution (${con >= 0 ? "+" : ""}${con} x level ${level})`, con * level], ...fx.map(x => [x.src, x.v])];
  if (adjust) parts.push(["Set by hand", adjust]);
  return { parts, total: Math.max(1, parts.reduce((n, p) => n + p[1], 0)) };
}

const TOUGH_OLD = /Hit Point maximum increases by an amount equal to twice your character level/i;

// Recomputes hp.max. Returns true when something changed. Characters made before this engine
// get their dice total worked out once from the old stored maximum.
export function syncHp(c) {
  if (!c || !c.hp || !effectsReady()) return false;
  const s = SRC(), level = c.level || 1, con = modOf(abilScore(c, "con"));
  let changed = false;
  if (c.hp.base == null) {
    const toughOld = (c.feats || []).reduce((n, f) => { const e = s.feats.find(x => x.name === f) || s.feats.find(x => x.name === baseName(f)); return n + (e && TOUGH_OLD.test(e.text || "") ? 2 * level : 0); }, 0);
    c.hp.base = c.hp.max - con * level - toughOld; c.hp.adjust = 0; changed = true;
  }
  const max = hpParts(c).total;
  if (max !== c.hp.max) {
    const diff = max - c.hp.max;
    c.hp.max = max;
    if (c.hp.cur > 0 && diff > 0) c.hp.cur += diff;
    c.hp.cur = Math.max(0, Math.min(max, c.hp.cur));
    changed = true;
  }
  return changed;
}

// Unarmed Strike profiles the character has: the basic 1 + Str, plus any a trait or feat grants
// ({ t:"unarmed", op:"grant", v:{ dice, dtype, abil, flat } }). Each is { src, dice, dtype, abil }.
// Other abilities a weapon or Unarmed Strike may swing with (the better modifier wins).
export function abilAlts(c, ctx = {}) {
  return collectEffects(c).filter(e => e.t === "abil.alt" && applies(e, c, ctx)).map(e => e.v && e.v.abil).filter(Boolean);
}
export function unarmedOptions(c, ctx = {}) {
  return collectEffects(c).filter(e => e.t === "unarmed" && applies(e, c, ctx))
    .map(e => ({ src: e.src, dice: evalDice(e.v, c) || null, flat: e.v.flat || 0, dtype: e.v.dtype || "bludgeoning", abil: e.v.abil || "str", separate: !!e.v.separate, kind: e.v.kind === "Ranged" ? "Ranged" : "Melee", range: e.v.range || "" }));
}
