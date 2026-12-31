// Humanoid enemy generator (pure, no DOM). Species, role, CR and weighted armor in; stat blocks in the bestiary's monster shape out. ASCII only.
// Numbers per CR are medians of the SRD 5.2 monsters, smoothed. Role abilities are the app's own; species traits are copied from the rules.
// Armor sets AC. With `balance` on, HP moves to hold the target CR (2 AC is worth one CR step). With it off, HP follows the CR
// and the block carries the CR its numbers add up to.
import { CRS, crXp, abilMod } from "./dmmode.js";
import { parseSpecies } from "./species.js";
import { generateName } from "./namegen.js";

// CR index -> [PB, AC, HP, attack bonus, damage per round], CR 0 to 30. The rows above 20 are smoothed estimates: few monsters are that high.
// The generator stops at CR 20; Studio uses the whole table to change a monster's CR.
export const TABLE = [
  [2, 12, 3, 2, 2], [2, 12, 9, 4, 5], [2, 12, 14, 4, 6], [2, 12, 22, 4, 8],
  [2, 13, 27, 5, 11], [2, 13, 45, 5, 16], [2, 14, 60, 5, 23], [2, 14, 82, 6, 28], [3, 15, 102, 7, 33], [3, 15, 118, 7, 39],
  [3, 15, 130, 7, 45], [3, 16, 140, 7, 53], [4, 16, 160, 9, 57], [4, 17, 175, 9, 61], [4, 17, 190, 10, 66], [4, 17, 200, 10, 72],
  [5, 17, 205, 11, 75], [5, 18, 210, 11, 78], [5, 18, 220, 12, 80], [5, 18, 235, 12, 85], [6, 19, 250, 13, 88], [6, 19, 265, 13, 90],
  [6, 19, 285, 14, 92], [6, 20, 330, 14, 95],
  [7, 20, 345, 15, 105], [7, 21, 420, 15, 115], [7, 22, 480, 16, 130], [7, 22, 525, 17, 145], [8, 22, 550, 17, 155],
  [8, 23, 575, 17, 165], [8, 23, 600, 18, 180], [8, 23, 630, 18, 195], [9, 24, 665, 18, 210], [9, 25, 697, 19, 225]
];
export const GEN_CRS = CRS.slice(0, 24);
const crNum = i => (i < 4 ? [0, 0.125, 0.25, 0.5][i] : i - 3);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const lerp = (col, x) => { const i = clamp(x, 0, TABLE.length - 1), a = Math.floor(i), b = Math.ceil(i); return TABLE[a][col] + (TABLE[b][col] - TABLE[a][col]) * (i - a); };
const place = (col, v) => { if (v <= TABLE[0][col]) return 0; for (let i = 1; i < TABLE.length; i++) if (v <= TABLE[i][col]) return i - 1 + (v - TABLE[i - 1][col]) / (TABLE[i][col] - TABLE[i - 1][col] || 1); return TABLE.length - 1; };

// name: [base AC, most Dex that counts]
export const ARMORS = {
  "None": [10, 9], "Leather": [11, 9], "Studded Leather": [12, 9], "Hide": [12, 2], "Chain Shirt": [13, 2], "Scale Mail": [14, 2],
  "Breastplate": [14, 2], "Half Plate": [15, 2], "Chain Mail": [16, 0], "Splint": [17, 0], "Plate": [18, 0]
};
export const DEFAULT_ARMOR = { "Plate": 40, "Half Plate": 40, "Chain Mail": 20 };

// name: [dice count, die, damage type, reach in ft or ranged "80/320", finesse]
const W = {
  Greataxe: [1, 12, "Slashing", 5], Longsword: [1, 8, "Slashing", 5], Warhammer: [1, 8, "Bludgeoning", 5], Battleaxe: [1, 8, "Slashing", 5],
  Glaive: [1, 10, "Slashing", 10], Scimitar: [1, 6, "Slashing", 5, 1], Shortsword: [1, 6, "Piercing", 5, 1], Rapier: [1, 8, "Piercing", 5, 1],
  Longbow: [1, 8, "Piercing", "150/600", 1], "Heavy Crossbow": [1, 10, "Piercing", "100/400", 1], Shortbow: [1, 6, "Piercing", "80/320", 1], Dagger: [1, 4, "Piercing", 5, 1]
};

const entry = (n, d, u) => (u ? { n, d, u } : { n, d });
export const ROLES = {
  warrior: { label: "Warrior", abil: [3, 1, 2, 0, 0, 0], saves: ["str", "con"], skills: ["Athletics", "Perception"], weapons: ["Longsword", "Battleaxe", "Warhammer"], shield: 0.5,
    bonus: c => [entry("Second Wind", `The ${c.who} gets back ${c.roll(1, 10, c.level)} Hit Points.`, "1/Day")] },
  brute: { label: "Brute", abil: [3, 1, 3, -1, 0, 0], saves: ["str", "con"], skills: ["Athletics"], weapons: ["Greataxe", "Glaive"], shield: 0,
    bonus: c => [entry("Reckless", `Until the start of its next turn, the ${c.who} has Advantage on attack rolls that use Strength. Attack rolls against it also have Advantage.`)] },
  skirmisher: { label: "Skirmisher", abil: [0, 3, 1, 0, 1, 0], saves: ["dex", "int"], skills: ["Stealth", "Acrobatics"], weapons: ["Scimitar", "Shortsword", "Rapier"], shield: 0,
    bonus: c => [entry("Cunning Action", `The ${c.who} uses the Dash, Disengage, or Hide action.`)] },
  archer: { label: "Archer", abil: [0, 3, 1, 0, 2, 0], saves: ["dex", "wis"], skills: ["Perception", "Stealth"], weapons: ["Longbow", "Heavy Crossbow", "Shortbow"], shield: 0, ranged: true,
    bonus: c => [entry("Steady Aim", `The ${c.who} has Advantage on its next attack roll in this turn. It cannot use this after it moves. Its Speed is 0 until the turn ends.`)] },
  defender: { label: "Defender", abil: [3, 0, 3, 0, 1, 0], saves: ["str", "con"], skills: ["Athletics"], weapons: ["Longsword", "Warhammer"], shield: 1,
    reactions: c => [entry("Protection", `An enemy that the ${c.who} can see attacks an ally within 5 feet. The ${c.who} gives Disadvantage to that attack roll.`)] },
  leader: { label: "Leader", abil: [2, 0, 2, 0, 1, 3], saves: ["wis", "cha"], skills: ["Intimidation", "Persuasion"], weapons: ["Longsword", "Rapier"], shield: 0.5,
    bonus: c => [entry("Rally", `The ${c.who} chooses one ally that it can see within 30 feet. That ally gets ${c.roll(1, 6, c.pb)} Temporary Hit Points.`, "3/Day")] },
  caster: { label: "Caster", abil: [-1, 2, 1, 3, 1, 0], saves: ["int", "wis"], skills: ["Arcana", "Perception"], weapons: [], shield: 0 }
};

export const THEMES = [["random", "Random"], ["fire", "Fire"], ["frost", "Frost"], ["storm", "Storm"], ["necro", "Necromancy"], ["heal", "Healing"], ["support", "Support"], ["control", "Control"]];
const HEALS = /regains? (a number of )?(\d|Hit Points)/i;
const MATCH = {
  fire: s => /\bFire damage/.test(s.text) || /\b(fire|flam|burn)/i.test(s.name),
  frost: s => /\bCold damage/.test(s.text) || /\b(frost|ice|sleet)\b/i.test(s.name),
  storm: s => /\b(Lightning|Thunder) damage/.test(s.text) || /\b(lightning|thunder|storm|gust|wind)/i.test(s.name),
  necro: s => /\bNecrotic damage/.test(s.text) || (s.school === "Necromancy" && !HEALS.test(s.text)),
  heal: s => HEALS.test(s.text) && !/\bNecrotic damage/.test(s.text),
  support: s => (s.school === "Abjuration" || s.school === "Enchantment" || s.school === "Transmutation") && /Advantage|Temporary Hit Points|bonus to|Resistance|add(s)? (a )?d4/i.test(s.text),
  control: s => /(Restrained|Prone|Stunned|Paralyzed|Frightened|Incapacitated|Charmed|Blinded) condition|Difficult Terrain/.test(s.text)
};
const BURST = { fire: "Fire", frost: "Cold", storm: "Lightning", necro: "Necrotic", heal: "Radiant" };
export const themeSpells = (spells, theme) => (MATCH[theme] ? spells.filter(s => MATCH[theme]({ name: s.name || "", text: s.text || "", school: s.school || "" })) : spells.slice());
export const spellCap = cr => clamp(Math.ceil((cr + 2) / 2), 1, 9);

const pickOne = (list, rng) => list[Math.floor(rng() * list.length)];
function take(list, n, rng) { const pool = list.slice(), out = []; while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]); return out; }
export function rollArmor(weights, rng = Math.random) {
  const list = Object.entries(weights || {}).filter(([k, v]) => ARMORS[k] && v > 0), total = list.reduce((s, [, v]) => s + Number(v), 0);
  if (!total) return "None";
  let r = rng() * total; for (const [k, v] of list) { r -= v; if (r < 0) return k; }
  return list[list.length - 1][0];
}

// Spells per day, as 2024 stat blocks list them: cantrips At Will, then 2/Day and 1/Day.
function spellList(spells, theme, cr, rng) {
  const pool = themeSpells(spells, theme), top = spellCap(cr);
  const at = take(pool.filter(s => s.level === 0), 3, rng);
  const high = take(pool.filter(s => s.level > 0 && s.level >= top - 1 && s.level <= top), cr >= 2 ? 1 : 0, rng);
  const low = take(pool.filter(s => s.level > 0 && s.level <= top && !high.includes(s)), cr >= 4 ? 3 : 2, rng);
  const two = low, one = high;
  return [["At Will", at], ["2/Day each", two], ["1/Day each", one]].filter(x => x[1].length).map(([k, l]) => `${k}: ${l.map(s => s.name).sort().join(", ")}`);
}

// Species traits that matter in a fight, copied as written.
const SKIP = /^(Trance|Skillful|Versatile|Resourceful|Darkvision|Stonecunning|Gnomish Lineage|Elven Lineage|Fiendish Legacy|Keen Senses|Draconic Ancestry)$/i;
const FIGHTS = /advantage|resistance|bonus action|reaction|magic action|hit point|damage|condition|speed|move/i;
function speciesBits(sp) {
  if (!sp) return { traits: [], speed: 30, size: "Medium", dark: 0 };
  const p = parseSpecies(sp), fact = k => (p.facts.find(f => f.k.toLowerCase() === k) || {}).v || "";
  const dv = p.traits.find(t => t.name === "Darkvision"), dm = dv && /(\d+) f(ee|oo)t/i.exec(dv.body);
  return {
    traits: p.traits.filter(t => !SKIP.test(t.name) && t.level <= 1 && FIGHTS.test(t.body) && t.body.length < 600).slice(0, 3).map(t => entry(t.name, t.body)),
    speed: parseInt(sp.speed || fact("speed"), 10) || 30, size: /^small/i.test(String(sp.size || fact("size"))) ? "Small" : "Medium", dark: dm ? Number(dm[1]) : 0
  };
}
// Species in the rules, plus goblinoids taken from their stat blocks when the rules have no such species.
export function templates(library) {
  const out = (library.species || []).map(s => ({ name: s.name, species: s }));
  [["Goblin", "goblin warrior"], ["Hobgoblin", "hobgoblin warrior"]].forEach(([name, mon]) => {
    if (out.some(t => t.name.toLowerCase() === name.toLowerCase())) return;
    const m = (library.monsters || []).find(x => x.name.toLowerCase() === mon); if (m) out.push({ name, mon: m });
  });
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

const AB = ["str", "dex", "con", "int", "wis", "cha"];
const SKILL_AB = { Athletics: 0, Acrobatics: 1, Stealth: 1, Arcana: 3, Perception: 4, Intimidation: 5, Persuasion: 5 };
const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const dice = (n, d, flat) => `${Math.max(1, Math.floor(n * (d + 1) / 2 + flat))} (${n}d${d}${flat ? ` ${flat < 0 ? "-" : "+"} ${Math.abs(flat)}` : ""})`;
const COUNT = ["", "one", "two", "three", "four"];

// opts: { template, role, cr, armor: {name: weight}, theme, balance, name }
export function makeFoe(library, opts, rng = Math.random) {
  const role = ROLES[opts.role] || ROLES.warrior, ci = Math.max(0, GEN_CRS.indexOf(String(opts.cr))), cr = crNum(ci);
  const [pb, expAc, , atk] = TABLE[ci], dpr = TABLE[ci][4];
  const t = opts.template || {}, sp = t.mon ? { traits: (t.mon.bonus || []).slice(0, 1), speed: parseInt(t.mon.speed, 10) || 30, size: t.mon.size || "Small", dark: 60 } : speciesBits(t.species);
  const mainMod = clamp(atk - pb, 0, 8);
  const scores = role.abil.map(a => clamp(10 + (a >= 3 ? mainMod : a) * 2 + (a >= 3 ? 1 : 0), 6, 26)), mods = scores.map(abilMod);
  const worn = rollArmor(opts.armor, rng), shield = rng() < role.shield;
  const [base, maxDex] = ARMORS[worn], ac = base + Math.min(mods[1], maxDex) + (shield ? 2 : 0);

  const balance = opts.balance !== false, acSteps = (ac - expAc) / 2;
  // Armor never takes more than half the HP of the CR. The block then shows the higher CR.
  const hp = Math.max(1, Math.round(lerp(2, ci - (balance ? acSteps : 0))), balance ? Math.round(TABLE[ci][2] / 2) : 0);
  const attacks = cr >= 11 ? 3 : cr >= 2 ? 2 : 1;
  const who = `${t.name || "humanoid"} ${role.label}`.toLowerCase();
  const ctx = { who, pb, level: Math.max(1, Math.ceil(cr)), roll: (n, d, f) => dice(n, d, f) };

  const actions = [], per = dpr / attacks;
  const swing = (wname, mod) => {
    const w = W[wname], far = typeof w[3] === "string", die = w[1];
    const n = Math.max(1, Math.round((per - mod) / ((die + 1) / 2)));
    return entry(wname, `${far ? "Ranged" : "Melee"} Attack Roll: ${sgn(mod + pb)}, ${far ? "range" : "reach"} ${w[3]} ft. Hit: ${dice(n, die, mod)} ${w[2]} damage.`);
  };
  let spellEntry = null, mainName;
  if (opts.role === "caster") {
    const type = BURST[opts.theme] || "Force", mod = mods[3], n = Math.max(1, Math.round((per - mod) / 5.5));
    mainName = "Arcane Burst";
    actions.push(entry(mainName, `Melee or Ranged Attack Roll: ${sgn(mod + pb)}, reach 5 ft. or range 120 ft. Hit: ${dice(n, 10, mod)} ${type} damage.`));
    const lines = spellList(library.spells || [], opts.theme, cr, rng);
    if (lines.length) spellEntry = entry("Spellcasting", `The ${who} casts one of these spells. It does not need Material components. Intelligence is its spellcasting ability (spell save DC ${8 + pb + mod}, ${sgn(pb + mod)} to hit with spell attacks):\n${lines.join("\n")}`);
  } else {
    const main = pickOne(role.weapons, rng), w = W[main], mod = w[4] ? Math.max(mods[0], mods[1]) : mods[0];
    mainName = main; actions.push(swing(main, mod));
    const side = role.ranged ? "Shortsword" : "Shortbow";
    actions.push(swing(side, role.ranged ? mods[1] : Math.max(mods[0], mods[1])));
  }
  if (attacks > 1) actions.unshift(entry("Multiattack", `The ${who} makes ${COUNT[attacks]} ${mainName} attacks.`));
  if (spellEntry) actions.push(spellEntry);

  // The CR the numbers add up to: defence from HP and AC, offence from damage and attack bonus.
  const def = place(2, hp) + acSteps, off = place(4, dpr) + (mainMod + pb - atk) / 2;
  const real = clamp(Math.round((def + off) / 2), 0, TABLE.length - 1);
  const shownCr = balance && Math.abs(real - ci) <= 1 ? String(opts.cr) : GEN_CRS[real];

  const saves = {}; role.saves.forEach(a => { saves[a] = mods[AB.indexOf(a)] + pb; });
  const skills = {}; role.skills.forEach(k => { skills[k] = mods[SKILL_AB[k]] + pb; });
  const passive = 10 + (skills.Perception != null ? skills.Perception : mods[4]);
  return {
    name: opts.name || `${t.name || "Humanoid"} ${role.label}`, type: "Humanoid", size: sp.size, ac,
    acNote: [worn === "None" ? "" : worn, shield ? "Shield" : ""].filter(Boolean).join(", "), hp, init: mods[1], speed: `${sp.speed} ft.`, abil: scores, saves, skills,
    senses: (sp.dark ? `Darkvision ${sp.dark}, ` : "") + `Passive Perception ${passive}`, langs: "Common",
    cr: shownCr, xp: crXp(shownCr), pb: TABLE[GEN_CRS.indexOf(shownCr)][0], gear: [worn === "None" ? "" : worn, shield ? "Shield" : "", opts.role === "caster" ? "" : mainName].filter(Boolean).join(", "),
    traits: sp.traits, actions, bonus: role.bonus ? role.bonus(ctx) : [], reactions: role.reactions ? role.reactions(ctx) : [], custom: true,
    gen: { role: opts.role in ROLES ? opts.role : "warrior", species: t.name || "", cr: ci, attacks, who }
  };
}
export function makeFoes(library, opts, count, rng = Math.random) {
  const n = clamp(Math.round(count) || 1, 1, 12), t = opts.template || {}, role = ROLES[opts.role] || ROLES.warrior;
  const base = `${t.name || "Humanoid"} ${role.label}`;
  const own = String(opts.title || "").trim().slice(0, 50);
  return Array.from({ length: n }, (_, i) => {
    const random = opts.randomNames && !own ? generateName(t.name || "Human", { seed: Math.floor(rng() * 1e9) }) : "";
    const name = random || (n > 1 ? `${own || base} ${i + 1}` : own || base);
    return makeFoe(library, { ...opts, name }, rng);
  });
}

// ---- changes to a made enemy
// Weapons from the rules and the campaign. The built-in list is for rules that have none.
export function weaponList(library, extra = []) {
  const seen = new Map();
  [...((library && library.weapons) || []), ...extra].forEach(w => {
    const d = /(\d+)d(\d+)/.exec(String(w.dice || "")); if (!w.name || !d) return;
    const p = `${w.props || ""} ${w.kind || ""} ${w.range || ""}`, ranged = /ammunition|ranged/i.test(p), far = /(\d+)\s*\/\s*(\d+)/.exec(p);
    seen.set(w.name, { name: w.name, n: +d[1], die: +d[2], type: w.dtype || "Bludgeoning", ranged, range: far ? `${far[1]}/${far[2]}` : ranged ? "80/320" : /\breach\b/i.test(p) ? 10 : 5, finesse: /finesse/i.test(p), two: /two-handed/i.test(p) });
  });
  if (!((library && library.weapons) || []).length) Object.entries(W).forEach(([name, w]) => { const ranged = typeof w[3] === "string"; seen.set(name, { name, n: w[0], die: w[1], type: w[2], ranged, range: w[3], finesse: !ranged && !!w[4], two: /Greataxe|Glaive|Longbow|Heavy Crossbow/.test(name) }); });
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}
// Damage per hit follows the CR, so a different weapon keeps the CR.
export function weaponEntry(m, w) {
  const g = m.gen || {}, ci = g.cr != null ? g.cr : Math.max(0, CRS.indexOf(String(m.cr)));
  const attacks = g.attacks || ((m.actions || []).some(a => a.n === "Multiattack") ? 2 : 1);
  const str = abilMod(m.abil[0]), dex = abilMod(m.abil[1]), mod = w.finesse ? Math.max(str, dex) : w.ranged ? dex : str, pb = m.pb || TABLE[ci][0];
  const avg = w.n * (w.die + 1) / 2, k = Math.max(1, Math.round((TABLE[ci][4] / attacks - mod) / avg));
  return entry(w.name, `${w.ranged ? "Ranged" : "Melee"} Attack Roll: ${sgn(mod + pb)}, ${w.ranged ? "range" : "reach"} ${w.range} ft. Hit: ${dice(k * w.n, w.die, mod)} ${w.type} damage.`);
}
export const isWeapon = (e, list) => /Attack Roll:/.test(e.d) && list.some(w => w.name === e.n);
const gearOf = m => String(m.gear || "").split(",").map(x => x.trim()).filter(Boolean);
// at = index in actions, or -1 to add. w = null removes.
export function setWeapon(m, at, w) {
  const old = at >= 0 ? m.actions[at] : null, gear = gearOf(m).filter(x => !old || x !== old.n);
  if (w) {
    if (old) m.actions[at] = weaponEntry(m, w);
    else { const end = m.actions.findIndex(a => a.n === "Spellcasting"); m.actions.splice(end < 0 ? m.actions.length : end, 0, weaponEntry(m, w)); }
    gear.push(w.name);
  } else if (old) m.actions.splice(at, 1);
  m.gear = [...new Set(gear)].join(", ");
  const i = m.actions.findIndex(a => a.n === "Multiattack");
  if (i >= 0 && old && m.actions[i].d.includes(` ${old.n} attacks`)) {
    const next = w ? w.name : (m.actions.find(a => a.n !== "Multiattack" && /Attack Roll:/.test(a.d)) || {}).n;
    if (next) m.actions[i] = entry("Multiattack", m.actions[i].d.replace(` ${old.n} attacks`, ` ${next} attacks`)); else m.actions.splice(i, 1);
  }
}
export const shieldClash = (m, list) => /Shield/.test(m.acNote || "") && m.actions.some(a => list.some(w => w.two && w.name === a.n));

export const SECTIONS = [["traits", "Trait"], ["bonus", "Bonus Action"], ["reactions", "Reaction"]];
// Every trait the rules hold: species, role abilities and monster stat blocks. Text is copied as written. One entry for each name.
const libCache = new WeakMap();
export function traitLibrary(library) {
  let out = libCache.get(library); if (out) return out;
  const seen = new Map(), add = (sec, e, from) => { if (e.n && e.d && !/spellcasting/i.test(e.n) && !seen.has(e.n.toLowerCase())) seen.set(e.n.toLowerCase(), { sec, n: e.n, d: e.d, ...(e.u ? { u: e.u } : {}), from }); };
  (library.species || []).forEach(s => parseSpecies(s).traits.forEach(t => add("traits", { n: t.name, d: t.body }, s.name)));
  const humans = [...(library.monsters || [])].sort((a, b) => (String(b.type).toLowerCase() === "humanoid") - (String(a.type).toLowerCase() === "humanoid"));
  humans.forEach(m => SECTIONS.forEach(([sec]) => (m[sec] || []).forEach(e => add(sec, e, m.name))));
  out = [...seen.values()].sort((a, b) => a.n.localeCompare(b.n)); libCache.set(library, out); return out;
}
export function findTraits(library, q, max = 12) {
  const k = String(q || "").trim().toLowerCase(), all = traitLibrary(library);
  return (k ? all.filter(t => `${t.n} ${t.d} ${t.from}`.toLowerCase().includes(k)).sort((a, b) => b.n.toLowerCase().includes(k) - a.n.toLowerCase().includes(k)) : all).slice(0, max);
}
export function addTrait(m, t) {
  const list = m[t.sec] || (m[t.sec] = []); if (list.some(e => e.n === t.n)) return false;
  list.push(t.u ? { n: t.n, d: t.d, u: t.u } : entry(t.n, t.d)); return true;
}

// AC and HP set by hand. The written Hit Dice no longer fit a changed HP, so they are removed.
export function setNumber(m, key, value) {
  if (!Number.isFinite(value)) return false;
  const v = Math.round(Math.max(1, Math.min(key === "ac" ? 40 : 9999, value)));
  if (m[key] === v) return false;
  m[key] = v; if (key === "hp") m.hpRoll = "";
}
