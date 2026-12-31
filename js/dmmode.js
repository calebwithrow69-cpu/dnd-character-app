// DM mode data layer (pure, no DOM). One local record, `dnd-dm-mode-v1`:
//   party    cards sent by players (read-only snapshots, keyed by character id)
//   creatures the DM's own creature book
//   enc      the encounter being prepared: {diff, picks:[{cid, qty}], skip:[card ids left out]}
//   combat   the running fight, or null
//   rules    the campaign setup (RULE_OPTS): XP or milestone, dungeon order, and how enemies are rolled
//   walk     the dungeon turn order outside a fight: seats, whose turn (`at`), turn count
//   away     card ids not at the table today
// Nothing here touches characters. ASCII only.

import { MAX_VERS } from "./monver.js";
import { newHit, cleanHit } from "./tvfx.js";
import { cleanFx } from "./monfx.js";
import { cleanUse, cleanCounters } from "./montrack.js";

export const KEY = "dnd-dm-mode-v1";
export const CODE_PREFIX = "CRP1.";

// ---------------------------------------------------------------- small helpers
const num = (v, lo, hi, d = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const txt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);
const uid = () => Math.random().toString(36).slice(2, 10);
// Card ids become object keys; a name already on every object is replaced.
const cardId = v => { const k = txt(v, 24); return k && !(k in {}) ? k : uid(); };
// Stat block text keeps its line breaks (spell lists are written one line per use).
const long = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, n);
const AB = ["str", "dex", "con", "int", "wis", "cha"];

// ---------------------------------------------------------------- 2024 DMG XP budget (per character)
// "XP Budget per Character", 2024 Dungeon Master's Guide, chapter 4 (also in the free Basic Rules).
export const BUDGET = [
  null,
  [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100],
  [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100],
  [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800],
  [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]
];
export const DIFFS = [["low", "Low"], ["moderate", "Moderate"], ["high", "High"]];
const dIdx = d => Math.max(0, DIFFS.findIndex(x => x[0] === d));

// Budget of a party: the table value for each character's level, summed.
export function partyBudget(levels, diff) {
  const i = dIdx(diff);
  return (levels || []).reduce((s, lv) => s + BUDGET[num(lv, 1, 20, 1)][i], 0);
}
// Where a total of monster XP sits: the lowest tier whose budget it fits under.
export function rate(levels, xp) {
  for (let i = 0; i < DIFFS.length; i++) if (xp <= partyBudget(levels, DIFFS[i][0])) return { tier: DIFFS[i][0], label: DIFFS[i][1] };
  return { tier: "over", label: "Over High" };
}

// Challenge rating to XP (Monster Manual).
export const CR_XP = {
  "0": 0, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800, "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900,
  "11": 7200, "12": 8400, "13": 10000, "14": 11500, "15": 13000, "16": 15000, "17": 18000, "18": 20000, "19": 22000, "20": 25000, "21": 33000, "22": 41000,
  "23": 50000, "24": 62000, "25": 75000, "26": 90000, "27": 105000, "28": 120000, "29": 135000, "30": 155000
};
// Object keys list whole numbers first, so the fractions are put back in order.
export const CRS = ["0", "1/8", "1/4", "1/2"].concat(Array.from({ length: 30 }, (_, i) => String(i + 1)));
export const crXp = cr => (cr in CR_XP ? CR_XP[cr] : null);

// ---------------------------------------------------------------- party cards (a player's snapshot)
// What the DM needs at the table, nothing else. Built on the player's device from a normalized character.
export function makeCard(c, d, now = Date.now()) {
  const sk = id => { const s = (d.skills || []).find(x => x.id === id); return s ? 10 + s.bonus : 10; };
  return sanitizeCard({
    id: c.id, name: c.name, cls: c.class, sub: c.subclass, species: c.species, level: d.level,
    ac: d.ac, hp: c.hp && c.hp.max, cur: c.hp && c.hp.cur, temp: c.hp && c.hp.temp, speed: d.speed, init: d.initiative,
    pp: d.passivePerception, pi: sk("insight"), pinv: sk("investigation"),
    saves: d.saves, dc: d.spellInfo ? d.spellInfo.dc : null,
    langs: String(c.languages || ""), conds: (c.conditions || []).map(x => (typeof x === "string" ? x : x && x.name)).filter(Boolean),
    exh: c.exhaustion, conc: c.concentration && (c.concentration.name || c.concentration.spell || (typeof c.concentration === "string" ? c.concentration : "")) || "",
    xp: c.xp, dead: !!c.dead, at: now
  });
}
export function sanitizeCard(o) {
  if (!o || typeof o !== "object") return null;
  const name = txt(o.name, 60); if (!name) return null;
  const saves = {}; AB.forEach(a => { saves[a] = num(o.saves && o.saves[a], -10, 30, 0); });
  const hp = num(o.hp, 1, 9999, 1);
  return {
    id: cardId(o.id), name, cls: txt(o.cls, 40), sub: txt(o.sub, 60), species: txt(o.species, 60), level: num(o.level, 1, 20, 1),
    ac: num(o.ac, 0, 60, 10), hp, cur: num(o.cur, 0, hp, hp), temp: num(o.temp, 0, 9999, 0), speed: num(o.speed, 0, 400, 30), init: num(o.init, -10, 30, 0),
    pp: num(o.pp, 0, 60, 10), pi: num(o.pi, 0, 60, 10), pinv: num(o.pinv, 0, 60, 10), saves,
    dc: o.dc == null ? null : num(o.dc, 0, 40, 0),
    langs: txt(o.langs, 200), conds: (Array.isArray(o.conds) ? o.conds : []).map(x => txt(x, 30)).filter(Boolean).slice(0, 20),
    exh: num(o.exh, 0, 6, 0), conc: txt(o.conc, 60), xp: num(o.xp, 0, 1e7, 0), dead: !!o.dead, man: !!o.man, at: num(o.at, 0, 8.64e15, Date.now())
  };
}
export const encodeCard = card => CODE_PREFIX + toB64(JSON.stringify(card));
export function decodeCard(code) {
  try {
    const m = /^\s*CRP1\.([\w-]+)\s*$/.exec(String(code || "")); if (!m) return null;
    return sanitizeCard(JSON.parse(fromB64(m[1])));
  } catch (e) { return null; }
}
// Pasted text or a file: one code per line, or a {kind:"party-card"} file. Returns the cards it could read and how many lines it could not.
export function readCards(text) {
  const out = []; let bad = 0; const t = String(text || "").trim();
  if (t.startsWith("{")) {
    try { const j = JSON.parse(t); const list = j && j.kind === "party-cards" ? j.cards : j && j.kind === "party-card" ? [j.card] : []; list.forEach(x => { const c = sanitizeCard(x); if (c) out.push(c); else bad++; }); if (!list.length) bad++; } catch (e) { bad++; }
    return { cards: out, bad };
  }
  t.split(/\s+/).filter(Boolean).forEach(w => { const c = decodeCard(w); if (c) out.push(c); else bad++; });
  return { cards: out, bad };
}
export const cardFile = card => ({ kind: "party-card", v: 1, card });
function toB64(s) { const b = typeof Buffer !== "undefined" ? Buffer.from(s, "utf8").toString("base64") : btoa(Array.from(new TextEncoder().encode(s), x => String.fromCharCode(x)).join("")); return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function fromB64(t) { const s = String(t).replace(/-/g, "+").replace(/_/g, "/"); if (typeof Buffer !== "undefined") return Buffer.from(s, "base64").toString("utf8"); const b = atob(s); return new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))); }

// ---------------------------------------------------------------- creature book
export function sanitizeCreature(o) {
  if (!o || typeof o !== "object") return null;
  const name = txt(o.name, 60); if (!name) return null;
  const cr = CRS.includes(String(o.cr)) ? String(o.cr) : "";
  const xp = o.xp === "" || o.xp == null ? (cr ? crXp(cr) : 0) : num(o.xp, 0, 1e6, 0);
  return { id: txt(o.id, 40) || uid(), name, cr, xp, hp: num(o.hp, 1, 99999, 1), ac: num(o.ac, 0, 60, 10), init: num(o.init, -10, 30, 0), note: txt(o.note, 300), mid: txt(o.mid, 60), ...startOf(o) };
}
// What a creature begins every fight with: effects that are on (fx) and Concentration.
const startOf = o => { const fx = cleanFx(o.fx); return { ...(fx.length ? { fx } : {}), ...(o.conc ? { conc: true } : {}) }; };
// ---- bestiary (library.monsters, SRD 5.2) in the creature shape
export const abilMod = v => Math.floor((Number(v) - 10) / 2);
export const monsterCreature = m => sanitizeCreature({ id: "m:" + m.id, name: m.name, cr: m.cr, xp: m.xp, hp: m.hp, ac: m.ac, init: m.init != null ? m.init : abilMod(m.abil[1]), mid: m.id, fx: (m.presets || []).filter(p => (m.start || []).includes(p.n)), conc: m.startConc });
const crNum = cr => (cr === "1/8" ? 0.125 : cr === "1/4" ? 0.25 : cr === "1/2" ? 0.5 : Number(cr) || 0);
export const CR_BANDS = [["all", "Any CR", 0, 99], ["low", "Up to 1", 0, 1], ["mid", "2 to 4", 2, 4], ["high", "5 to 10", 5, 10], ["epic", "11 to 16", 11, 16], ["top", "17 and up", 17, 99]];
// Filter and sort monsters (or creature-book entries). `q` matches name or type, `cr` is a CR_BANDS key, `type` an exact type.
export function searchMonsters(list, { q = "", cr = "all", type = "" } = {}) {
  const band = CR_BANDS.find(b => b[0] === cr) || CR_BANDS[0], k = String(q).trim().toLowerCase();
  const match = w => list.filter(m => { const n = crNum(m.cr); return n >= band[2] && n <= band[3] && (!type || m.type === type) && (!w || m.name.toLowerCase().includes(w) || String(m.type || "").toLowerCase().includes(w)); });
  // Nothing under the typed word: try it as a singular ("goblins", "wolves", "witches").
  let hits = match(k);
  if (!hits.length && /s$/.test(k)) for (const w of [k.replace(/s$/, ""), k.replace(/es$/, ""), k.replace(/ves$/, "f")]) { if (w !== k && w.length > 2) hits = match(w); if (hits.length) break; }
  return hits.sort((a, b) => crNum(a.cr) - crNum(b.cr) || a.name.localeCompare(b.name));
}
export const monsterTypes = list => [...new Set(list.map(m => m.type).filter(Boolean))].sort();

// ---------------------------------------------------------------- combat
// Creatures stop being added at MAX_ROWS. Loading keeps every row up to that plus a full party.
export const MAX_ROWS = 500;
export function newCombat() { return { id: uid(), round: 1, turn: 0, started: false, rows: [] }; }
const cap = (n, hi) => Math.max(0, Math.min(hi, n));
export function makeRow(o) {
  const hp = num(o.hp, 1, 99999, 1);
  return {
    id: txt(o.id, 24) || uid(), kind: o.kind === "pc" ? "pc" : "mon", name: txt(o.name, 60) || "Creature", card: txt(o.card, 24),
    init: o.init == null || o.init === "" ? null : num(o.init, -20, 60, 0), bonus: num(o.bonus, -10, 30, 0),
    hp, cur: num(o.cur, 0, hp, hp), start: num(o.start == null ? o.cur : o.start, 0, hp, hp), temp: num(o.temp, 0, 9999, 0), ac: num(o.ac, 0, 60, 10),
    conds: (Array.isArray(o.conds) ? o.conds : []).map(x => ({ n: txt(x && x.n, 30), r: x && x.r != null ? num(x.r, 1, 99, 1) : null })).filter(x => x.n).slice(0, 30),
    conc: !!o.conc, out: !!o.out, note: txt(o.note, 200), xp: num(o.xp, 0, 1e7, 0), mid: txt(o.mid, 60), ally: o.kind !== "pc" && !!o.ally, hid: !!o.hid, alias: txt(o.alias, 40), boss: o.kind !== "pc" && !!o.boss, pers: o.kind === "pc" ? "" : persOk(o.pers), grp: o.kind === "pc" ? "" : txt(o.grp, 40), fx: cleanFx(o.fx), ...trackOf(o)
  };
}
// Uses spent, last recharge rolls and added counters; left out when there are none.
const trackOf = o => { const use = cleanUse(o.use), roll = cleanUse(o.roll), ctr = cleanCounters(o.ctr); return { ...(Object.keys(use).length ? { use } : {}), ...(Object.keys(roll).length ? { roll } : {}), ...(ctr.length ? { ctr } : {}) }; };
const persOk = p => { const k = String(p || "").toLowerCase(); return ["calm","brute","trickster","undead","dragon","arcane"].includes(k) ? k : ""; };
export const rowFromCard = (card, fx) => makeRow({ kind: "pc", name: card.name, card: card.id, hp: card.hp, cur: card.cur, temp: card.temp, ac: card.ac, bonus: card.init, conc: !!card.conc, conds: card.conds.map(n => ({ n })), out: card.dead, fx: fx || [] });
// `extra.hp(cr)` gives each creature its own hit points when the campaign rolls or maxes them.
export const rowFromCreature = (cr, n, extra = {}) => makeRow({ kind: "mon", name: n ? `${cr.name} ${n}` : cr.name, hp: extra.hp ? extra.hp(cr) : cr.hp, ac: cr.ac, bonus: cr.init, xp: cr.xp, mid: cr.mid, fx: cr.fx, conc: cr.conc, boss: extra.boss, grp: extra.grp, hid: extra.hid, pers: extra.pers });

// Initiative order: highest first, then the higher bonus, then the order they were added.
export function sortRows(cb) {
  const cur = cb.rows[cb.turn] && cb.rows[cb.turn].id;
  const ix = new Map(cb.rows.map((r, i) => [r.id, i]));
  cb.rows.sort((a, b) => (b.init == null ? -1e9 : b.init) - (a.init == null ? -1e9 : a.init) || b.bonus - a.bonus || ix.get(a.id) - ix.get(b.id));
  if (cur) { const i = cb.rows.findIndex(r => r.id === cur); cb.turn = i < 0 ? 0 : i; }
  return cb;
}
// Roll for rows with no initiative yet (or all of them). rng() returns 0..1.
export function rollInit(cb, { all = false, rng = Math.random } = {}) {
  cb.rows.forEach(r => { if (all || r.init == null) r.init = 1 + Math.floor(rng() * 20) + r.bonus; });
  return sortRows(cb);
}
export const alive = r => !r.out;
export { hpHue as hpHueOf, cleanDeath } from "./tvfx.js";
import { cleanDeath } from "./tvfx.js";
// The latest hit, for the table screen: which creature, how much, what type of damage. The screen plays each `seq` once.
export function recordHit(cb, r, kind, n, type, now = Date.now()) { if (cb && r) cb.hit = newHit(cb.hit, { id: r.id, kind, n, type: kind === "dmg" && !type ? "slashing" : type, now }); return cb && cb.hit; }
// Damage goes to temporary hit points first. Returns the concentration DC when a concentrating creature is hurt.
export function damage(r, n) {
  n = num(n, 0, 99999, 0); let left = n;
  const soak = Math.min(r.temp, left); r.temp -= soak; left -= soak;
  r.cur = cap(r.cur - left, r.hp);
  if (r.cur === 0 && r.kind === "mon") r.out = true;
  return r.conc && n > 0 ? { dc: Math.min(30, Math.max(10, Math.floor(n / 2))) } : null;
}
export function heal(r, n) { r.cur = cap(r.cur + num(n, 0, 99999, 0), r.hp); if (r.cur > 0) r.out = false; }
export function setTemp(r, n) { r.temp = Math.max(r.temp, num(n, 0, 9999, 0)); } // temporary hit points do not stack
// Change one creature's initiative. When it is the one acting, the creature that was due next stays next.
export function setInit(cb, r, v) {
  if (cb.started && cb.rows[cb.turn] === r && !cb.resume) {
    for (let i = 1; i < cb.rows.length; i++) { const at = (cb.turn + i) % cb.rows.length; if (alive(cb.rows[at])) { cb.resume = { id: cb.rows[at].id, wrap: at < cb.turn }; break; } }
  }
  r.init = v; return sortRows(cb);
}
// Next turn: skips creatures that are out. A condition with rounds counts down at the end of its own creature's turn.
export function nextTurn(cb) {
  const rows = cb.rows; if (!rows.length || !rows.some(alive)) return cb;
  if (!cb.started) { cb.started = true; cb.turn = Math.max(0, rows.findIndex(alive)); return cb; }
  const r = rows[cb.turn];
  if (r) { const tick = c => (c.r == null ? c : { ...c, r: c.r - 1 }), live = c => c.r == null || c.r > 0; r.conds = r.conds.map(tick).filter(live); r.fx = (r.fx || []).map(tick).filter(live); }
  const re = cb.resume, to = re ? rows.findIndex(x => x.id === re.id && alive(x)) : -1; delete cb.resume;
  if (to >= 0) { cb.turn = to; if (re.wrap) cb.round++; return cb; }
  for (let i = 0; i < rows.length; i++) {
    cb.turn++; if (cb.turn >= rows.length) { cb.turn = 0; cb.round++; }
    if (alive(rows[cb.turn])) break;
  }
  return cb;
}
export function removeRow(cb, id) {
  const i = cb.rows.findIndex(r => r.id === id); if (i < 0) return cb;
  cb.rows.splice(i, 1); if (i < cb.turn) cb.turn--; if (cb.turn >= cb.rows.length) cb.turn = 0;
  return cb;
}
export const CONDITIONS = ["Blinded", "Charmed", "Deafened", "Frightened", "Grappled", "Incapacitated", "Invisible", "Paralyzed", "Petrified", "Poisoned", "Prone", "Restrained", "Stunned", "Unconscious"];

// ---------------------------------------------------------------- record + storage
// What the table screen shows. Every field is a choice from a fixed list or a flag, so a stored value can be cleaned by lookup.
export const TABLE_OPTS = {
  partyHp: ["numbers", "bar", "none"], foeHp: ["bloodied", "bar", "numbers", "none"], ac: ["off", "party", "all"], defeated: ["dim", "hide"],
  size: ["s", "m", "l"], text: ["s", "m", "l", "xl"], theme: ["dark", "parchment"], accent: ["gold", "teal", "crimson", "violet"]
};
export const TABLE_DEFAULT = {
  show: { party: true, foes: true, order: true, round: true, now: true, next: true }, partyHp: "numbers", foeHp: "bloodied", ac: "party", defeated: "dim",
  conds: true, condRounds: true, conc: true, initNums: true, snd: true, shk: true, nums: true, size: "m", text: "m", theme: "dark", accent: "gold", blank: false, msg: { on: false, title: "", text: "" }, death: { on: true, style: "burst", xp: true, ms: 3200 }
};
export function cleanTable(o) {
  const t = JSON.parse(JSON.stringify(TABLE_DEFAULT)); if (!o || typeof o !== "object") return t;
  Object.keys(t.show).forEach(k => { if (o.show && typeof o.show[k] === "boolean") t.show[k] = o.show[k]; });
  Object.keys(TABLE_OPTS).forEach(k => { if (TABLE_OPTS[k].includes(o[k])) t[k] = o[k]; });
  ["conds", "condRounds", "conc", "initNums", "blank", "snd", "shk", "nums"].forEach(k => { if (typeof o[k] === "boolean") t[k] = o[k]; });
  t.death = cleanDeath(o.death);
  if (o.msg && typeof o.msg === "object") t.msg = { on: !!o.msg.on, title: txt(o.msg.title, 80), text: long(o.msg.text, 600) };
  return t;
}
// A pick in the encounter: which creature, how many, and whether it is the boss / which image group it shares (blank = by name).
export const cleanPick = p => ({ cid: txt(p && p.cid, 60), qty: num(p && p.qty, 1, 99, 1), c: sanitizeCreature(p && p.c), boss: !!(p && p.boss), hid: !!(p && p.hid), pers: persOk(p && p.pers), grp: txt(p && p.grp, 40) });
// Saved encounters: a named copy of the picks, to prepare ahead and load at the table.
export const MAX_ENCS = 40;
export function cleanSaved(o) {
  if (!o || typeof o !== "object") return null;
  const name = txt(o.name, 60); if (!name) return null;
  const picks = (Array.isArray(o.picks) ? o.picks : []).map(cleanPick).filter(p => p.cid && p.c).slice(0, 60);
  return { id: txt(o.id, 24) || uid(), name, at: num(o.at, 0, 4e12, 0), picks };
}
export function saveEncounter(d, name, now = Date.now()) {
  const nm = txt(name, 60); if (!nm || !d.enc.picks.length) return null;
  const picks = d.enc.picks.map(p => { const c = pickCreature(d, p); return c ? cleanPick({ ...p, c }) : null; }).filter(Boolean);
  const old = d.encs.find(e => e.name.toLowerCase() === nm.toLowerCase()), rec = { id: old ? old.id : uid(), name: nm, at: now, picks };
  d.encs = [rec, ...d.encs.filter(e => e !== old)].slice(0, MAX_ENCS);
  return rec;
}
export function loadEncounter(d, id) {
  const e = d.encs.find(x => x.id === id); if (!e) return false;
  d.enc.picks = e.picks.map(p => ({ ...p })); return true;
}
export const deleteEncounter = (d, id) => { d.encs = d.encs.filter(e => e.id !== id); };
// Saved fights: a named copy of the whole fight (rows, HP, conditions, round, turn) to pick up another day.
export const MAX_FIGHTS = 20;
export function cleanFight(o) {
  if (!o || typeof o !== "object") return null;
  const name = txt(o.name, 60), cb = o.combat && clean({ combat: o.combat }).combat; if (!name || !cb) return null;
  return { id: txt(o.id, 24) || uid(), name, at: num(o.at, 0, 4e12, 0), combat: cb };
}
export function saveFight(d, name, now = Date.now()) {
  const nm = txt(name, 60); if (!nm || !d.combat || !d.combat.rows.length) return null;
  const copy = JSON.parse(JSON.stringify(d.combat)); delete copy.hit; copy.over = false;
  const rec = cleanFight({ name: nm, at: now, combat: copy }); if (!rec) return null;
  const old = d.fights.find(f => f.name.toLowerCase() === nm.toLowerCase()); if (old) rec.id = old.id;
  d.fights = [rec, ...d.fights.filter(f => f !== old)].slice(0, MAX_FIGHTS);
  return rec;
}
export function loadFight(d, id) {
  const f = d.fights.find(x => x.id === id); if (!f) return false;
  const cb = clean({ combat: JSON.parse(JSON.stringify(f.combat)) }).combat; if (!cb) return false;
  cb.line = lineOf(cb); cb.id = uid(); cb.over = false; d.combat = cb; return true;
}
export const lineOf = cb => cb.line || cb.id;
// XP was handed out: every save of this fight counts as paid too.
export function markPaid(d) {
  const cb = d.combat; if (!cb) return; cb.paid = true;
  d.fights.forEach(f => { if (lineOf(f.combat) === lineOf(cb)) f.combat.paid = true; });
}
export const deleteFight = (d, id) => { d.fights = d.fights.filter(f => f.id !== id); };
export function blank() { return { v: 1, fights: [], party: {}, creatures: [], enc: { diff: "moderate", picks: [], skip: [], n: 4, lv: 1 }, rw: { gp: 0, xp: 0, skip: [] }, table: cleanTable(), mons: [], opts: { calm: false, pcInit: false, xpMode: "normal" }, pcfx: {}, encs: [], marks: {}, rules: cleanRules(), walk: cleanWalk(), away: [], combat: null }; }
export function clean(o) {
  const out = blank(); if (!o || typeof o !== "object") return out;
  if (o.party && typeof o.party === "object") Object.values(o.party).slice(0, 40).forEach(x => { const c = sanitizeCard(x); if (c) out.party[c.id] = c; });
  if (Array.isArray(o.creatures)) out.creatures = o.creatures.slice(0, 300).map(sanitizeCreature).filter(Boolean);
  if (o.enc && typeof o.enc === "object") {
    out.enc.diff = DIFFS.some(x => x[0] === o.enc.diff) ? o.enc.diff : "moderate";
    // A pick keeps its own copy of the creature (`c`), so a library monster needs no entry in the book.
    out.enc.picks = (Array.isArray(o.enc.picks) ? o.enc.picks : []).map(p => cleanPick(p))
      .filter(p => p.cid && (p.c || out.creatures.some(c => c.id === p.cid))).slice(0, 60);
    out.enc.n = num(o.enc.n, 1, 12, 4); out.enc.lv = num(o.enc.lv, 1, 20, 1);
    out.enc.skip = (Array.isArray(o.enc.skip) ? o.enc.skip : []).map(x => txt(x, 24)).filter(Boolean).slice(0, 40);
  }
  if (o.rw && typeof o.rw === "object") {
    out.rw.gp = num(o.rw.gp, 0, 1e9, 0); out.rw.xp = num(o.rw.xp, 0, 1e9, 0);
    out.rw.skip = (Array.isArray(o.rw.skip) ? o.rw.skip : []).map(x => txt(x, 24)).filter(Boolean).slice(0, 40);
  }
  out.table = cleanTable(o.table);
  out.mons = (Array.isArray(o.mons) ? o.mons : []).map(cleanMon).filter(Boolean).slice(0, MAX_MONS);
  // Resistances set ahead of time for a player card: {cardId: [fx]}; copied onto the player's row when the fight starts or the player joins.
  if (o.pcfx && typeof o.pcfx === "object") Object.keys(o.pcfx).slice(0, 40).forEach(k => { const f = cleanFx(o.pcfx[k]).filter(x => x.t === "res" || x.t === "vuln" || x.t === "imm"); if (f.length) out.pcfx[txt(k, 24)] = f; });
  out.opts = { calm: !!(o.opts && o.opts.calm), pcInit: !!(o.opts && o.opts.pcInit), xpMode: o.opts && XP_MODES.some(m => m[0] === o.opts.xpMode) ? o.opts.xpMode : "normal" };
  out.fights = (Array.isArray(o.fights) ? o.fights : []).map(cleanFight).filter(Boolean).slice(0, MAX_FIGHTS);
  out.marks = cleanMarks(o.marks);
  out.rules = cleanRules(o.rules);
  out.walk = cleanWalk(o.walk);
  out.away = (Array.isArray(o.away) ? o.away : []).map(x => txt(x, 24)).filter(Boolean).slice(0, 40);
  out.encs = (Array.isArray(o.encs) ? o.encs : []).map(cleanSaved).filter(Boolean).slice(0, MAX_ENCS);
  if (o.combat && typeof o.combat === "object" && Array.isArray(o.combat.rows)) {
    const rows = o.combat.rows.slice(0, MAX_ROWS + 40).map(makeRow);
    out.combat = { id: txt(o.combat.id, 24) || uid(), round: num(o.combat.round, 1, 9999, 1), turn: num(o.combat.turn, 0, Math.max(0, rows.length - 1), 0), started: !!o.combat.started, over: !!o.combat.over, paid: !!o.combat.paid, rows, hit: cleanHit(o.combat.hit) };
    // `line` is the same for a fight and every save of it, so XP is paid once. `resume` is who goes next after the acting creature's initiative was changed.
    const line = txt(o.combat.line, 24), re = o.combat.resume;
    if (line) out.combat.line = line;
    if (re && rows.some(r => r.id === re.id)) out.combat.resume = { id: txt(re.id, 24), wrap: !!re.wrap };
  }
  return out;
}
// The DM's pins, tags and session notes on creatures, keyed by bestiary id. An entry with nothing in it is dropped.
export const MAX_MARKS = 1000;
export function cleanMark(m) {
  if (!m || typeof m !== "object") return null;
  const tags = [...new Set((Array.isArray(m.tags) ? m.tags : []).map(t => txt(t, 24)).filter(Boolean))].slice(0, 12);
  const out = { pin: !!m.pin, tags, note: txt(m.note, 600) };
  return out.pin || tags.length || out.note ? out : null;
}
function cleanMarks(o) {
  const out = {}; if (!o || typeof o !== "object") return out;
  Object.keys(o).slice(0, MAX_MARKS).forEach(k => { const m = cleanMark(o[k]); if (m) out[txt(k, 64)] = m; });
  return out;
}
export function editMark(d, id, change) {
  const next = cleanMark({ pin: false, tags: [], note: "", ...d.marks[id], ...change });
  if (next) d.marks[id] = next; else delete d.marks[id];
}

// ---------------------------------------------------------------- campaigns
// Several campaigns, each its own record. The first one ("main") keeps the old key, so nothing needs migrating;
// the others live under `dnd-dm-mode-v1#<id>`. The index says which one is open (both DM windows follow it).
export const INDEX_KEY = "dnd-dm-campaigns-v1";
const ST = () => globalThis.localStorage;
const cname = v => txt(v, 40) || "Campaign";
export const keyFor = id => (!id || id === "main" ? KEY : KEY + "#" + id);
export function readIndex(store = ST()) {
  let o = null; try { o = JSON.parse(store.getItem(INDEX_KEY)); } catch (e) { o = null; }
  const list = [];
  if (o && Array.isArray(o.list)) o.list.slice(0, 60).forEach(x => { const id = txt(x && x.id, 24); if (id && !list.some(y => y.id === id)) list.push({ id, name: cname(x.name), at: num(x.at, 0, 9e15, 0) }); });
  if (!list.some(x => x.id === "main")) list.unshift({ id: "main", name: "Campaign 1", at: 0 });
  const active = list.some(x => x.id === (o && o.active)) ? o.active : "main";
  return { active, list };
}
export function writeIndex(ix, store = ST()) { try { store.setItem(INDEX_KEY, JSON.stringify(ix)); return true; } catch (e) { return false; } }
export const activeId = (store = ST()) => readIndex(store).active;
export function setActive(id, store = ST()) {
  const ix = readIndex(store); if (!ix.list.some(x => x.id === id)) return ix;
  ix.active = id; const c = ix.list.find(x => x.id === id); c.at = Date.now(); writeIndex(ix, store); return ix;
}
export function createCampaign(name, store = ST(), fixed = "") {
  const ix = readIndex(store); if (ix.list.length >= 60) return null;
  const id = fixed || uid(); ix.list.push({ id, name: cname(name) === "Campaign" ? "Campaign " + (ix.list.length + 1) : cname(name), at: Date.now() }); ix.active = id; writeIndex(ix, store);
  save(blank(), store, id); return id;
}
export function renameCampaign(id, name, store = ST()) { const ix = readIndex(store), c = ix.list.find(x => x.id === id); if (!c) return false; c.name = cname(name); return writeIndex(ix, store); }
// The last campaign cannot be deleted; deleting "main" empties it instead of removing the entry.
export function deleteCampaign(id, store = ST()) {
  const ix = readIndex(store); if (!ix.list.some(x => x.id === id)) return ix;
  readMons(store); // its monsters are in the shared list before the record goes
  try { store.removeItem(keyFor(id)); } catch (e) { /* ignore */ }
  if (ix.list.length > 1) { ix.list = ix.list.filter(x => x.id !== id); if (ix.active === id) ix.active = ix.list[0].id; }
  writeIndex(ix, store); return ix;
}
// ---------------------------------------------------------------- the monster list
// One list for every campaign, under MONS_KEY. load() hands it out as d.mons. save() never writes it: a change goes through
// putMons, addMons or dropMon, which read the list fresh, so an old copy in memory cannot overwrite it.
// Before 0.5.4 each campaign kept its own list. The first read gathers them. The old lists stay in the campaign records,
// untouched, so an older version of the app still shows them; what it adds later is taken in on the next start.
export const MONS_KEY = "dnd-dm-monsters-v1";
const parse = text => { try { return JSON.parse(text); } catch (e) { return null; } };
const cleanList = list => (Array.isArray(list) ? list : []).map(cleanMon).filter(Boolean);
const writeMons = (list, store) => {
  const was = parse(store.getItem(MONS_KEY));
  const seen = [...new Set([...((was && was.seen) || []), ...list.map(m => m.id)])].slice(-2000);
  try { store.setItem(MONS_KEY, JSON.stringify({ v: 1, mons: list, seen })); return true; } catch (e) { return false; }
};
// Change every reference to a monster id inside one campaign record: its own list, `mid` fields and "m:<id>" picks.
function renameRefs(o, from, to) {
  if (Array.isArray(o)) { o.forEach((v, i) => { if (v === "m:" + from) o[i] = "m:" + to; else renameRefs(v, from, to); }); return; }
  if (!o || typeof o !== "object") return;
  Object.keys(o).forEach(k => {
    const v = o[k];
    if (k === "mid" && v === from) o[k] = to; else if (v === "m:" + from) o[k] = "m:" + to; else renameRefs(v, from, to);
    if (k === "m:" + from) { o["m:" + to] = o[k]; delete o[k]; }
  });
}
// `seen` holds every id the list has had, so a deleted monster does not come back from an old campaign record.
function gather(store, have = [], seen = new Set()) {
  const all = have.slice();
  readIndex(store).list.forEach(c => {
    const key = keyFor(c.id), rec = parse(store.getItem(key)); if (!rec || !Array.isArray(rec.mons)) return;
    let renamed = false;
    rec.mons.forEach(raw => {
      const m = cleanMon(raw); if (!m || seen.has(m.id)) return;
      const twin = all.find(x => x.id === m.id);
      if (twin) {
        if (JSON.stringify(twin) === JSON.stringify(m)) return;
        // Two different monsters share an id: the later one gets a new one, and its campaign follows.
        const id = "u-" + uid(); raw.id = id; renameRefs(rec, m.id, id); m.id = id; renamed = true;
      }
      all.push(m);
    });
    if (renamed) { try { store.setItem(key, JSON.stringify(rec)); } catch (e) { /* storage full: the list still holds both */ } }
  });
  return all;
}
export function readMons(store = ST()) {
  if (!store) return [];
  const o = parse(store.getItem(MONS_KEY));
  if (!o || !Array.isArray(o.mons)) { swept.add(store); const all = gather(store); if (all.length) writeMons(all, store); return all; }
  const list = cleanList(o.mons);
  if (swept.has(store)) return list;
  swept.add(store); // once per page load: take in monsters an older version added after the list was made
  const all = gather(store, list, new Set(o.seen || list.map(m => m.id))); if (all.length > list.length) writeMons(all, store);
  return all;
}
const swept = new WeakSet();
// Each returns the new list, or null when it could not be written (storage full, or the list is full).
const edit = (store, f) => { const list = readMons(store); if (f(list) === false) return null; return writeMons(list, store) ? list : null; };
export const putMons = (mons, store = ST()) => edit(store, list => {
  for (const m of cleanList(mons)) { const i = list.findIndex(x => x.id === m.id); if (i >= 0) list[i] = m; else if (list.length < MAX_MONS) list.push(m); else return false; }
});
export const addMons = (mons, store = ST()) => edit(store, list => { cleanList(mons).forEach(m => { if (list.length < MAX_MONS && !list.some(x => x.id === m.id)) list.push(m); }); });
export const dropMon = (id, store = ST()) => edit(store, list => { const i = list.findIndex(x => x.id === id); if (i < 0) return false; list.splice(i, 1); });
export const insertMon = (mon, at, store = ST()) => edit(store, list => { if (list.some(x => x.id === mon.id) || list.length >= MAX_MONS) return false; list.splice(Math.max(0, Math.min(at, list.length)), 0, cleanMon(mon)); });

export function load(store = ST(), id) {
  let d; try { d = clean(JSON.parse(store.getItem(keyFor(id || activeId(store))))); } catch (e) { d = blank(); }
  try { d.mons = readMons(store); } catch (e) { /* no storage */ }
  return d;
}
// Hit points carry from one fight to the next: a player row writes its HP, temp HP and conditions back to its party card.
export function syncCards(d) {
  if (!d || !d.combat || !d.party) return;
  d.combat.rows.forEach(r => {
    const c = r.kind === "pc" && r.card && d.party[r.card]; if (!c || c.dead) return;
    c.cur = Math.max(0, Math.min(r.hp, r.cur)); c.temp = r.temp || 0;
  });
}
export function save(d, store = ST(), id) {
  // The record keeps whatever monsters it already held; the shared list is written by putMons and friends only.
  try { syncCards(d); const key = keyFor(id || activeId(store)), was = parse(store.getItem(key)); store.setItem(key, JSON.stringify({ ...d, mons: (was && was.mons) || [] })); const ix = readIndex(store), c = ix.list.find(x => x.id === (id || ix.active)); if (c) { c.at = Date.now(); writeIndex(ix, store); } return true; } catch (e) { return false; }
}
// Facts for the Home grid: name, last used, size of the party.
export function campaignGlance(c, store = ST()) { const d = load(store, c.id); return { id: c.id, name: c.name, at: c.at, n: Object.keys(d.party).length, round: d.combat ? d.combat.round : 0 }; }
// Backups carry every campaign: party, creatures, stat blocks, encounters, saved fights and the fight in progress.
const restFight = cb => { if (!cb || !cb.rows.length || cb.over) return null; const c = JSON.parse(JSON.stringify(cb)); delete c.hit; return c; };
export function exportAll(store = ST()) {
  const ix = readIndex(store), shared = readMons(store);
  return ix.list.map((c, i) => { const d = load(store, c.id); d.mons = i ? [] : shared; return { id: c.id, name: c.name, party: d.party, creatures: d.creatures, marks: d.marks, encs: d.encs, mons: d.mons, fights: d.fights, combat: restFight(d.combat), pcfx: d.pcfx, table: d.table, opts: d.opts, rules: d.rules, walk: d.walk, away: d.away }; }).filter(c => c.mons.length || c.fights.length || c.combat || Object.keys(c.party).length || c.creatures.length || Object.keys(c.marks).length || c.encs.length || JSON.stringify(c.rules) !== JSON.stringify(cleanRules()));
}
export function mergeAll(list, store = ST()) {
  if (!Array.isArray(list)) return 0; let n = 0;
  list.slice(0, 60).forEach(o => {
    const id = txt(o && o.id, 24); if (!id) return;
    let ix = readIndex(store); if (!ix.list.some(x => x.id === id)) { ix.list.push({ id, name: cname(o.name), at: 0 }); writeIndex(ix, store); }
    const d = load(store, id); mergeImport(d, o); save(d, store, id); addMons(clean(o).mons, store); n++;
  });
  return n;
}
export const exportData = d => JSON.parse(JSON.stringify(d));
// A restore adds what this device does not have. A fight in progress here stays; the backup's one is used only when there is none.
export function mergeImport(d, o) {
  const x = clean(o), empty = !d.combat && !d.fights.length && !Object.keys(d.party).length && !d.creatures.length && !d.encs.length;
  if (empty) { if (o && o.table) d.table = x.table; if (o && o.opts) d.opts = x.opts; if (o && o.rules) d.rules = x.rules; if (o && o.walk) d.walk = x.walk; if (o && o.away) d.away = x.away; }
  x.fights.forEach(f => { const i = d.fights.findIndex(y => y.id === f.id); if (i >= 0) { if (f.at > d.fights[i].at) d.fights[i] = f; } else if (d.fights.length < MAX_FIGHTS && !d.fights.some(y => y.name.toLowerCase() === f.name.toLowerCase() && y.at >= f.at)) d.fights.push(f); });
  if (!d.combat && x.combat) d.combat = x.combat;
  Object.keys(x.pcfx).forEach(k => { if (!d.pcfx[k]) d.pcfx[k] = x.pcfx[k]; });
  Object.values(x.party).forEach(c => { const mine = d.party[c.id]; if (!mine || mine.at < c.at) d.party[c.id] = c; });
  x.creatures.forEach(c => { if (!d.creatures.some(m => m.id === c.id)) d.creatures.push(c); });
  x.mons.forEach(m => { if (d.mons.length < MAX_MONS && !d.mons.some(y => y.id === m.id)) d.mons.push(m); });
  Object.keys(x.marks).forEach(k => { if (!d.marks[k]) d.marks[k] = x.marks[k]; });
  x.encs.forEach(e => { if (d.encs.length < MAX_ENCS && !d.encs.some(y => y.id === e.id || y.name.toLowerCase() === e.name.toLowerCase())) d.encs.push(e); });
  return d;
}

// ---------------------------------------------------------------- encounter
// The creature a pick stands for: the book entry (so edits show), else the copy the pick carries.
export const pickCreature = (d, p) => d.creatures.find(x => x.id === p.cid) || p.c || null;
export function encounterXp(d) {
  return d.enc.picks.reduce((s, p) => { const c = pickCreature(d, p); return s + (c ? c.xp * p.qty : 0); }, 0);
}
// Add one of a creature to the encounter (or one more of the same).
export function addPick(d, cr, n = 1) {
  const p = d.enc.picks.find(x => x.cid === cr.id && !x.boss);
  if (p) p.qty = Math.min(99, p.qty + n); else d.enc.picks.push({ cid: cr.id, qty: Math.min(99, n), c: cr });
  return d;
}
// Levels that set the budget: the imported party minus anyone left out; with no party at all, n characters of level lv.
export function encounterLevels(d) {
  const all = Object.values(d.party); if (!all.length) return Array(d.enc.n).fill(d.enc.lv);
  return all.filter(c => !c.dead && !d.enc.skip.includes(c.id)).map(c => c.level);
}
// Add `count` of a creature to a fight. Names are numbered when there is more than one of a kind, continuing after
// any already there; a lone unnumbered one becomes "Name 1" when a second arrives.
export function addCreatures(cb, cr, count, extra = {}) {
  const base = cr.name, num1 = r => r.kind === "mon" && r.name.startsWith(base + " ") && /^\d+$/.test(r.name.slice(base.length + 1));
  const same = cb.rows.filter(r => r.kind === "mon" && (r.name === base || num1(r)));
  if (cb.rows.length >= MAX_ROWS) return cb;
  if (!same.length && count === 1) { cb.rows.push(rowFromCreature(cr, 0, extra)); return cb; }
  same.forEach(r => { if (r.name === base) r.name = base + " 1"; });
  let top = same.reduce((m, r) => Math.max(m, r.name === base ? 1 : parseInt(r.name.slice(base.length + 1), 10) || 0), 0);
  for (let i = 0; i < count && cb.rows.length < MAX_ROWS; i++) cb.rows.push(rowFromCreature(cr, ++top, extra));
  return cb;
}
// Put the picked creatures into the fight.
export function addEncounterToCombat(d) {
  if (!d.combat) d.combat = newCombat();
  d.enc.picks.forEach(p => { const c = pickCreature(d, p); if (c) addCreatures(d.combat, c, p.qty, { boss: p.boss, grp: p.grp, hid: p.hid, pers: p.pers }); });
  return d;
}


// ---------------------------------------------------------------- setup, initiative, late arrivals
// Heroes still waiting for an initiative number (the sheet that opens after Roll initiative lists them).
export const pcsPending = cb => (cb ? cb.rows.filter(r => r.kind === "pc" && r.init == null && !r.out) : []);
// Roll for every enemy and ally creature; heroes keep what they have (the DM types their numbers).
// Enemy initiative by the campaign's rule: "each" rolls one die per creature, "group" one per kind, "score" uses 10 + bonus.
const kindKey = r => r.mid || r.name.replace(/\s+\d+$/, "");
function monInit(r, mode, rng, rolled) {
  if (mode === "score") return 10 + r.bonus;
  if (mode !== "group") return 1 + Math.floor(rng() * 20) + r.bonus;
  const k = kindKey(r); if (!(k in rolled)) rolled[k] = 1 + Math.floor(rng() * 20);
  return rolled[k] + r.bonus;
}
export function rollEnemies(cb, { rng = Math.random, pcs = false, mode = "each" } = {}) {
  const rolled = {};
  cb.rows.forEach(r => { if (r.kind !== "pc") r.init = monInit(r, mode, rng, rolled); else if (pcs) r.init = 1 + Math.floor(rng() * 20) + r.bonus; });
  return sortRows(cb);
}
// Roll only for creatures that joined with no number (a late arrival); heroes wait for the DM.
export function rollNew(cb, { rng = Math.random, mode = "each" } = {}) {
  const rolled = {};
  cb.rows.forEach(r => { if (r.kind !== "pc" && r.init != null) rolled[kindKey(r)] = r.init - r.bonus; });
  cb.rows.forEach(r => { if (r.kind !== "pc" && r.init == null) r.init = monInit(r, mode, rng, rolled); });
  return sortRows(cb);
}
// Party cards that are not in the fight yet (and not dead).
export const missingParty = (d, cb) => Object.values(d.party).filter(c => !c.dead && !(cb && cb.rows.some(r => r.card === c.id))).sort((a, b) => a.name.localeCompare(b.name));
export function addParty(cb, cards, pcfx) { const rows = cards.map(c => rowFromCard(c, pcfx && pcfx[c.id])); rows.forEach(r => { r.init = null; cb.rows.push(r); }); return rows; }
// A new fight: the chosen party members plus the picked creatures. Enemies roll at once; sorted; not started.
export function startFight(d, { off = [], rng = Math.random, pcs = false, hp = null } = {}) {
  d.combat = newCombat();
  Object.values(d.party).filter(c => !c.dead && !off.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name)).forEach(c => { const r = rowFromCard(c, d.pcfx && d.pcfx[c.id]); r.init = null; d.combat.rows.push(r); });
  d.enc.picks.forEach(p => { const c = pickCreature(d, p); if (c) addCreatures(d.combat, c, p.qty, { boss: p.boss, grp: p.grp, hid: p.hid, pers: p.pers, hp }); });
  rollEnemies(d.combat, { rng, pcs, mode: d.rules && d.rules.mInit });
  return d.combat;
}
// One more of the same creature as a row already in the fight (numbering continues).
export function duplicateRow(cb, r, { rng = Math.random, hp = null, mode = "each" } = {}) {
  if (!r || r.kind === "pc") return null;
  const base = r.name.replace(/\s+\d+$/, "");
  const before = new Set(cb.rows.map(x => x.id));
  addCreatures(cb, { name: base, hp: r.hp, ac: r.ac, init: r.bonus, xp: r.xp, mid: r.mid }, 1, { boss: false, grp: r.grp, hp });
  const made = cb.rows.find(x => !before.has(x.id)); if (made) { made.ally = r.ally; made.note = r.note; }
  rollNew(cb, { rng, mode }); return made;
}

// ---------------------------------------------------------------- rewards
// XP pace. Slow halves and fast doubles every XP number the table sees; the screen never says so.
export const XP_MODES = [["slow", "Slow", .5], ["normal", "Normal", 1], ["fast", "Fast", 2]];
export const xpMult = d => { const m = XP_MODES.find(x => x[0] === (d.opts && d.opts.xpMode)); return m ? m[2] : 1; };
export const adjXp = (d, n) => Math.floor(Math.max(0, n) * xpMult(d));
// Party cards as stand-in rows for the exploration screen (same ids as the cards, so health changes still animate).
export const partyRows = d => Object.values(d.party).filter(c => !c.dead).sort((a, b) => a.name.localeCompare(b.name)).map(c => ({ ...rowFromCard(c), id: c.id }));
// What the table sees when a fight ends: every hero with health at the start and now, and the XP each one gets (already paced).
export function fightResults(d) {
  const cb = d.combat; if (!cb) return null;
  const rec = recipients(d), total = adjXp(d, defeatedXp(cb) + d.rw.xp), each = splitEven(total, rec.n).each;
  const heroes = cb.rows.filter(r => r.kind === "pc").map(r => ({ r, lost: r.start - r.cur, gets: !r.card || rec.cards.some(c => c.id === r.card) }));
  return { each, total, count: defeatedCount(cb), heroes, round: cb.round };
}

// XP of the creatures marked defeated in the running fight (heroes never count).
export const defeatedXp = cb => (cb ? cb.rows.filter(r => r.kind === "mon" && r.out).reduce((s, r) => s + r.xp, 0) : 0);
export const defeatedCount = cb => (cb ? cb.rows.filter(r => r.kind === "mon" && r.out).length : 0);
// An even split; whatever does not divide stays with the DM.
export function splitEven(total, n) { n = Math.max(1, n | 0); total = Math.max(0, total | 0); return { each: Math.floor(total / n), left: total % n }; }
// Who shares a reward: the imported party minus anyone left out; with no party, n unnamed characters.
export function recipients(d) {
  const all = Object.values(d.party);
  if (!all.length) return { cards: [], n: d.enc.n };
  const cards = all.filter(c => !c.dead && !d.rw.skip.includes(c.id)); return { cards, n: cards.length };
}
// Level a character would reach with this much XP (thresholds passed in so this module stays free of rules.js).
export function levelFor(xp, table) { let lv = 1; table.forEach((t, i) => { if (xp >= t) lv = i + 1; }); return lv; }


// ---------------------------------------------------------------- player view (the table screen)
// Friendly side = the party plus creatures marked as allies.
export const isFriend = r => r.kind === "pc" || !!r.ally;
// ok | bloodied (half or less) | down (0 HP, still in the fight) | out (removed from the fight)
export const hpState = r => (r.out ? "out" : r.cur <= 0 ? "down" : r.cur * 2 <= r.hp ? "bloodied" : "ok");
// Both sides in initiative order (those out of the fight last), and the turn order starting with whoever acts now.
export function stageOf(cb, { hidden = false } = {}) {
  if (!cb) return null;
  const rows = cb.rows, byOut = (a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0), vis = r => hidden || !r.hid;
  const order = cb.started && rows.length ? [...rows.slice(cb.turn), ...rows.slice(0, cb.turn)] : rows.slice();
  return {
    round: cb.round, started: cb.started, turnId: cb.started && rows[cb.turn] ? rows[cb.turn].id : "",
    friends: rows.filter(r => isFriend(r) && vis(r)).sort(byOut), foes: rows.filter(r => !isFriend(r) && vis(r)).sort(byOut), order: order.filter(r => !r.out && vis(r))
  };
}

// ---- manual characters: hit points guessed from class and level (13 Con, average rolls), and the pieces the guess uses
export const abMod = n => Math.floor((n - 10) / 2);
export const guessHp = (hd, level, conMod = 1) => { const h = num(hd, 4, 20, 8), l = num(level, 1, 20, 1); return Math.max(1, h + conMod + (l - 1) * Math.max(1, Math.floor(h / 2) + 1 + conMod)); };

// ---- custom stat blocks (a monster the DM edited and saved on purpose): kept per campaign, id u-<slug>
export const MAX_MONS = 500; // one list for every campaign
export function cleanMon(m) {
  if (!m || typeof m !== "object" || !txt(m.name, 60) || !Array.isArray(m.abil) || m.abil.length !== 6) return null;
  const ents = l => (Array.isArray(l) ? l : []).slice(0, 40).map(e => ({ n: txt(e && e.n, 80), d: long(e && e.d, 4000), ...(e && e.u ? { u: txt(e.u, 40) } : {}) })).filter(e => e.n || e.d);
  const o = { ...m };
  o.id = txt(m.id, 40) || "u-" + uid(); o.name = txt(m.name, 60);
  o.abil = m.abil.map(x => num(x, 1, 30, 10)); o.hp = num(m.hp, 1, 99999, 1); o.ac = num(m.ac, 0, 60, 10); o.xp = num(m.xp, 0, 1e8, 0);
  ["traits", "actions", "bonus", "reactions", "legendary"].forEach(k => { o[k] = ents(m[k]); });
  if (m.presets) o.presets = cleanFx(m.presets); // effects of its own, offered first under Conditions; `start` names the ones that are on from the start
  if (m.counters) o.counters = cleanCounters(m.counters);
  if (m.start) o.start = (Array.isArray(m.start) ? m.start : []).map(n => txt(n, 30)).filter(Boolean).slice(0, 12);
  if (m.vers) o.vers = cleanVers(m.vers); else delete o.vers;
  return o;
}
// Studio versions of one enemy: each holds a full copy without its own id or versions (js/monver.js).
const cleanVers = list => (Array.isArray(list) ? list : []).map(v => {
  const c = v && v.m && cleanMon({ ...v.m, vers: null }); if (!c) return null;
  const { id, ...m } = c;
  return { id: txt(v.id, 24) || uid(), name: txt(v.name, 40) || "Version", at: num(v.at, 0, 4e12, 0), m, ...(v.auto ? { auto: true } : {}) };
}).filter(Boolean).slice(0, MAX_VERS + 1);
// Add a flat bonus to every attack roll and damage roll written in an action's text: "Attack Roll: +7" and "11 (2d6 + 4) Slashing damage".
export function bakeBonus(text, atk, dmg) {
  let t = String(text || "");
  if (!/Attack Roll/.test(t)) return t;
  if (atk) t = t.replace(/(Attack Roll: )([+-]\d+)/g, (_, a, n) => a + (parseInt(n, 10) + atk >= 0 ? "+" : "") + (parseInt(n, 10) + atk));
  if (dmg) t = t.replace(/(\d+) \((\d+)d(\d+)(?: ([+-]) (\d+))?\)/g, (_, avg, c, s, sg, f) => { const flat = (sg === "-" ? -1 : 1) * (parseInt(f, 10) || 0) + dmg, a = Math.floor(c * (+s + 1) / 2 + flat); return `${Math.max(1, a)} (${c}d${s}${flat ? ` ${flat < 0 ? "-" : "+"} ${Math.abs(flat)}` : ""})`; });
  return t;
}
export function customFrom(mon, row, atk, dmg) {
  const cp = JSON.parse(JSON.stringify(mon)), bk = l => (l || []).map(e => ({ ...e, d: bakeBonus(e.d, atk, dmg) }));
  delete cp.vers; cp.id = "u-" + uid(); cp.name = row.name; cp.hp = row.hp; cp.ac = row.ac; cp.hpRoll = ""; cp.init = row.bonus;
  cp.actions = bk(cp.actions); cp.bonus = bk(cp.bonus); cp.reactions = bk(cp.reactions); cp.legendary = bk(cp.legendary); cp.custom = true;
  return cleanMon(cp);
}

// ---------------------------------------------------------------- campaign setup
export const RULE_OPTS = { lvl: ["xp", "milestone"], explore: ["seat", "roll"], mInit: ["each", "group", "score"], mHp: ["avg", "roll", "max"], crit: ["dice", "max"] };
export function cleanRules(o) {
  const x = o && typeof o === "object" ? o : {}, out = {};
  Object.keys(RULE_OPTS).forEach(k => { out[k] = RULE_OPTS[k].includes(x[k]) ? x[k] : RULE_OPTS[k][0]; });
  out.dmTurn = !!x.dmTurn; out.dmName = txt(x.dmName, 24); out.notes = long(x.notes, 2000);
  return out;
}
export const milestone = d => !!(d.rules && d.rules.lvl === "milestone");
// Every hit die at its highest, for the "Maximum" enemy HP rule. 0 when the dice cannot be read.
export function maxOfRoll(roll) { const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(String(roll || "").replace(/\s+/g, "")); return m ? Math.max(1, m[1] * m[2] + (parseInt(m[3], 10) || 0)) : 0; }

// ---------------------------------------------------------------- dungeon turns
// The DM's own turn in the order is the id "dm"; a card can never have it.
export const DM_SEAT = "dm";
export function cleanWalk(o) {
  const x = o && typeof o === "object" ? o : {}, rolls = {};
  if (x.rolls && typeof x.rolls === "object") Object.keys(x.rolls).slice(0, 60).forEach(k => { rolls[txt(k, 24)] = num(x.rolls[k], -20, 60, 0); });
  const out = { order: [...new Set((Array.isArray(x.order) ? x.order : []).map(v => txt(v, 24)).filter(Boolean))].slice(0, 60), at: txt(x.at, 24), n: num(x.n, 1, 9999, 1), rolls };
  const hit = cleanHit(x.hit); if (hit) out.hit = hit;
  return out;
}
export const here = (d, c) => !c.dead && !d.away.includes(c.id);
// Every seat at the table, away players included, so a seat is kept while its player is out.
function seats(d) {
  const all = Object.values(d.party).sort((a, b) => a.name.localeCompare(b.name)).map(c => c.id).concat(DM_SEAT);
  const kept = d.walk.order.filter(id => all.includes(id));
  return kept.concat(all.filter(id => !kept.includes(id)));
}
const seated = d => id => (id === DM_SEAT ? d.rules.dmTurn : !!d.party[id] && here(d, d.party[id]));
export const walkList = d => seats(d).filter(seated(d));
// On to the next seat; passing the top of the order counts a new turn.
export function walkNext(d) {
  const all = seats(d), ok = seated(d), list = all.filter(ok), w = d.walk;
  if (!list.length) return w;
  const i = all.indexOf(w.at);
  if (i < 0) { w.at = list[0]; return w; }
  for (let k = 1; k <= all.length; k++) { const id = all[(i + k) % all.length]; if (ok(id)) { if (i + k >= all.length) w.n = Math.min(9999, w.n + 1); w.at = id; break; } }
  return w;
}
// Swap with the neighbour above (-1) or below (+1).
export function walkMove(d, id, step) {
  const list = walkList(d), i = list.indexOf(id), j = i + step;
  if (i < 0 || j < 0 || j >= list.length) return false;
  const all = seats(d), a = all.indexOf(id), b = all.indexOf(list[j]); all[a] = list[j]; all[b] = id; d.walk.order = all; return true;
}
// A rolled order: d20 plus initiative bonus, highest first. The DM's seat rolls a bare d20. Starts over at turn 1.
export function walkRoll(d, rng = Math.random) {
  const ok = seated(d), rolls = {};
  seats(d).filter(ok).forEach(id => { rolls[id] = 1 + Math.floor(rng() * 20) + (id === DM_SEAT ? 0 : d.party[id].init); });
  d.walk.order = seats(d).sort((a, b) => (ok(b) ? rolls[b] : -99) - (ok(a) ? rolls[a] : -99));
  d.walk.rolls = rolls; d.walk.at = ""; d.walk.n = 1;
  return d.walk;
}
export const walkReset = d => { d.walk.at = ""; d.walk.n = 1; };

// ---------------------------------------------------------------- party outside a fight
// A card as a creature row, so the fight's damage, healing and conditions work on it; writeCard puts the result back.
export const cardRow = (d, c) => ({ ...rowFromCard(c, d.pcfx && d.pcfx[c.id]), id: c.id });
export function writeCard(d, r) {
  const c = r && d.party[r.card]; if (!c) return;
  c.cur = cap(r.cur, c.hp); c.temp = num(r.temp, 0, 9999, 0);
  c.conds = r.conds.map(x => x.n).slice(0, 20); c.conc = r.conc ? c.conc || "Spell" : "";
}
export function longRest(d) {
  Object.values(d.party).forEach(c => { if (c.dead || d.away.includes(c.id)) return; c.cur = c.hp; c.temp = 0; c.exh = Math.max(0, c.exh - 1); c.conc = ""; });
}
