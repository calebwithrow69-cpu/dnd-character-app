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
  return { age: String(age), height: Math.floor(inches / 12) + " ft " + (inches % 12) + " in", weight: lb + " lb", ...rollColors(c, seed), from: { height: hr.from, age: ar.from } };
}
// Fill only what is empty; `all` replaces the rolled fields. Returns a new object.
export const ROLL_KEYS = ["age", "height", "weight", "eyes", "hair", "skin"];
export function applyRoll(cur, rolled, all) {
  const o = { ...(cur || {}) };
  for (const k of ROLL_KEYS) if (rolled[k] != null && (all || !String(o[k] || "").trim())) o[k] = rolled[k];
  return o;
}
export const physTyped = p => ROLL_KEYS.some(k => p && String(p[k] || "").trim());

// Eye, hair and skin colour. Flavour palettes by kind of species (the rules text has no colour tables); an unlisted species reads as human.
const L = s => s.split("|");
const HUMAN = { eyes: L("Brown|Dark brown|Hazel|Green|Blue|Gray|Amber"), hair: L("Black|Dark brown|Brown|Auburn|Red|Blond|Dirty blond|Gray|White"), skin: L("Pale|Fair|Olive|Tan|Brown|Dark brown|Ebony") };
const PALETTES = [
  [/^(Dwarf|Duergar|Half-Troll)$/, { eyes: L("Brown|Gray|Green|Hazel|Black|Amber"), hair: L("Black|Brown|Gray|Red|Auburn|White|Dark gray"), skin: L("Fair|Tan|Ruddy|Bronze|Brown|Pale|Ashen") }],
  [/^(Elf|Eladrin|Altmer|Bosmer|Tiradhel|Shadar-Kai|Dryad)$/, { eyes: L("Green|Silver|Gold|Violet|Blue|Amber|Brown|Gray"), hair: L("Black|Silver|White|Gold|Auburn|Chestnut|Copper|Dark green"), skin: L("Pale|Fair|Bronze|Tan|Copper|Ashen|Moonlit white") }],
  [/^(Dunmer|Deepborn)$/, { eyes: L("Red|Amber|Crimson|Gold|Silver"), hair: L("Black|White|Silver|Dark gray|Blue-black"), skin: L("Ashen gray|Dusky gray|Slate|Blue-gray|Charcoal") }],
  [/^(Dragonborn|Kobold|Lizardfolk|Yuan-Ti|Argonian|Locathah)$/, { eyes: L("Gold|Amber|Red|Green|Yellow|Blue|Black"), hair: L("None"), skin: L("Black scales|Blue scales|Brass scales|Bronze scales|Copper scales|Gold scales|Green scales|Red scales|Silver scales|White scales|Brown scales|Olive scales") }],
  [/^(Tiefling)$/, { eyes: L("Solid black|Gold|Red|Silver|Violet|Solid white"), hair: L("Black|Dark red|Blue-black|Purple|Maroon|Dark blue|Ash white"), skin: L("Red|Crimson|Purple|Blue|Ash gray|Pale|Tan|Dusky rose") }],
  [/^(Orc|Orsimer|Goliath|Bugbear|Hobgoblin|Goblin|Minotaur|Imga|Bullywug)$/, { eyes: L("Red|Yellow|Brown|Amber|Black|Orange"), hair: L("Black|Dark brown|Gray|Rust|Brown|None"), skin: L("Gray|Green|Olive green|Slate|Gray-green|Brown|Ruddy|Ashen") }],
  [/^(Tabaxi|Khajiit|Leonin|Ratfolk|Shifter|Simian|Kenku|Satyr|Firbolg)$/, { eyes: L("Amber|Gold|Green|Yellow|Brown|Blue|Gray"), hair: L("Black|Tawny|Gray|White|Russet|Spotted|Striped|Brown"), skin: L("Tawny fur|Black fur|Gray fur|Russet fur|Spotted fur|Striped fur|Sleek dark feathers|Brown fur|White fur") }],
  [/^(Genasi \(Fire\))$/, { eyes: L("Orange|Red|Gold|Amber"), hair: L("Flame red|Orange|Black embers|Gold"), skin: L("Ruddy|Ember red|Charcoal|Copper|Bronze") }],
  [/^(Genasi \(Water\))$/, { eyes: L("Blue|Teal|Sea green|Silver"), hair: L("Sea green|Blue|Foam white|Black"), skin: L("Blue|Sea green|Pale blue|Teal|Pearl") }],
  [/^(Genasi \(Earth\))$/, { eyes: L("Brown|Green|Gray|Gold"), hair: L("Black|Moss green|Gray|Brown"), skin: L("Brown|Stone gray|Clay|Bronze|Dark brown") }],
  [/^(Genasi \(Air\))$/, { eyes: L("Pale blue|Silver|Gray|White"), hair: L("White|Silver|Pale blue|Gray"), skin: L("Pale blue|Pearl|Fair|Gray|Cloud white") }],
  [/^(Aasimar|Githzerai|Githyanki|Kalashtar|Azurite|Ardling|Dhampir)$/, { eyes: L("Gold|Silver|Blue|Violet|Amber|Green|Gray|Pale blue"), hair: L("Gold|Silver|White|Black|Auburn|Copper|Dark brown"), skin: L("Pale|Fair|Bronze|Tan|Golden|Sallow|Olive") }]
];
export function palette(species) { const n = String(species || ""); const m = PALETTES.find(([re]) => re.test(n)); return m ? m[1] : HUMAN; }
export function rollColors(c, seed = 0) {
  const r = prng([c.name || "", c.id || "", c.species || "", c.class || "", seed, "colors"].join("|")), p = palette(c.species);
  const pick = a => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
  return { eyes: pick(p.eyes), hair: pick(p.hair), skin: pick(p.skin) };
}
