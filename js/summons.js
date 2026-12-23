// Summons: creatures a spell puts under your control, tracked on the character (c.summons). Pure; ASCII only.
// A summon is a fight row (dmmode makeRow shape) plus { spell, slot, bound, cust }.
//   bound = the spell needs your concentration, so the summon ends with it.
//   mid   = library stat block id, or "" for a custom one (cust = { size, speed, atk: [{n, b, d, t}] }).
import { makeRow, damage, heal, setTemp } from "./dmmode.js";

const key = n => String(n || "").toLowerCase().replace(/[\u2018\u2019'`]/g, "");
// Spells that bring a creature with its own hit points. opts = library stat blocks that fit; stat = the book stat block the spell names;
// ac/hp = numbers the spell text itself gives; hpFrom = a rule written as "equal to your Hit Point maximum" (max) or half of it (half).
export const SUMMON_SPELLS = {
  "Find Familiar": { stat: "Familiar", opts: ["Bat", "Cat", "Frog", "Hawk", "Lizard", "Octopus", "Owl", "Rat", "Raven", "Spider", "Weasel"] },
  "Find Steed": { stat: "Otherworldly Steed" },
  "Summon Beast": { stat: "Bestial Spirit" }, "Summon Plant": { stat: "Plant Spirit" }, "Summon Fey": { stat: "Fey Spirit" },
  "Summon Undead": { stat: "Undead Spirit" }, "Summon Aberration": { stat: "Aberrant Spirit" }, "Summon Construct": { stat: "Construct Spirit" },
  "Summon Elemental": { stat: "Elemental Spirit" }, "Summon Celestial": { stat: "Celestial Spirit" }, "Summon Fiend": { stat: "Fiendish Spirit" },
  "Summon Dragon": { stat: "Draconic Spirit" },
  "Animate Objects": { stat: "Animated Object", max: 10 },
  "Giant Insect": { stat: "Giant Insect", opts: ["Giant Centipede", "Giant Spider", "Giant Wasp"] },
  "Phantom Steed": { stat: "Riding Horse", opts: ["Riding Horse"] },
  "Homunculus Servant": { stat: "Homunculus Servant", opts: ["Homunculus"] },
  "Animate Dead": { stat: "Skeleton or Zombie", opts: ["Skeleton", "Zombie"], max: 10 },
  "Create Undead": { stat: "Ghoul, Ghast, Wight or Mummy", opts: ["Ghoul", "Ghast", "Wight", "Mummy"], max: 3 },
  "Unseen Servant": { stat: "Unseen Servant", ac: 10, hp: 1 },
  "Bigby's Hand": { stat: "Bigby's Hand", ac: 20, hpFrom: "max" },
  "Simulacrum": { stat: "Simulacrum", hpFrom: "half" }
};
const BY_KEY = Object.fromEntries(Object.keys(SUMMON_SPELLS).map(n => [key(n), n]));
export const entryFor = name => { const k = BY_KEY[key(name)]; return k ? { name: k, ...SUMMON_SPELLS[k] } : null; };
export const isSummonSpell = name => !!BY_KEY[key(name)];
// Stat blocks the spells name that the rules file does not have, so the player types the numbers.
export function missingStats(library) {
  const have = new Set(((library && library.monsters) || []).map(m => key(m.name)));
  return Object.keys(SUMMON_SPELLS).map(n => ({ spell: n, ...SUMMON_SPELLS[n] })).filter(e => !(e.opts || []).some(o => have.has(key(o))) && !have.has(key(e.stat)));
}

const num = (v, lo, hi, d) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const str = (v, n) => String(v == null ? "" : v).slice(0, n);
export const MAX_SUMMONS = 12;

function cleanCust(x) {
  if (!x || typeof x !== "object") return null;
  const atk = (Array.isArray(x.atk) ? x.atk : []).slice(0, 4).map(a => ({ n: str(a && a.n, 40) || "Attack", b: num(a && a.b, -5, 30, 0), d: /^\d*d\d+([+-]\d+)?$/.test(String(a && a.d || "").replace(/\s+/g, "")) ? String(a.d).replace(/\s+/g, "") : "", t: str(a && a.t, 20) })).filter(a => a.d);
  return { size: str(x.size, 12) || "Medium", speed: str(x.speed, 60) || "30 ft.", atk };
}
// One saved summon, from anything.
export function cleanOne(o) {
  if (!o || typeof o !== "object") return null;
  const r = makeRow({ ...o, kind: "mon", name: str(o.name, 60), hp: o.hp, cur: o.cur, conc: false, ally: true });
  return { ...r, spell: str(o.spell, 60), slot: num(o.slot, 0, 9, 0), bound: !!o.bound, cust: o.mid ? null : cleanCust(o.cust), at: num(o.at, 0, 4e12, 0) };
}
export const clean = list => (Array.isArray(list) ? list : []).map(cleanOne).filter(Boolean).slice(0, MAX_SUMMONS);

// New summons from the add form: n copies, numbered when more than one.
export function build(f, now = Date.now()) {
  const n = num(f.count, 1, 10, 1), out = [];
  for (let i = 1; i <= n; i++) out.push(cleanOne({ id: "", name: n > 1 ? `${f.name} ${i}` : f.name, mid: f.mid || "", hp: f.hp, cur: f.hp, ac: f.ac, bonus: f.bonus || 0, spell: f.spell || "", slot: f.slot || 0, bound: !!f.bound, cust: f.mid ? null : f.cust, at: now }));
  return out.filter(Boolean);
}
// Add as many as fit. Returns how many were added.
export function add(c, rows) {
  c.summons = Array.isArray(c.summons) ? c.summons : [];
  let k = 0; rows.forEach(r => { if (c.summons.length < MAX_SUMMONS) { c.summons.push(r); k++; } });
  return k;
}
export const find = (c, id) => (c.summons || []).find(s => s.id === id) || null;
export function dismiss(c, id) { const i = (c.summons || []).findIndex(s => s.id === id); if (i < 0) return null; return { row: c.summons.splice(i, 1)[0], i }; }
// Summons whose spell no longer has your concentration.
export const lapsed = c => (c.summons || []).filter(s => s.bound && s.spell && c.concentration !== s.spell);
export function endLapsed(c) {
  const gone = lapsed(c); if (!gone.length) return [];
  const ids = new Set(gone.map(s => s.id)); c.summons = c.summons.filter(s => !ids.has(s.id)); return gone;
}
export const hit = (r, n) => damage(r, n);
export const mend = (r, n) => heal(r, n);
export const temp = (r, n) => setTemp(r, n);
// Set the numbers by hand: max HP, current HP, AC, name.
export function edit(r, o) {
  if (o.name != null) r.name = str(o.name, 60) || r.name;
  if (o.hp != null) r.hp = num(o.hp, 1, 99999, r.hp);
  if (o.cur != null) r.cur = num(o.cur, 0, r.hp, r.cur);
  r.cur = Math.min(r.cur, r.hp);
  if (o.ac != null) r.ac = num(o.ac, 0, 60, r.ac);
  r.out = r.cur === 0;
  return r;
}
// A stat block for a summon the rules file has no block for: the numbers the player typed, one line per attack so each rolls.
export function synthMon(r) {
  const x = r.cust || { size: "Medium", speed: "30 ft.", atk: [] };
  const avg = d => { const m = /^(\d*)d(\d+)([+-]\d+)?$/.exec(d); return m ? Math.floor((+(m[1] || 1)) * (+m[2] + 1) / 2 + (m[3] ? +m[3] : 0)) : 0; };
  const sg = b => (b >= 0 ? "+" : "-") + Math.abs(b);
  return { id: "c-" + r.id, name: r.name, size: x.size, type: "", align: "", ac: r.ac, acNote: "", hp: r.hp, hpRoll: "", speed: x.speed, abil: [10, 10, 10, 10, 10, 10], saves: {}, skills: {}, dr: [], dv: [], di: [], ci: [],
    senses: "", langs: "", cr: "", xp: 0, companion: true, summon: true, noAbil: true, traits: [], bonus: [], reactions: [], legendary: [],
    actions: x.atk.map(a => ({ n: a.n, d: `Melee or Ranged Attack Roll: ${sg(a.b)}. Hit: ${avg(a.d)} (${a.d}) ${a.t || "Slashing"} damage.` })) };
}
// What the add form starts with for a picked stat block (library monster) or a spell's own numbers.
export function defaults(entry, mon, c, spellText) {
  if (mon) return { name: mon.name, mid: mon.id, hp: mon.hp, ac: mon.ac, bonus: mon.init != null ? mon.init : Math.floor(((mon.abil && mon.abil[1] || 10) - 10) / 2) };
  const e = entry || {}; let hp = e.hp || 0, ac = e.ac || 0;
  const maxHp = c && c.hp ? (c.hp.max || c.hp.base || 0) : 0;
  if (e.hpFrom === "max") hp = maxHp; else if (e.hpFrom === "half") hp = Math.floor(maxHp / 2);
  const t = String(spellText || ""); if (!ac) { const m = /\bAC (\d+)/.exec(t); if (m) ac = +m[1]; } if (!hp) { const m = /\b(\d+) Hit Points?\b/.exec(t); if (m) hp = +m[1]; }
  return { name: e.stat || "Summon", mid: "", hp, ac, bonus: 0 };
}
