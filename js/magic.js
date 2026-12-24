// Magic items: what the rules data says an item does, and the choices that belong to one item. Pure, no DOM, ASCII only.
// A rules item may carry (tools/apply-item-effects.mjs writes them, js/effects.js reads effects and trackers):
//   attune   true: it needs attunement
//   plus     the bonus of a magic weapon or suit of armor (goes in its Magic + field)
//   slot     where it is worn when its name does not say ("none": it is carried, not worn)
//   on       the weapon or armor it is made from; without it the item's type is read ("Weapon (Any Melee Weapon)")
//   weapon   changes to that weapon's own numbers (Sun Blade: Radiant, Finesse)
//   effects, trackers   as on a feat. A tracker may carry regain ("1d6+1": what a long rest gives back instead of all),
//            reset "none" (it never refills by itself) and brk (roll a d20 on the last charge; on a 1 the item is gone)
//   picks    { label, options: [{ n, effects, trackers, uses, casts }] }: an item that comes in versions
//   uses     [{ n, c: cost, ch: charges, r: tracker, fx: effects, mins, temp, heal, roll, perm, slot, strike, scope, note }]
//   casts    [{ s: spell, ch, lv, up: most charges, dc, atk, r, note }]
//   drink    true: using it uses it up
// On the character's item: ref (the rules name, once it has a name of its own), pick (the version), weapon.base.
import { itemDef, itemPick, itemActive, needsAttune, evalExpr } from "./effects.js";
import { ARMOR } from "./gear.js";

export { itemDef, itemPick, needsAttune };
const flip = n => String(n).replace(/^([^,]+), (.+)$/, "$2 $1"); // "Crossbow, Light" -> "Light Crossbow"

// The weapons or armors this item can be made from: { kind, names } or null when it is neither.
export function baseChoices(def, weapons = []) {
  if (!def) return null;
  if (def.on) return { kind: "weapon", names: [].concat(def.on) };
  const type = String(def.type || ""), m = /^(Weapon|Armor) \(([^)]+)\)$/.exec(type);
  if (/^Staff$/.test(type)) return { kind: "weapon", names: ["Quarterstaff"] };
  if (!m || /shield|ammunition|^(?:uncommon|rare|very rare|legendary)$/i.test(m[2])) return null;
  if (m[1] === "Armor") {
    const all = Object.keys(ARMOR).filter(a => ARMOR[a].base != null);
    return { kind: "armor", names: /^any\b/i.test(m[2]) ? all : all.filter(a => new RegExp("(^|, |or )" + a + "($|,| or)", "i").test(m[2])) };
  }
  if (/^any melee/i.test(m[2])) return { kind: "weapon", names: weapons.filter(w => w.kind !== "Ranged").map(w => w.name) };
  if (/^any\b/i.test(m[2])) return { kind: "weapon", names: weapons.map(w => w.name) };
  return { kind: "weapon", names: m[2].split(/,\s*(?:or\s+)?|\s+or\s+/).map(x => x.trim()).filter(Boolean) };
}
const hasBase = (it, b) => (b.kind === "weapon" ? !!it.weapon : !!(it.armor && it.armor.type));

// "Weapon +1" made from a Longsword is a Longsword +1; a Flame Tongue is a Flame Tongue (Longsword).
export function madeName(name, base) {
  const b = flip(base);
  if (/^(Weapon|Armor)\b/.test(name)) return name.replace(/^(Weapon|Armor)\b/, b);
  return `${name} (${b})`;
}
export function applyBase(it, base, weapons = []) {
  const def = itemDef(it), b = baseChoices(def, weapons); if (!b || !b.names.includes(base)) return false;
  const own = it.name === def.name || (it.ref && it.made === it.name);
  if (b.kind === "weapon") {
    const w = weapons.find(x => x.name === base); if (!w) return false;
    const was = it.weapon || {};
    it.weapon = { dice: w.dice, dtype: w.dtype || "", kind: w.kind || "Melee", props: w.props || "", mastery: w.mastery || "", cat: w.cat || "", ability: was.ability || null,
      ...(def.weapon || {}), magic: Math.max(Number(def.plus) || 0, Number(it.magic) || 0), base: w.name };
    if (w.ammoMax) it.weapon.ammo = { cur: w.ammoMax, max: w.ammoMax, name: w.ammoName || "Ammo" };
    delete it.magic; if (it.slot) delete it.slot;
  } else { it.armor = { type: base }; if (def.plus && !it.magic) it.magic = def.plus; }
  it.ref = def.name;
  if (own && b.names.length > 1) { it.name = madeName(def.name, base) + (it.pick && it.name.endsWith(`: ${it.pick}`) ? `: ${it.pick}` : ""); it.made = it.name; }
  return true;
}
export function applyPick(it, name) {
  const def = itemDef(it); if (!def || !def.picks || !def.picks.options.some(o => o.n === name)) return false;
  const own = it.name === def.name || (it.ref && it.made === it.name), bare = String(it.name).replace(/: [^:]+$/, "");
  it.pick = name; it.ref = def.name;
  if (own) { it.name = `${bare}: ${name}`; it.made = it.name; }
  return true;
}
// Fills in what follows from the item itself: attunement, and the weapon of an item that comes as only one. Safe to repeat.
export function linkItem(it, weapons = []) {
  const def = it && itemDef(it); if (!def) return it;
  // Versions before 0.2.23 gave every magic item from the rules a +1 it does not have.
  if (!it.linked) { if (it.magic === 1 && !it.weapon && !/\+1$/.test(it.name)) delete it.magic; it.linked = true; }
  if (def.attune && it.attune == null) it.attune = true;
  const b = baseChoices(def, weapons);
  if (b && b.names.length === 1 && !hasBase(it, b)) applyBase(it, b.names[0], weapons);
  return it;
}
// Items saved before the app knew what they do. An item already worn counts as attuned while there is room, so nothing is lost.
export function linkItems(c, weapons = []) {
  const eq = Object.values(c.equipment || {});
  (c.inventory || []).forEach(it => {
    const fresh = it && !it.linked && it.attuned == null; linkItem(it, weapons);
    if (fresh && it.attune && eq.includes(it.id) && c.inventory.filter(x => x.attuned).length < 3) it.attuned = true;
  });
  return c;
}
// Choices still open: [{ key: "base"|"pick", label, options: [{ v, sub }] }]. `all` lists them even when made.
export function setupGroups(it, weapons = [], all = false) {
  const def = itemDef(it), out = []; if (!def) return out;
  const b = baseChoices(def, weapons);
  if (b && b.names.length > 1 && (all || !hasBase(it, b))) out.push({ key: "base", kind: b.kind, label: b.kind === "weapon" ? "Weapon" : "Armor", now: b.kind === "weapon" ? (it.weapon || {}).base : (it.armor || {}).type,
    options: b.names.map(n => { const w = weapons.find(x => x.name === n), a = ARMOR[n]; return { v: n, name: flip(n), sub: w ? [`${w.dice} ${String(w.dtype || "").toLowerCase()}`, w.props].filter(x => x && x !== "N/A").join(", ") : a ? `${a.cat}, AC ${a.base}${a.dexCap == null ? " + Dex" : a.dexCap ? " + Dex (max 2)" : ""}` : "" }; }) });
  if (def.picks && (all || !itemPick(def, it))) out.push({ key: "pick", label: def.picks.label, now: it.pick, options: def.picks.options.map(o => ({ v: o.n, name: o.n, effects: o.effects || (o.uses || []).flatMap(u => u.fx || []) })) });
  return out;
}
export const needsSetup = (it, weapons) => setupGroups(it, weapons).length > 0;

const counter = (c, name) => (c.resources || []).find(r => r.name === name);
// Everything the item lets you do now: uses and spells, with the charges they need.
//   { i, kind: "use"|"cast", n, cost, ch, r, left, max, block, ...the entry itself }
export function itemUses(c, it, spellCost) {
  const def = itemDef(it); if (!def) return [];
  const opt = itemPick(def, it) || {}, tr = [].concat(def.trackers || [], opt.trackers || []), first = tr[0] && tr[0].name;
  const waits = needsAttune(it) && !it.attuned ? "Attune first" : "";
  const row = (x, i, kind) => {
    const r = x.r || (x.ch ? first : ""), res = r ? counter(c, r) : null, ch = x.ch == null ? (x.r ? 1 : 0) : x.ch, left = res ? res.max - res.used : null;
    return { ...x, i, kind, n: x.n || x.s, cost: x.c || (kind === "cast" ? (spellCost && spellCost(x.s)) || "Action" : "Action"), ch, r, left, max: res ? res.max : null,
      block: waits || (ch > 0 && left != null && left < ch ? (left > 0 ? `Needs ${ch} charges` : tr.some(t => t.name === r && (t.max || 1) > 1) ? "No charges left" : "Used. Back after a long rest") : "") };
  };
  return [...[].concat(def.uses || [], opt.uses || []).map((x, k) => row(x, "u" + k, "use")), ...[].concat(def.casts || [], opt.casts || []).map((x, k) => row(x, "c" + k, "cast"))];
}
export const isDrink = it => !!(itemDef(it) || {}).drink;
// Spends charges. True when that was the last one of an item that can break.
export function spendCharges(c, it, name, n) {
  const r = counter(c, name); if (!r || !(n > 0)) return false;
  r.used = Math.min(r.max, r.used + n);
  const def = itemDef(it) || {}, t = [].concat(def.trackers || [], (itemPick(def, it) || {}).trackers || []).find(x => x.name === name);
  return !!(t && t.brk && r.used >= r.max);
}
// The charge count also lives on the item, so an item put in a chest or handed back keeps it.
export function keepCharges(c) {
  (c.resources || []).forEach(r => { if (!r.item) return; const it = (c.inventory || []).find(x => x.id === r.item); if (it) { if (r.used) it.spent = { ...(it.spent || {}), [r.name]: r.used }; else if (it.spent) { delete it.spent[r.name]; if (!Object.keys(it.spent).length) delete it.spent; } } });
}
// Values that count from the moment of use ("your Speed is doubled") become plain numbers then.
export const settleFx = (list, ctx) => (list || []).map(e => (e.v && typeof e.v === "object" && JSON.stringify(e.v).includes('"ctx"') ? { ...e, v: Math.floor(evalExpr(e.v, ctx.c || {}, ctx)) } : { ...e }));
export const lasts = mins => (!mins ? "" : mins >= 60 ? `${mins / 60} hour${mins === 60 ? "" : "s"}` : `${mins} minute${mins === 1 ? "" : "s"}`);
export { itemActive };
