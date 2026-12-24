// Spell effects: spells whose rules entry carries `effects` (a number on the sheet) can be applied to the
// character. An applied spell is {id, name, level, conc, effects, pick, item} in `c.spellfx`; the effects engine reads it.
// The format (up, at, fxpick, fxtemp, fxscope, fxfoe) is at the top of tools/apply-spell-effects.mjs. Pure, no DOM. ASCII only.
import { FX_TARGETS } from "./effects.js";

export const hasFx = sp => !!sp && !!((Array.isArray(sp.effects) && sp.effects.length) || sp.fxpick || sp.fxtemp);
export const spellsWithFx = lib => ((lib && lib.spells) || []).filter(hasFx).sort((a, b) => a.name.localeCompare(b.name));
const everyFx = sp => [...(sp.effects || []), ...((sp.fxpick || {}).options || []).flatMap(o => o.effects || [])];
export const upLevels = sp => (hasFx(sp) && (everyFx(sp).some(e => e.up || e.at || e.upd) || (sp.fxtemp && (sp.fxtemp.up || sp.fxtemp.upd))) ? [0, 1, 2, 3, 4, 5].map(i => sp.level + i).filter(l => l <= 9) : []);
// The effects of a spell at a slot level, with the choice made for it (sp.fxpick) or without one.
export const fxAt = (sp, lvl, pick) => [...(sp.effects || []), ...((((sp.fxpick || {}).options || []).find(o => o.n === pick) || {}).effects || [])].map(e => atLevel(e, sp, lvl));
function atLevel(e, sp, lvl) {
  const over = Math.max(0, lvl - (sp.level || 1)), { up: u, upd, every, at, ...r } = e, st = Math.floor(over / (every || 1));
  if (at) { const hit = at.filter(x => lvl >= x[0]).pop(); return hit ? { ...r, v: hit[1] } : r; }
  if (upd && typeof e.v === "string") return { ...r, v: scaleDice(e.v, upd, st) };
  return u && typeof e.v === "number" ? { ...r, v: e.v + u * st } : r;
}
// Temporary Hit Points the spell gives when it is applied: a number, dice ("2d4+9"), or { cast: true } = your spellcasting modifier.
export function tempAt(sp, lvl) {
  const t = sp && sp.fxtemp; if (!t) return null; if (t.cast) return { cast: true };
  const over = Math.max(0, lvl - (sp.level || 1));
  if (typeof t.v === "number") return t.v + (t.up || 0) * over;
  const v = t.upd ? scaleDice(t.v, t.upd, over) : t.v, m = /^(.*?)\+(\d+)$/.exec(v); return t.up ? `${m ? m[1] : v}+${(m ? +m[2] : 0) + t.up * over}` : v;
}

// Upcast scaling on an effect: `up` adds that much to a number per slot level above the spell's own;
// `upd` ("1d8") adds that many dice per step, a step being `every` levels (default 1). Dice are ASCII "NdM".
export function scaleDice(v, upd, steps) {
  const a = /^(\d*)d(\d+)$/.exec(String(v)), b = /^(\d*)d(\d+)$/.exec(String(upd));
  if (!a || !b || a[2] !== b[2]) return v;
  return ((+a[1] || 1) + (+b[1] || 1) * Math.max(0, steps)) + "d" + a[2];
}
export function makeEntry(sp, lvl, id, pick) {
  const lv = Math.max(sp.level || 1, Number(lvl) || sp.level || 1), up = upLevels(sp).length > 0;
  return { id, name: sp.name + (up ? ` (level ${lv})` : ""), level: lv, conc: !!sp.conc, effects: fxAt(sp, lv, pick), ...(pick ? { pick } : {}) };
}
const sg = n => (n > 0 ? "+" : "") + n;
const TL = { ac: "AC", "ac.base": "Base AC", "ac.floor": "AC at least", speed: "Speed", "hp.max": "Max HP", atk: "Attacks", dmg: "Damage", "save.all": "Saves", "skill.all": "All skills", init: "Initiative", pp: "Passive Perception", "spell.dc": "Spell DC", "spell.atk": "Spell attack", prof: "Proficiency Bonus", "death": "Death saves" };
const AB = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" }, cap = x => x[0].toUpperCase() + x.slice(1);
function label(e) {
  if (TL[e.t]) return TL[e.t];
  const f = FX_TARGETS.find(x => x[0] === e.t); if (f) return f[1];
  let m = /^skill\.(\w+)$/.exec(e.t); if (m) return { animal: "Animal Handling", sleight: "Sleight of Hand" }[m[1]] || cap(m[1]);
  m = /^(save|check|abil)\.(\w+)$/.exec(e.t); if (m) return AB[m[2]] + { save: " saves", check: " checks", abil: "" }[m[1]];
  return e.t;
}
const grantWord = (kind, name, e) => {
  if (kind === "resist") return "Resist " + cap(name);
  if (kind === "immune") return "Immune to " + cap(name);
  if (kind === "vuln") return "Vulnerable to " + cap(name);
  if (kind === "move") return typeof e.v === "number" ? `${cap(name)} ${e.v} ft` : `${cap(name)} at your Speed`;
  if (kind === "sense") return `${name}${typeof e.v === "number" ? ` ${e.stack ? "+" : ""}${e.v} ft` : ""}`;
  if (kind === "language") return name;
  return `${cap(name.split(".").pop())} proficiency`;
};
function line(e) {
  const g = /^grant\.(\w+)\.(.+)$/.exec(e.t); if (g) return grantWord(g[1], g[2], e);
  if (e.op === "adv" || e.op === "dis") return `${e.op === "adv" ? "Advantage" : "Disadvantage"} on ${label(e).replace(/^[A-Z](?=[a-z])/, x => (/^(Attacks|Saves|Damage|Death|Initiative|All)/.test(label(e)) ? x.toLowerCase() : x))}`;
  if (e.t === "hd.double") return "Hit Dice heal double";
  const n = label(e);
  if (/^abil\./.test(e.t) && (e.op === "max" || e.op === "set")) return `${n} ${e.v}`;
  if (typeof e.v === "number") return `${n} ${e.op === "max" || e.op === "set" ? e.v : sg(e.v)}`;
  if (typeof e.v === "string") return `${n} ${/^-/.test(e.v) ? e.v : "+" + e.v}${e.dtype ? " " + e.dtype : ""}`;
  if (e.t === "ac.base") { const b = e.v && e.v.add && typeof e.v.add[0] === "number" ? e.v.add[0] : 13; return `${n} ${b} + Dex`; }
  if (e.v && e.v.ctx === "speed") return `${n} doubled`;
  if (e.v && e.v.mul && e.v.mul[1] === -0.5) return `${n} halved`;
  if (e.v && e.v.cast) return `${n} + spell modifier`;
  if (e.v && e.v.prof) return `${n} + Proficiency Bonus`;
  if (e.t === "unarmed") return `Unarmed Strike ${e.v.dice} ${e.v.dtype || ""}`.trim();
  return n;
}
// "AC +2", "Max HP +5 (level 2)", "Resist Bludgeoning, Resist Piercing". An effect that waits for something says when.
export function summary(effects) {
  return (effects || []).map(e => line(e) + (e.rider && e.note ? ` (${e.note})` : "")).join(", ");
}
