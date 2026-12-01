// Species-aware name generator. Data lives in namedata.js (cultures); this file is only the engine.
// A culture: { parts: {slot: spec}, templates: [[pattern, weight], ...], variants?: {key: {parts?, templates?}} }
// A part spec is a list (pick one), { syl } (compose syllables), { join: [listA, listB] } (compound) or { any: [spec, ...] } (pick a spec).
// A pattern is text with {slot} placeholders. Same inputs and seed always give the same name.
import { prng } from "./phys.js";
import { CULTURES, SPECIES_CULTURE, FALLBACK } from "./namedata.js";

const DEFAULT_VARIANT = { Duergar: "gray", Altmer: "high", Eladrin: "high", Azurite: "high", Bosmer: "wood" };
const cap = s => s.replace(/(^|[\s\-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
const pick = (l, r) => l[Math.floor(r() * l.length)];
function weighted(list, r) {
  const total = list.reduce((t, x) => t + (x[1] || 1), 0); let n = r() * total;
  for (const x of list) { n -= (x[1] || 1); if (n < 0) return x[0]; }
  return list[0][0];
}
function compose(sp, r) {
  const n = sp.len[0] + Math.floor(r() * (sp.len[1] - sp.len[0] + 1));
  let out = "";
  for (let i = 0; i < n && out.length < (sp.max || 11); i++) {
    const first = i === 0, last = i === n - 1 || out.length >= (sp.max || 11) - 3;
    const on = first && sp.start ? pick(sp.start, r) : (r() < (sp.onP == null ? 0.85 : sp.onP) || first ? pick(sp.on, r) : "");
    const co = last && sp.end && r() < 0.8 ? pick(sp.end, r) : (r() < (sp.coP == null ? 0.35 : sp.coP) ? pick(sp.co || [""], r) : "");
    out += on + pick(sp.nu, r) + co;
  }
  out = out.replace(/(.)\1{2,}/g, "$1$1").replace(/([aiu])\1/g, "$1");
  return (sp.pre && r() < (sp.preP || 0.2) ? pick(sp.pre, r) : "") + out + (sp.suf && r() < (sp.sufP || 0.2) ? pick(sp.suf, r) : "");
}
function make(spec, r) {
  if (Array.isArray(spec)) return pick(spec, r);
  if (spec.syl) return cap(compose(spec.syl, r));
  if (spec.join) return cap(pick(spec.join[0], r) + (spec.sep || "") + pick(spec.join[1], r));
  if (spec.any) return make(pick(spec.any, r), r);
  return "";
}
export function cultureOf(species, variant) {
  const base = String(species || "").trim();
  const id = SPECIES_CULTURE[base] || SPECIES_CULTURE[base.replace(/\s*\(.*\)$/, "")] || FALLBACK;
  const c = CULTURES[id] || CULTURES[FALLBACK];
  variant = variant || DEFAULT_VARIANT[base];
  const key = variant && c.variants ? Object.keys(c.variants).find(k => String(variant).toLowerCase().includes(k)) : "";
  return { id, culture: c, vkey: key || "" };
}
// opts: { seed, variant }. Species may be "Genasi (Fire)": the parenthesis counts as a variant when the culture has one.
export function generateName(species, opts = {}) {
  const sv = (String(species).match(/\((.*)\)/) || [])[1];
  const { culture, vkey, id } = cultureOf(species, opts.variant || sv);
  const v = (culture.variants && culture.variants[vkey]) || {};
  const parts = { ...culture.parts, ...(v.parts || {}) }, templates = v.templates || culture.templates;
  const r = prng([id, vkey, species || "", opts.seed == null ? 0 : opts.seed].join("|"));
  const pattern = weighted(templates, r);
  const out = pattern.replace(/\{(\w+)\}/g, (m, k) => parts[k] ? make(parts[k], r) : "");
  return out.replace(/\s+/g, " ").trim().replace(/\s+([,.])/g, "$1");
}
// Which structure a name used, for tests and for showing variety.
export function patternsOf(species, variant) {
  const { culture, vkey } = cultureOf(species, variant); const v = (culture.variants && culture.variants[vkey]) || {};
  return (v.templates || culture.templates).map(t => t[0]);
}
export const hasNaming = species => !!SPECIES_CULTURE[String(species || "").replace(/\s*\(.*\)$/, "")];
