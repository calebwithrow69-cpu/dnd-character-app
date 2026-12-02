// TV screen effects: pure data and math, no DOM. ASCII only.
// A hit is shown by a CSS class per damage type (`hit-<type>`), a boss gets angrier as its HP falls (`rage`),
// a condition gets an aura (`condFx`), and creatures share one image per group (`groupKey`).

// Damage types the DM can pick. `c` = colour of the floating number and flash, `m` = motion class suffix.
export const DTYPES = {
  slashing: { label: "Slashing", c: "#f1f1f6", m: "slash" },
  piercing: { label: "Piercing", c: "#d3dde2", m: "pierce" },
  bludgeoning: { label: "Bludgeoning", c: "#e2a96b", m: "slam" },
  fire: { label: "Fire", c: "#ff7a2a", m: "burn" },
  cold: { label: "Cold", c: "#7fd3ff", m: "freeze" },
  lightning: { label: "Lightning", c: "#ffe94d", m: "zap" },
  thunder: { label: "Thunder", c: "#b7a6ff", m: "boom" },
  acid: { label: "Acid", c: "#a6e34f", m: "sizzle" },
  poison: { label: "Poison", c: "#6fbf4a", m: "sick" },
  necrotic: { label: "Necrotic", c: "#9a63e0", m: "wither" },
  radiant: { label: "Radiant", c: "#fff1a8", m: "smite" },
  psychic: { label: "Psychic", c: "#ff7fd0", m: "warp" },
  force: { label: "Force", c: "#7aa7ff", m: "shove" }
};
export const DTYPE_LIST = Object.keys(DTYPES);
export const normType = t => { const k = String(t || "").trim().toLowerCase(); return DTYPES[k] ? k : ""; };
export const typeColor = t => (DTYPES[normType(t)] || { c: "#ffffff" }).c;
// Class for the portrait: plain hit when the type is unknown.
export const hitClass = t => "hit-" + (DTYPES[normType(t)] || { m: "plain" }).m;

// How hard a hit lands, 0 to 1: a quarter of the creature's maximum or more is a full-strength hit.
export const hitPower = (n, max) => Math.max(0.15, Math.min(1, (Number(n) || 0) / Math.max(1, (Number(max) || 1) / 4)));

// Boss anger from the share of hit points left (0 to 1). Everything is movement and scale, never a change of the picture:
// `lvl` 0..1 (eased), `tier` 0..4, `tilt` degrees, `jit` px of shake (in em at the screen), `sc` scale, `period` seconds of one idle loop,
// `pulse` seconds of the bar's pulse. Full health is calm, near zero is frantic.
export function rage(frac) {
  const v = Number(frac), f = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1;
  const lvl = Math.pow(1 - f, 1.4), tier = f > 0.75 ? 0 : f > 0.5 ? 1 : f > 0.25 ? 2 : f > 0.1 ? 3 : 4;
  return {
    lvl: Math.round(lvl * 1000) / 1000, tier, tilt: Math.round(lvl * 70) / 10, jit: Math.round(lvl * 60) / 100, sc: Math.round((1 + lvl * 0.12) * 1000) / 1000,
    period: Math.round((3.2 - lvl * 2.7) * 100) / 100, pulse: Math.round((2.4 - lvl * 2.0) * 100) / 100
  };
}

// Condition -> aura (a CSS class `a-<kind>` on an overlay) and how the picture itself is moved (`body`, a class on the inner image).
const CONDS = {
  blinded: { a: "dark" }, charmed: { a: "hearts" }, deafened: { a: "mute" }, frightened: { a: "fear", body: "cower" },
  grappled: { a: "chains" }, incapacitated: { a: "dizzy", body: "slump" }, invisible: { a: "ghost", body: "faint" }, paralyzed: { a: "volt", body: "stiff" },
  petrified: { a: "stone", body: "stone" }, poisoned: { a: "bubbles" }, prone: { a: "", body: "prone" }, restrained: { a: "chains" },
  stunned: { a: "stars", body: "dizzy" }, unconscious: { a: "zzz", body: "prone" }, exhaustion: { a: "mute", body: "slump" }
};
export function condFx(name) {
  const base = String(name || "").trim().toLowerCase().replace(/\s*\d+$/, "");
  return CONDS[base] || { a: "pulse" };
}
// The distinct auras and body motions for a list of conditions ({n}), plus concentration.
export function fxFor(conds, conc) {
  const auras = [], bodies = [];
  (conds || []).forEach(c => { const f = condFx(c && c.n); if (f.a && !auras.includes(f.a)) auras.push(f.a); if (f.body && !bodies.includes(f.body)) bodies.push(f.body); });
  if (conc && !auras.includes("focus")) auras.push("focus");
  return { auras, bodies };
}

// Image group: all "Goblin 1" .. "Goblin 20" share one image. A library monster groups by its stat block, a hand-made one by name;
// an explicit `grp` on the row wins. Party members have no group (their species portrait is used).
export const baseName = name => String(name || "").replace(/\s+\d+$/, "").trim();
export function groupKey(r) {
  if (!r || r.kind === "pc") return "";
  const g = String(r.grp || "").trim().toLowerCase(); if (g) return "g:" + g.slice(0, 40);
  if (r.mid) return "m:" + r.mid;
  return "n:" + baseName(r.name).toLowerCase().slice(0, 40);
}
export const groupLabel = r => (r && r.grp ? String(r.grp) : baseName(r && r.name));

// A hit event is written by the DM window and read by the TV window through shared storage. `seq` only grows; a window plays an event once
// and ignores one older than `ttl` ms (a window opened later must not replay an old hit).
export function newHit(prev, { id, kind, n, type, now }) {
  return { seq: (prev && prev.seq ? prev.seq : 0) + 1, id: String(id || ""), kind: kind === "heal" ? "heal" : "dmg", n: Math.max(0, Math.round(Number(n) || 0)), type: normType(type), at: now || Date.now() };
}
export const hitFresh = (hit, seen, now, ttl = 4000) => !!hit && hit.seq > (seen || 0) && now - hit.at <= ttl;
export function cleanHit(o) {
  if (!o || typeof o !== "object") return null;
  const seq = Math.floor(Number(o.seq)); if (!(seq > 0)) return null;
  return { seq, id: String(o.id || "").slice(0, 24), kind: o.kind === "heal" ? "heal" : "dmg", n: Math.max(0, Math.min(99999, Math.round(Number(o.n) || 0))), type: normType(o.type), at: Number(o.at) || 0 };
}

// What changed in one row between two draws: {kind, n} or null. Temporary hit points count as part of the pool.
export function change(prev, now) {
  if (prev == null || now == null) return null;
  const a = prev.cur + (prev.temp || 0), b = now.cur + (now.temp || 0);
  if (b < a) return { kind: "dmg", n: a - b };
  if (b > a) return { kind: "heal", n: b - a };
  return null;
}

// HP bar colour: green at full, slowly yellow, then red. Red from 18% down and it stays red (hue 0). pct 0..100 -> CSS hsl.
export function hpHue(pct) {
  const v = Number(pct), p = Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 100;
  if (p <= 18) return 0;
  return Math.round(((p - 18) / 82) * 120);
}
export const hpColor = pct => `hsl(${hpHue(pct)} 78% 46%)`;
// Boss personalities: how the picture idles and how it reacts when angry. Class `pers-<id>` on the boss block.
export const PERSONALITIES = [
  { id: "calm", label: "Calm" }, { id: "brute", label: "Brute" }, { id: "trickster", label: "Trickster" },
  { id: "undead", label: "Undead" }, { id: "dragon", label: "Dragon" }, { id: "arcane", label: "Arcane" }
];
export const normPers = p => { const k = String(p || "").toLowerCase(); return PERSONALITIES.some(x => x.id === k) ? k : ""; };
// Death sequence length (ms) and the default settings the DM can change.
export const DEATH_DEFAULT = { on: true, style: "burst", xp: true, ms: 3200 };
export const DEATH_STYLES = [{ id: "burst", label: "Beams and burst" }, { id: "fade", label: "Fade out" }, { id: "shatter", label: "Shatter" }];
export function cleanDeath(o) {
  const x = o && typeof o === "object" ? o : {};
  return { on: x.on !== false, style: DEATH_STYLES.some(s => s.id === x.style) ? x.style : "burst", xp: x.xp !== false, ms: Math.max(1500, Math.min(6000, Math.round(Number(x.ms)) || DEATH_DEFAULT.ms)) };
}
