// Bestiary tab: filtering, sorting and group building (pure, no DOM). ASCII only.
// Traits (Flies, Ranged, ...) are the app's reading of each stat block; habitats and tags are the DM's own.
import { partyBudget } from "./dmmode.js";

export const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
export const HABITATS = ["Arctic", "Coast", "Desert", "Forest", "Grassland", "Hill", "Mountain", "Swamp", "Underdark", "Underwater", "Urban", "Planar"];
export const SORTS = [["cr", "CR"], ["name", "Name"], ["hp", "HP"], ["ac", "AC"]];
export const TRAITS = [["fly", "Flies"], ["swim", "Swims"], ["climb", "Climbs"], ["burrow", "Burrows"], ["ranged", "Ranged"], ["spells", "Spells"], ["legend", "Legendary"]];

export const crNum = cr => (cr === "1/8" ? 0.125 : cr === "1/4" ? 0.25 : cr === "1/2" ? 0.5 : cr === "" || cr == null ? -1 : Number(cr));
const lists = m => [m.traits, m.actions, m.bonus, m.reactions, m.legendary].map(l => l || []);
const cache = new WeakMap();
export function traitsOf(m) {
  if (!m) return {};
  let t = cache.get(m);
  if (!t) {
    const sp = String(m.speed || ""), all = [].concat(...lists(m));
    t = { fly: /\bfly\b/i.test(sp), swim: /\bswim\b/i.test(sp), climb: /\bclimb\b/i.test(sp), burrow: /\bburrow\b/i.test(sp),
      ranged: (m.actions || []).some(e => /(Ranged|Melee or Ranged) Attack Roll/.test(e.d)),
      spells: all.some(e => /spellcasting/i.test(e.n)), legend: !!(m.legendary && m.legendary.length) };
    cache.set(m, t);
  }
  return t;
}
const texts = new WeakMap();
function textOf(m) {
  let t = texts.get(m);
  if (t == null) { t = [].concat(...lists(m)).map(e => e.n + " " + e.d).join(" ").toLowerCase(); texts.set(m, t); }
  return t;
}
// list: entries {id, name, type, size, cr, hp, ac, book, block}. marks: {id: {pin, tags, note}}.
export function filterBestiary(list, f, marks = {}) {
  const k = String(f.q || "").trim().toLowerCase();
  const lo = f.crMin === "" || f.crMin == null ? -Infinity : crNum(f.crMin), hi = f.crMax === "" || f.crMax == null ? Infinity : crNum(f.crMax);
  const dir = f.desc ? -1 : 1, by = f.sort || "cr";
  return list.filter(m => {
    const mk = marks[m.id] || {}, n = crNum(m.cr);
    if (f.view === "pins" && !mk.pin) return false;
    if (n < lo || n > hi) return false;
    if (f.mtype && m.type !== f.mtype) return false;
    if (f.size && m.size !== f.size) return false;
    if (f.src && f.src !== "all" && m.book !== f.src) return false;
    if (f.tag && !(mk.tags || []).includes(f.tag)) return false;
    if ((f.traits || []).some(t => !traitsOf(m.block)[t])) return false;
    if (!k) return true;
    return m.name.toLowerCase().includes(k) || String(m.type || "").toLowerCase().includes(k) || String(mk.note || "").toLowerCase().includes(k) || (!!f.deep && !!m.block && textOf(m.block).includes(k));
  }).sort((a, b) => {
    const d = by === "name" ? a.name.localeCompare(b.name) : by === "cr" ? crNum(a.cr) - crNum(b.cr) : a[by] - b[by];
    return d * dir || a.name.localeCompare(b.name);
  });
}
export const avgLevel = levels => (levels.length ? Math.round(levels.reduce((s, v) => s + v, 0) / levels.length) : 1);
export function sample(list, n, rng = Math.random) {
  const pool = list.slice(), out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}
// Walks 5 ft. or less and swims: no use on land.
export const waterOnly = m => { const sp = String((m && m.speed) || ""); return /\bswim\b/i.test(sp) && parseInt(sp, 10) <= 5; };
// A random group of one or two kinds that fits the XP budget, the second kind sharing the first one's type when it can. No CR above the party's level, at most two creatures per character.
export function buildGroup(list, levels, diff, rng = Math.random, { water = false } = {}) {
  const budget = partyBudget(levels, diff), top = avgLevel(levels), cap = levels.length * 2;
  const pool = list.filter(m => m.xp > 0 && m.xp <= budget && crNum(m.cr) <= top && (water || !waterOnly(m.block)));
  if (!pool.length || !cap) return [];
  const tries = [];
  for (let i = 0; i < 60; i++) {
    const [a] = sample(pool, 1, rng), kin = pool.filter(m => m !== a && a.type && m.type === a.type);
    const [b] = sample(kin.length ? kin : pool.filter(m => m !== a), 1, rng); let left = budget - a.xp, count = 1;
    const out = [{ m: a, qty: 1 }];
    if (b && b.xp <= left && count < cap) {
      const qty = Math.min(cap - count, Math.floor(left / b.xp), 1 + Math.floor(rng() * cap));
      out.push({ m: b, qty }); left -= qty * b.xp; count += qty;
    }
    const more = Math.min(cap - count, Math.floor(left / a.xp)); out[0].qty += more; left -= more * a.xp;
    tries.push({ out, used: (budget - left) / budget });
  }
  const good = tries.filter(t => t.used >= 0.8);
  const pick = good.length ? good[Math.floor(rng() * good.length)] : tries.sort((x, y) => y.used - x.used)[0];
  return pick.out.map(x => ({ id: x.m.id, qty: x.qty }));
}
// 2024 DMG cautions: a CR above the party's level, or more than two creatures per character.
export function cautions(levels, picks) {
  const out = [], top = avgLevel(levels), n = picks.reduce((s, p) => s + p.qty, 0);
  if (picks.some(p => crNum(p.cr) > top)) out.push("CR above party level");
  if (n > levels.length * 2) out.push("Over 2 per player");
  return out;
}
