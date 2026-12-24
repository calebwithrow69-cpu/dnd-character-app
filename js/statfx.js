// Stat change markers: which numbers on the sheet are raised or lowered by a TEMPORARY effect
// (condition, spell effect, drain, custom bonus, encumbrance), and by what. Permanent feature
// bonuses (Defense, Fast Movement) are not listed, so a marker means "something is acting on you now".
import { collectEffects, evalExpr } from "./effects.js";
import { ABILITIES, ABILITY_LABEL, SKILLS } from "./rules.js";

const TARGET = /^(speed|init|ac|pp|spell\.dc|spell\.atk|hp\.max|abil\.[a-z]{3}|save\.[a-z]{3}|skill\.[a-z0-9-]+)$/;

// { key: { net, parts: [{ src, v }] } } for every stat whose temporary effects do not cancel out.
export function statFx(c) {
  const out = {};
  const add = (k, src, v) => { const o = out[k] || (out[k] = { net: 0, parts: [] }); o.net += v; o.parts.push({ src, v }); };
  collectEffects(c || {}).forEach(e => {
    if (!e.temp || (e.item && !e.spellfx)) return; // what you wear is part of you, not something acting on you now
    if (e.op === "max" && /^abil\./.test(e.t)) { const gain = Number(evalExpr(e.v, c, {})) - (Number((c.abilities || {})[e.t.slice(5)]) || 10); if (gain > 0) add(e.t, e.src, gain); return; }
    if ((e.op || "add") !== "add" || e.rider) return;
    let v = typeof e.v === "number" ? e.v : 0;
    if (typeof e.v !== "number") { try { v = Number(evalExpr(e.v, c, {})) || 0; } catch (err) { v = 0; } }
    if (!v) return;
    if (e.t === "save.all") ABILITIES.forEach(a => add("save." + a, e.src, v));
    else if (e.t === "skill.all") SKILLS.forEach(s => add("skill." + s.id, e.src, v));
    else if (TARGET.test(e.t)) add(e.t, e.src, v);
  });
  Object.keys(out).forEach(k => { if (!out[k].net) delete out[k]; });
  return out;
}

export const fxDir = (fx, key) => { const o = fx && fx[key]; return !o || !o.net ? "" : o.net > 0 ? "up" : "down"; };
export const fxClass = (fx, key) => { const d = fxDir(fx, key); return d ? "fxc-" + d : ""; };

const UNIT = { speed: " ft" };
export function fxLabel(key) {
  if (key === "speed") return "Speed";
  if (key === "init") return "Initiative";
  if (key === "ac") return "Armor Class";
  if (key === "pp") return "Passive Perception";
  if (key === "spell.dc") return "Spell save DC";
  if (key === "spell.atk") return "Spell attack";
  if (key === "hp.max") return "Hit point maximum";
  const [k, id] = key.split(".");
  if (k === "abil") return (ABILITY_LABEL[id] || id) + " score";
  if (k === "save") return (ABILITY_LABEL[id] || id) + " save";
  if (k === "skill") { const s = SKILLS.find(x => x.id === id); return s ? s.label : id; }
  return key;
}
export const fxUnit = key => UNIT[key] || "";
const sg = n => (n > 0 ? "+" : "\u2212") + Math.abs(n);
export const fxSigned = (v, key) => sg(v) + fxUnit(key);

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
// The small arrow button next to a number. Empty when nothing temporary acts on the stat.
// `at` (1-4) is only for the quick strip, where the button floats over the cell.
// The one arrow drawing, shared with the effects menu (stroked, 24 grid).
export const ARROW = {
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v13M6 13l6 6 6-6"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>',
  flat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>'
};
export function fxMark(fx, key, at) {
  const o = fx && fx[key]; if (!o) return "";
  const d = o.net > 0 ? "up" : "down";
  const label = `${fxLabel(key)} ${d === "up" ? "raised" : "lowered"} by ${Math.abs(o.net)}${fxUnit(key)}: ${o.parts.map(p => p.src).join(", ")}`;
  return `<button class="fxm ${d}" data-a="statFxOpen" data-k="${esc(key)}" ${at ? `style="--i:${at}"` : ""} aria-label="${esc(label)}" title="${esc(label)}">${ARROW[d]}</button>`;
}
