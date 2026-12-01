// Damage types for the roll card: the list of types, how a roll's damage is split into one row per type,
// and what a resistance / vulnerability / immunity does to a row. Pure: no DOM. ASCII only.
import { rollFormula, applyDieRules } from "./dice.js";

// id, label, hue (row tint), fx = particle effect played when the row lands, glyph = SVG path in a 24x24 box.
export const TYPES = {
  acid:        { label: "Acid",        hue: "#9BE05A", fx: "bubble", glyph: "M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z M9 15a3 3 0 0 0 3 3" },
  bludgeoning: { label: "Bludgeoning", hue: "#C9A27A", fx: "dust",   glyph: "M5 19l8-8 M11 5l8 8-3 3-8-8z" },
  cold:        { label: "Cold",        hue: "#8EDCFF", fx: "snow",   glyph: "M12 3v18 M4.5 7.5l15 9 M19.5 7.5l-15 9 M9.5 4.5L12 7l2.5-2.5 M9.5 19.5L12 17l2.5 2.5" },
  fire:        { label: "Fire",        hue: "#FF8A3D", fx: "flame",  glyph: "M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" },
  force:       { label: "Force",       hue: "#C2A6FF", fx: "ring",   glyph: "M12 3l2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z" },
  lightning:   { label: "Lightning",   hue: "#FFE45C", fx: "spark",  glyph: "M13 2L5 13h6l-1 9 8-12h-6z" },
  necrotic:    { label: "Necrotic",    hue: "#B089D6", fx: "wisp",   glyph: "M12 4a6 6 0 0 0-4 10v4h8v-4a6 6 0 0 0-4-10z M10 12h.01 M14 12h.01 M10 18v2 M14 18v2" },
  piercing:    { label: "Piercing",    hue: "#D8D2C4", fx: "streak", glyph: "M4 20L19 5 M19 5h-7 M19 5v7" },
  poison:      { label: "Poison",      hue: "#7FD66A", fx: "bubble", glyph: "M8 4h8 M10 4v5l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V4 M9 15h6" },
  psychic:     { label: "Psychic",     hue: "#FF8FD0", fx: "ring",   glyph: "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" },
  radiant:     { label: "Radiant",     hue: "#FFD768", fx: "rays",   glyph: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2" },
  slashing:    { label: "Slashing",    hue: "#E6E1D3", fx: "streak", glyph: "M5 19L19 5 M14 5h5v5" },
  thunder:     { label: "Thunder",     hue: "#9FB8FF", fx: "ring",   glyph: "M5 15a4 4 0 0 1 1-7.7A5.5 5.5 0 0 1 17 8a3.5 3.5 0 0 1 0 7z M9 18l-1 3 M14 18l-1 3" },
  healing:     { label: "Healing",     hue: "#7BE0A6", fx: "heal",   glyph: "M12 5v14 M5 12h14" }
};
export const TYPE_IDS = Object.keys(TYPES);
const GENERIC = { label: "Damage", hue: "#E8D9B4", fx: "none", glyph: "M5 12h14 M12 5v14" };
export const typeInfo = id => TYPES[id] || GENERIC;

// "Fire", "fire damage", "Cold, Fire, Lightning or Thunder" -> the first known type word, else "".
export function normType(s) {
  const t = String(s || "").toLowerCase();
  let best = "", at = 1e9;
  TYPE_IDS.forEach(id => { const i = t.search(new RegExp("\\b" + id + "\\b")); if (i >= 0 && i < at) { at = i; best = id; } });
  return best;
}
// Every type a text lists ("Cold, Fire, Lightning or Thunder" -> 4 ids), in the order written.
export function typesIn(s) {
  const t = String(s || "").toLowerCase(), out = [];
  TYPE_IDS.forEach(id => { const i = t.search(new RegExp("\\b" + id + "\\b")); if (i >= 0) out.push([i, id]); });
  return out.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}

// Sources the rules give a fixed type; anything else reads its own note, then falls back to the weapon's type.
const NAMED = [
  [/hunter'?s mark/i, "force"], [/\bhex\b/i, "necrotic"], [/divine (smite|favor)/i, "radiant"], [/searing smite/i, "fire"],
  [/thunderous smite/i, "thunder"], [/wrathful smite/i, "necrotic"], [/(shining|blinding) smite/i, "radiant"],
  [/flame tongue|flame blade|fire/i, "fire"], [/frost brand|cold/i, "cold"], [/lightning/i, "lightning"], [/radiant/i, "radiant"], [/necrotic/i, "necrotic"],
  [/poison/i, "poison"], [/thunder/i, "thunder"], [/acid/i, "acid"], [/psychic/i, "psychic"], [/force/i, "force"]
];
export function inferType(src, note, fallback) {
  const own = normType(note); if (own && typesIn(note).length === 1) return own;
  for (const [re, id] of NAMED) if (re.test(src || "")) return id;
  return own || normType(fallback) || "";
}

// ---- building the damage list ----
// spec.dmg = { dice, mod, type, extras: [{ id?, src, dice?, flat?, type? }], reroll }  ->  components in roll order.
// The first component is the attack or spell itself (base: true); the rest are added dice and flat bonuses.
export function componentsOf(dmg, queued) {
  const base = { id: "base", src: dmg.label || "Damage", dice: dmg.dice || "", flat: dmg.mod || 0, type: normType(dmg.type), base: true };
  const list = [base];
  (dmg.extras || []).forEach((x, i) => list.push({ id: x.id || "x" + i, src: x.src, dice: x.dice || "", flat: x.flat || 0, type: x.type ? normType(x.type) || x.type : "", fromBase: true }));
  (queued || []).forEach(x => list.push({ id: x.id, src: x.src, dice: x.dice || "", flat: x.flat || 0, type: normType(x.type), rider: true, double: !!x.double }));
  // a component with no type of its own takes the base type: Sneak Attack is the weapon's damage.
  list.forEach(c => { if (!c.type) c.type = base.type; });
  return list;
}

// Roll one component. crit doubles its dice (never flat bonuses). Returns { c, r, extra, rnote, total }.
export function rollComponent(c, { crit = false, reroll = [] } = {}) {
  const f = (c.dice ? c.dice : "") + (c.flat ? (c.flat > 0 && c.dice ? "+" : "") + c.flat : "");
  const r = f ? rollFormula(f) : null;
  if (!r) return { c, r: { total: c.flat || 0, mod: c.flat || 0, groups: [], rolls: [] }, extra: null, rnote: "", total: Math.max(0, c.flat || 0), noDice: true };
  if (!r.groups.length) return { c, r, extra: null, rnote: "", total: Math.max(0, r.total), noDice: true };
  const extra = crit && c.dice ? rollFormula(c.dice) : null;
  const fx = c.base || c.fromBase ? applyDieRules(r, reroll) : [], fxx = extra && (c.base || c.fromBase) ? applyDieRules(extra, reroll) : [];
  const notes = [...fx, ...fxx];
  const rnote = notes.length ? " (" + [...new Set((reroll || []).map(x => x.src))].join(", ") + ": " + notes.join(", ") + ")" : "";
  return { c, r, extra, rnote, total: Math.max(0, r.total + (extra ? extra.total : 0)) };
}

// Group rolled components by type, keeping their order of first appearance.
export function groupByType(rolled) {
  const out = [];
  rolled.forEach(x => {
    let g = out.find(y => y.type === x.c.type);
    if (!g) { g = { type: x.c.type, parts: [], mode: "normal" }; out.push(g); }
    g.parts.push(x);
  });
  return out;
}
export const rawTotal = g => g.parts.reduce((t, p) => t + p.total, 0);

// Resistance halves (rounded down), vulnerability doubles, immunity zeroes.
export const MODES = ["normal", "resist", "vuln", "immune"];
export const MODE_LABEL = { normal: "Normal", resist: "Resistant", vuln: "Vulnerable", immune: "Immune" };
export function applyMode(n, mode) { return mode === "resist" ? Math.floor(n / 2) : mode === "vuln" ? n * 2 : mode === "immune" ? 0 : n; }
export const groupTotal = g => applyMode(rawTotal(g), g.mode);
export const grandTotal = groups => groups.reduce((t, g) => t + groupTotal(g), 0);
export function nextMode(mode) { return MODES[(MODES.indexOf(mode) + 1) % MODES.length]; }

// Every die of a group, plain: [{ sides, value, dropped, crit, sign }] (flat bonuses are not dice).
export function diceOfGroup(g) {
  const out = [];
  g.parts.forEach(p => {
    [[p.r, false], [p.extra, true]].forEach(([R, crit]) => { if (R) R.groups.forEach(gr => gr.rolls.forEach((v, i) => out.push({ sides: gr.sides, value: v, dropped: !gr.keptIdx.has(i), crit, sign: gr.sign }))); });
  });
  return out;
}
export const flatOfGroup = g => g.parts.reduce((t, p) => t + (p.r ? p.r.mod || 0 : 0), 0);

// A big pool is shown as one line per die size: [{ sides, n, sum }].
export function poolSummary(g) {
  const by = {};
  diceOfGroup(g).forEach(d => { if (d.dropped) return; const k = d.sides; by[k] = by[k] || { sides: k, n: 0, sum: 0 }; by[k].n += 1; by[k].sum += d.sign * d.value; });
  return Object.values(by).sort((a, b) => b.sides - a.sides);
}
export const BIG_POOL = 8;

// What the roll card commits: one part per type, labelled "<Type> damage", with the dice in the breakdown.
export function partsOf(groups, label) {
  const heal = label === "Healing";
  return groups.map(g => {
    const info = typeInfo(g.type), dice = diceOfGroup(g), flat = flatOfGroup(g);
    const faces = dice.map(d => (d.dropped ? "~" : "") + (d.sign < 0 ? "-" : "") + d.value).join(", ");
    const tag = g.mode !== "normal" ? " (" + MODE_LABEL[g.mode].toLowerCase() + ")" : "";
    return { label: (heal ? "Healing" : (g.type ? info.label + " damage" : "Damage")) + tag, total: groupTotal(g), bd: (faces ? "[" + faces + "]" : "") + (flat ? (faces ? " " : "") + (flat > 0 ? "+ " : "- ") + Math.abs(flat) : ""), type: g.type, crit: dice.some(d => d.crit) };
  });
}
