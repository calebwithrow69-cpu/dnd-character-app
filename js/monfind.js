// Finding a monster by what it does, and blending two names. Pure logic, no page.
// The words in TRAITS are the app's reading of a stat block, not book text:
//   magic = an entry named Spellcasting, ranged / melee = an attack of that kind, fast = a speed of 40 or more,
//   tough / armored = HP or AC well above the usual number for its CR (TABLE in foegen.js),
//   control = puts a condition on a target, pack = Pack Tactics or a swarm, boss = Legendary Actions.
// fuseNames() only joins whole words, or a whole word and a creature ending (Troll + Owlbear = Trollbear),
// so a blend can always be read aloud. ASCII only.
import { TABLE } from "./foegen.js";
import { CRS } from "./dmmode.js";

export const TRAITS = [["magic", "Magic"], ["ranged", "Ranged"], ["melee", "Melee"], ["flies", "Flies"], ["swims", "Swims"], ["fast", "Fast"],
  ["sneaky", "Sneaky"], ["tough", "High HP"], ["armored", "High AC"], ["control", "Conditions"], ["pack", "Pack"], ["boss", "Legendary"]];
export const SORTS = [["name", "Name"], ["crlow", "CR, low first"], ["crhigh", "CR, high first"], ["hp", "Most HP"], ["ac", "Highest AC"]];
export const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
export const findDefault = () => ({ src: "all", q: "", does: [], min: "", max: "", size: "", type: "", sort: "name", limit: 60 });

const SECS = ["traits", "actions", "bonus", "reactions", "legendary"];
export const crNum = c => { const [a, b] = String(c).split("/"); return b ? a / b : Number(a) || 0; };

export function does(m) {
  const out = new Set(), all = SECS.flatMap(s => m[s] || []), acts = m.actions || [], speed = String(m.speed || ""), i = CRS.indexOf(String(m.cr));
  if (all.some(e => /spellcast/i.test(e.n))) out.add("magic");
  if (acts.some(e => /Ranged (Weapon )?Attack|or Ranged (Weapon )?Attack/i.test(e.d))) out.add("ranged");
  if (acts.some(e => /Melee (or Ranged )?(Weapon )?Attack/i.test(e.d))) out.add("melee");
  if (/\bfly\b/i.test(speed)) out.add("flies");
  if (/\bswim\b/i.test(speed)) out.add("swims");
  if (Math.max(0, ...(speed.match(/\d+/g) || []).map(Number)) >= 40) out.add("fast");
  if (m.skills && m.skills.Stealth >= 4) out.add("sneaky");
  if (i >= 0 && m.hp >= TABLE[i][2] * 1.25) out.add("tough");
  if (i >= 0 && m.ac >= TABLE[i][1] + 2) out.add("armored");
  if (all.some(e => /\b(Blinded|Charmed|Frightened|Paralyzed|Petrified|Restrained|Stunned|Unconscious|Incapacitated) condition/i.test(e.d))) out.add("control");
  if (all.some(e => /Pack Tactics|Swarm/i.test(e.n))) out.add("pack");
  if ((m.legendary || []).length) out.add("boss");
  return out;
}

// rows = [{ m, own }]. f = findDefault() shape. Every chosen word in f.does must be true.
export function findMonsters(rows, f) {
  const q = f.q.trim().toLowerCase(), cr = /^cr\s*(\S+)$/.exec(q), lo = f.min === "" ? -1 : crNum(f.min), hi = f.max === "" ? 99 : crNum(f.max);
  const out = rows.filter(({ m, own }) => (f.src === "all" || (f.src === "saved") === own) && crNum(m.cr) >= lo && crNum(m.cr) <= hi
    && (!f.size || String(m.size || "").includes(f.size)) && (!f.type || String(m.type || "").startsWith(f.type))
    && (cr ? String(m.cr) === cr[1] : !q || `${m.name} ${m.type} ${(m.tags || []).join(" ")}`.toLowerCase().includes(q)) && (!f.does.length || (d => f.does.every(k => d.has(k)))(does(m))));
  const name = (a, b) => a.m.name.localeCompare(b.m.name), starts = x => (q && x.m.name.toLowerCase().startsWith(q) ? 0 : 1);
  const by = { name: (a, b) => starts(a) - starts(b) || name(a, b), crlow: (a, b) => crNum(a.m.cr) - crNum(b.m.cr) || name(a, b),
    crhigh: (a, b) => crNum(b.m.cr) - crNum(a.m.cr) || name(a, b), hp: (a, b) => b.m.hp - a.m.hp || name(a, b), ac: (a, b) => b.m.ac - a.m.ac || name(a, b) };
  return out.sort(by[f.sort] || by.name);
}
export const typesIn = rows => [...new Set(rows.map(r => String(r.m.type || "").split(" (")[0]).filter(Boolean))].sort();

// ---- names. Each result: { name, parts: [[text, "a" | "b"], ...] } so the screen can show where each letter came from.
const ENDS = ["bear", "wolf", "hound", "drake", "worm", "wyrm", "fiend", "spawn", "spider", "snake", "boar", "hawk", "toad", "shark", "claw", "fang", "maw", "horn", "wing", "beast", "steed", "ling", "lord", "mare"];
const words = n => String(n || "").trim().split(/\s+/).filter(Boolean);
const ending = w => ENDS.find(e => w.toLowerCase().endsWith(e) && w.length - e.length >= 3);
export function fuseNames(a, b) {
  const A = words(a), B = words(b), out = []; if (!A.length || !B.length) return out;
  const add = parts => {
    const name = parts.map(p => p[0]).join(""), low = name.toLowerCase(), w = low.split(/[\s-]+/);
    if (name.length > 60 || /(.)\1\1/.test(low) || w.some((x, i) => i && x === w[i - 1])) return;
    if (low === String(a).toLowerCase() || low === String(b).toLowerCase() || out.some(o => o.name.toLowerCase() === low)) return;
    out.push({ name, parts });
  };
  // One word + the creature ending of the other.
  const graft = (head, from, tail, of) => { const e = ending(tail); if (e && head.length === 1 && !ending(head[0])) add([[head[0], from], [e, of]]); };
  graft(B, "b", A[A.length - 1], "a"); graft(A, "a", B[B.length - 1], "b");
  const lead = W => (W.length > 1 ? W.slice(0, -1).join(" ") : W[0]);
  add([[lead(A) + " ", "a"], [B[B.length - 1], "b"]]);
  add([[lead(B) + " ", "b"], [A[A.length - 1], "a"]]);
  add([[A.join(" ") + "-", "a"], [B.join(" "), "b"]]);
  return out;
}
