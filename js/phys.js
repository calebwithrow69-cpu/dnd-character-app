// Physical traits (age, height, weight, eyes, hair, skin): plain short text, kept on the character as c.phys.
export const PHYS = [
  ["age", "Age", "e.g. 27"], ["height", "Height", "e.g. 5 ft 9 in"], ["weight", "Weight", "e.g. 160 lb"],
  ["eyes", "Eyes", "e.g. Green"], ["hair", "Hair", "e.g. Black"], ["skin", "Skin", "e.g. Tan"]
];
export const PHYS_KEYS = PHYS.map(p => p[0]);
export function physOf(src) {
  const o = {};
  PHYS_KEYS.forEach(k => { const v = src && typeof src[k] === "string" ? src[k].replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 40) : ""; o[k] = v; });
  return o;
}
export const physFilled = p => PHYS_KEYS.some(k => p && p[k]);

// Seeded roll for age, height and weight. Reads the species' own text (Size "about 4-7 feet tall", Age / Life Span lines, the description),
// falls back to size, and never invents a species table. Same inputs and seed give the same result.
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export function prng(seed) { let a = hash(seed); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const bell = r => (r() + r() + r()) / 3;
const num = s => +String(s).replace(/,/g, "");
export function heightRange(sp, size) {
  const facts = (sp && sp.facts) || [];
  const txt = facts.filter(f => /^size$/i.test(f.k)).map(f => f.v).join(" ");
  const parts = [...txt.matchAll(/(Small|Medium)?[^()]*?\(about\s+(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*feet/gi)];
  const want = /small/i.test(size || "") ? "small" : "medium";
  let m = parts.find(p => (p[1] || "").toLowerCase() === want) || parts.find(p => !p[1]) || parts[0];
  if (m && parts.length > 1 && (m[1] || "").toLowerCase() !== want) { const q = parts.find(p => (p[1] || "").toLowerCase() === want); if (q) m = q; }
  if (m) return { lo: +m[2] * 12, hi: +m[3] * 12, from: "species" };
  return want === "small" || /^small$/i.test(txt.trim()) ? { lo: 30, hi: 46, from: "size" } : { lo: 54, hi: 78, from: "size" };
}
export function ageRange(sp) {
  const facts = (sp && sp.facts) || [], text = facts.filter(f => /^(age|life ?span)$/i.test(f.k)).map(f => f.v).join(" ") + " " + ((sp && sp.desc) || "");
  const adult = (text.match(/adulthood (?:around|by|at)(?: the)? age(?: of)? (\d+)/i) || [])[1];
  const maxM = text.match(/(?:life ?span of(?: about| around)?|live(?:s)? (?:to be )?(?:about|around|up to|over|for up to|for around)?|known to live up to|can live to be about|live to be about)\s*(\d[\d,]*)\s*years/i);
  const max = maxM ? num(maxM[1]) : 0;
  if (adult || max) return { adult: adult ? +adult : 18, max: max || 80, from: "species" };
  return { adult: 18, max: 80, from: "default" };
}
// c = { species, size, abilities {str,con}, name, id }; sp = parseSpecies(species entry) plus desc; seed = integer, bump it to reroll
export function rollPhys(c, sp, seed = 0) {
  const r = prng([c.name || "", c.id || "", c.species || "", c.class || "", seed].join("|"));
  const ab = c.abilities || {}, str = +ab.str || 10, con = +ab.con || 10;
  const hr = heightRange(sp, c.size), ar = ageRange(sp);
  const pct = Math.max(0.03, Math.min(0.97, bell(r) + (str - 10) * 0.012));
  const inches = Math.round(hr.lo + (hr.hi - hr.lo) * pct);
  const span = Math.max(1, ar.max - ar.adult);
  const age = Math.round(ar.adult + span * 0.5 * Math.pow(r(), 1.4));
  const bmi = Math.max(17, Math.min(35, 21.5 + (str - 10) * 0.35 + (con - 10) * 0.15 + (r() - 0.5) * 5));
  const lb = Math.max(10, Math.round(inches * inches * bmi / 703 / 5) * 5);
  return { age: String(age), height: Math.floor(inches / 12) + " ft " + (inches % 12) + " in", weight: lb + " lb", from: { height: hr.from, age: ar.from } };
}
// Fill only what is empty; `all` replaces the three rolled fields. Returns a new object.
export function applyRoll(cur, rolled, all) {
  const o = { ...(cur || {}) };
  for (const k of ["age", "height", "weight"]) if (all || !String(o[k] || "").trim()) o[k] = rolled[k];
  return o;
}
export const physTyped = p => ["age", "height", "weight"].some(k => p && String(p[k] || "").trim());
