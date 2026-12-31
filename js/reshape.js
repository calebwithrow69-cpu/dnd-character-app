// Change a stat block's CR, or merge two stat blocks. Pure. ASCII only.
// Works on a copy the DM owns, never on a book entry. Only numbers change in the written text: attack bonuses, save DCs,
// damage and healing. The results are estimates from the per-CR table in foegen.js. Spells, resistances, Legendary Actions
// and uses per day do not change with CR.
import { CRS, crXp, abilMod } from "./dmmode.js";
import { TABLE } from "./foegen.js";
import { SKILL_AB } from "./views/statblock.js";

const AB = ["str", "dex", "con", "int", "wis", "cha"];
const SECTIONS = ["traits", "actions", "bonus", "reactions", "legendary"];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const plus = n => (n >= 0 ? "+" : "") + n;
const copy = x => JSON.parse(JSON.stringify(x));

// "3d8 + 6" from a die size, the HP to reach and the Con modifier.
function hitDice(die, target, con) {
  const avg = (die + 1) / 2, per = Math.max(1, avg + con), n = Math.max(1, Math.round(target / per)), flat = n * con;
  return { hp: Math.max(1, Math.floor(n * avg + flat)), hpRoll: `${n}d${die}${flat ? ` ${flat < 0 ? "-" : "+"} ${Math.abs(flat)}` : ""}` };
}

// One "13 (2d8 + 4)" at a new average. The dice count moves; the flat part follows the ability modifier.
function dice(c, s, sign, f, ratio, modShift) {
  const flat = f ? (sign === "-" ? -1 : 1) * Number(f) : 0, die = (Number(s) + 1) / 2, target = Math.max(1, (Number(c) * die + flat) * ratio);
  const guess = flat > 0 ? Math.max(0, flat + modShift) : flat;
  const n = Math.max(1, Math.round((target - guess) / die)), left = flat ? Math.max(0, Math.round(target - n * die)) : 0;
  return `${Math.max(1, Math.floor(n * die + left))} (${n}d${s}${left ? ` + ${left}` : ""})`;
}

const EXPR = "(\\d+) \\((\\d+)d(\\d+)(?: ([+-]) (\\d+))?\\)";
export function scaleText(text, k) {
  const num = (v, r) => String(Math.max(1, Math.round(Number(v) * r)));
  return String(text || "")
    .replace(new RegExp(EXPR + "(?=(?: [A-Z][a-z]+)? damage)", "g"), (_, a, c, s, sg, f) => dice(c, s, sg, f, k.dmg, k.mod))
    .replace(new RegExp("(regains? )" + EXPR + "(?= Hit Points)", "g"), (_, w, a, c, s, sg, f) => w + dice(c, s, sg, f, k.hp, k.mod))
    .replace(/(regains? )(\d+)(?= Hit Points)/g, (_, w, v) => w + num(v, k.hp))
    .replace(/((?:Hit|Failure): )(\d+)(?= [A-Z][a-z]+ damage)/g, (_, w, v) => w + num(v, k.dmg))
    .replace(/DC (\d+)/g, (_, v) => `DC ${Math.max(1, Number(v) + k.atk)}`)
    .replace(/(Attack Roll: )([+-]\d+)/g, (_, w, v) => w + plus(Number(v) + k.atk))
    .replace(/([+-]\d+)(?= to hit)/g, v => plus(Number(v) + k.atk));
}

// Change `m` to CR `cr`. Returns false when there is nothing to change.
export function scaleTo(m, cr) {
  const i = CRS.indexOf(String(m.cr)), j = CRS.indexOf(String(cr));
  if (i < 0 || j < 0 || i === j) return false;
  const [pbA, acA, hpA, atkA, dmgA] = TABLE[i], [pbB, acB, hpB, atkB, dmgB] = TABLE[j];
  const atk = atkB - atkA, pb = pbB - pbA, mod = atk - pb, pbWas = m.pb || pbA;
  // The strongest score and Constitution carry the change in modifier.
  const was = m.abil.slice(), best = was.indexOf(Math.max(...was));
  m.abil = was.map((v, a) => (a === best || a === 2 ? clamp(v + 2 * mod, 1, 30) : v));
  const moved = m.abil.map((v, a) => abilMod(v) - abilMod(was[a]));
  const perception = abil => (m.skills && m.skills.Perception != null ? m.skills.Perception : abilMod(abil[4]));
  const seen = perception(was);
  m.saves = Object.fromEntries(Object.entries(m.saves || {}).map(([a, v]) => [a, v + pb + moved[AB.indexOf(a)]]));
  m.skills = Object.fromEntries(Object.entries(m.skills || {}).map(([name, v]) => {
    const a = AB.indexOf(SKILL_AB[name] || "str"), twice = v - abilMod(was[a]) >= 2 * pbWas;
    return [name, v + (twice ? 2 : 1) * pb + moved[a]];
  }));
  const gain = perception(m.abil) - seen;
  if (m.senses) m.senses = m.senses.replace(/(Passive Perception )(\d+)/, (_, w, v) => w + (Number(v) + gain));
  if (m.init != null) m.init += moved[1];
  m.ac = clamp(m.ac + acB - acA, 5, 30);
  const hp = Math.max(1, m.hp * hpB / hpA), die = /d(\d+)/.exec(m.hpRoll || "");
  if (die) Object.assign(m, hitDice(Number(die[1]), hp, abilMod(m.abil[2])));
  else { m.hp = Math.max(1, Math.round(hp)); m.hpRoll = ""; }
  const k = { atk, mod, dmg: dmgB / dmgA, hp: hpB / hpA };
  // Book monsters of CR 3 and up attack more than once. One raised to there gets two attacks, each with half the damage.
  const attack = e => /Attack Roll:/.test(e.d), twice = j > i && j >= CRS.indexOf("3") && (m.actions || []).some(attack) && !m.actions.some(e => e.n === "Multiattack");
  SECTIONS.forEach(sec => { if (m[sec]) m[sec] = m[sec].map(e => ({ ...e, d: scaleText(e.d, twice && sec === "actions" && attack(e) ? { ...k, dmg: k.dmg / 2 } : k) })); });
  if (twice) m.actions.unshift({ n: "Multiattack", d: "It makes two attacks." });
  m.cr = CRS[j]; m.xp = crXp(CRS[j]); m.pb = pbB; delete m.xpLair;
  if (m.gen) m.gen = { ...m.gen, cr: j };
}

// One ability score set by hand: its saves, skills, initiative and passive Perception move with the modifier.
export function setAbility(m, a, value) {
  if (!Number.isFinite(value)) return false;
  const v = Math.round(clamp(value, 1, 30)), moved = abilMod(v) - abilMod(m.abil[a]); if (v === m.abil[a]) return false;
  m.abil = m.abil.map((x, i) => (i === a ? v : x));
  if (!moved) return;
  if (m.saves && m.saves[AB[a]] != null) m.saves = { ...m.saves, [AB[a]]: m.saves[AB[a]] + moved };
  if (m.skills) m.skills = Object.fromEntries(Object.entries(m.skills).map(([k, x]) => [k, x + (AB.indexOf(SKILL_AB[k] || "str") === a ? moved : 0)]));
  if (m.senses && a === 4) m.senses = m.senses.replace(/(Passive Perception )(\d+)/, (_, w, x) => w + (Number(x) + moved));
  if (m.init != null && a === 1) m.init += moved;
}

const crValue = cr => (String(cr).includes("/") ? 1 / Number(String(cr).split("/")[1]) : Number(cr));
// The CR half way between two. Between two steps, the higher one.
export function averageCr(a, b) {
  const want = (crValue(a) + crValue(b)) / 2;
  return CRS.reduce((best, c) => (Math.abs(crValue(c) - want) <= Math.abs(crValue(best) - want) ? c : best), "0");
}

const SIZES = ["tiny", "small", "medium", "large", "huge", "gargantuan"], SIZE_DIE = [4, 6, 8, 10, 12, 20];
const sizeRank = s => Math.max(0, SIZES.indexOf(String(s || "medium").toLowerCase().split(" ")[0]));
const union = (a, b) => [...new Set([...(a || []), ...(b || [])])];
const listed = text => String(text || "").split(",").map(x => x.trim()).filter(x => x && x !== "None");
// "40 ft., Fly 80 ft." -> the faster value for each kind of movement.
function speeds(a, b) {
  const out = new Map();
  [...listed(a), ...listed(b)].forEach(x => {
    const r = /^([A-Za-z]*)\s*(\d+) ft\.(.*)$/.exec(x); if (!r) return;
    const had = out.get(r[1]); if (!had || +r[2] > had.ft) out.set(r[1], { ft: +r[2], tail: r[3] });
  });
  return [...out].sort((x, y) => (x[0] ? 1 : 0) - (y[0] ? 1 : 0)).map(([mode, v]) => `${mode ? mode + " " : ""}${v.ft} ft.${v.tail}`).join(", ");
}
function senses(a, b, passive) {
  const out = new Map();
  [...listed(a), ...listed(b)].forEach(x => { const r = /^([A-Za-z]+) (\d+) ft\./.exec(x); if (r && +r[2] > (out.get(r[1]) || 0)) out.set(r[1], +r[2]); });
  return [...[...out].map(([k, v]) => `${k} ${v} ft.`), `Passive Perception ${passive}`].join(", ");
}
const most = (a, b) => { const out = { ...(a || {}) }; Object.entries(b || {}).forEach(([k, v]) => { out[k] = k in out ? Math.max(out[k], v) : v; }); return out; };

// One stat block from two, at the average CR. Multiattack comes from the first one that has it.
export function mergeFoes(first, second) {
  const cr = averageCr(first.cr, second.cr), a = copy(first), b = copy(second);
  scaleTo(a, cr); scaleTo(b, cr);
  const m = copy(a);
  ["id", "vers", "gen", "forms", "xpLair", "init", "changed", "custom"].forEach(k => delete m[k]);
  m.name = `${first.name}-${second.name}`.slice(0, 60);
  if (sizeRank(b.size) > sizeRank(a.size)) m.size = b.size;
  m.cr = cr; m.xp = crXp(cr); m.pb = TABLE[CRS.indexOf(cr)][0];
  m.ac = Math.round((a.ac + b.ac) / 2); m.acNote = "";
  m.abil = a.abil.map((v, i) => Math.round((v + b.abil[i]) / 2));
  Object.assign(m, hitDice(SIZE_DIE[sizeRank(m.size)], (a.hp + b.hp) / 2, abilMod(m.abil[2])));
  m.speed = speeds(a.speed, b.speed);
  m.saves = most(a.saves, b.saves); m.skills = most(a.skills, b.skills);
  ["dr", "di", "ci"].forEach(k => { m[k] = union(a[k], b[k]); });
  m.dv = union(a.dv, b.dv).filter(t => !m.dr.includes(t) && !m.di.includes(t));
  m.senses = senses(a.senses, b.senses, 10 + (m.skills.Perception != null ? m.skills.Perception : abilMod(m.abil[4])));
  m.langs = union(listed(a.langs), listed(b.langs)).join(", ") || "None";
  const gear = union(listed(a.gear), listed(b.gear)).join(", "); if (gear) m.gear = gear; else delete m.gear;
  SECTIONS.forEach(sec => {
    const out = (a[sec] || []).slice();
    (b[sec] || []).forEach(e => {
      const same = out.find(x => x.n === e.n);
      if (!same) out.push(e);
      else if (same.d !== e.d && e.n !== "Multiattack") out.push({ ...e, n: `${e.n} (${second.name})` });
    });
    const multi = out.findIndex(e => e.n === "Multiattack"); if (multi > 0) out.unshift(...out.splice(multi, 1));
    m[sec] = out;
  });
  ["presets", "counters", "start"].forEach(k => { const all = [...(a[k] || []), ...(b[k] || [])]; if (all.length) m[k] = all; });
  return m;
}
