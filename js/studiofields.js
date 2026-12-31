// What the Studio fields read from a stat block and write back: speed, senses, languages, skills, saves, initiative, Hit
// Dice, uses, reach and range. Also the name a creature calls itself in its own text, so that a borrowed or renamed
// ability says the right name. Pure, no DOM. ASCII only.
import { abilMod } from "./dmmode.js";
import { SKILL_AB } from "./views/statblock.js";

const AB = ["str", "dex", "con", "int", "wis", "cha"], FT = /^(?:([A-Za-z]+)\s+)?(\d+)\s*ft\.?\s*(.*)$/;
const cap = w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const parts = (s, by) => String(s || "").split(by).map(x => x.trim()).filter(x => x && !/^(none|-)$/i.test(x));

export const MOVES = ["Walk", "Fly", "Swim", "Climb", "Burrow"];
const moveOf = p => { const x = FT.exec(p); return x ? cap(x[1] || "Walk") : ""; };
export const speedOf = (s, mode) => { const p = parts(s, ",").find(x => moveOf(x) === mode); return p ? Number(FT.exec(p)[2]) : 0; };
export function writeSpeed(s, mode, ft) {
  const list = parts(s, ","), i = list.findIndex(x => moveOf(x) === mode), tail = i >= 0 ? FT.exec(list[i])[3] : "";
  const text = ft > 0 || mode === "Walk" ? `${mode === "Walk" ? "" : mode + " "}${Math.max(0, ft)} ft.${tail ? " " + tail : ""}` : "";
  if (i >= 0) list.splice(i, 1, ...(text ? [text] : []));
  else if (text) { const at = list.findIndex(x => MOVES.indexOf(moveOf(x)) > MOVES.indexOf(mode)); list.splice(at < 0 ? list.length : at, 0, text); }
  return list.join(", ") || "0 ft.";
}

export const SENSES = ["Blindsight", "Darkvision", "Tremorsense", "Truesight"];
const isSense = (p, n) => p.toLowerCase().startsWith(n.toLowerCase());
export const senseOf = (s, name) => { const p = parts(s, /[,;]/).find(x => isSense(x, name)), n = p && /\d+/.exec(p); return n ? Number(n[0]) : 0; };
export function writeSense(s, name, ft) {
  const list = parts(s, /[,;]/), i = list.findIndex(x => isSense(x, name)), tail = i >= 0 ? (/ft\.?\s*(.*)$/.exec(list[i]) || ["", ""])[1] : "";
  const text = ft > 0 ? `${name} ${ft} ft.${tail ? " " + tail : ""}` : "";
  if (i >= 0) list.splice(i, 1, ...(text ? [text] : []));
  else if (text) { const at = list.findIndex(x => /^passive/i.test(x)); list.splice(at < 0 ? list.length : at, 0, text); }
  return list.join(", ");
}

const TELE = /^telepathy\b/i;
const langParts = s => parts(s, /[,;]/);
const joinLangs = (list, tele) => [list.join(", "), tele].filter(Boolean).join("; ");
const splitTele = s => { const all = langParts(s); return [all.filter(x => !TELE.test(x)), all.find(x => TELE.test(x)) || ""]; };
export const hasLang = (s, name) => langParts(s).some(x => x.toLowerCase() === name.toLowerCase());
export function toggleLang(s, name) {
  const [list, tele] = splitTele(s), i = list.findIndex(x => x.toLowerCase() === name.toLowerCase());
  if (i >= 0) list.splice(i, 1); else list.push(name);
  return joinLangs(list, tele);
}
export const teleOf = s => { const n = /\d+/.exec(splitTele(s)[1]); return n ? Number(n[0]) : 0; };
export const writeTele = (s, ft) => joinLangs(splitTele(s)[0], ft > 0 ? `telepathy ${ft} ft.` : "");
// The D&D languages, then any other that at least three stat blocks name. Misspellings in the data are left out.
const LANGS = ["Abyssal", "Celestial", "Common", "Deep Speech", "Draconic", "Druidic", "Dwarvish", "Elvish", "Giant", "Gnomish", "Goblin", "Halfling", "Infernal", "Orcish", "Primordial", "Sylvan", "Thieves' Cant", "Undercommon"];
const NOT_LANG = /^(All|Understands|Telepathy|Halfing|Orchish)\b/;
export function languageList(monsters) {
  const n = new Map();
  (monsters || []).forEach(m => parts(m.langs, /[,;]| plus /).forEach(p => { if (/^[A-Z][A-Za-z']+(?: [A-Z][A-Za-z']+)*$/.test(p) && !NOT_LANG.test(p)) n.set(p, (n.get(p) || 0) + 1); }));
  return [...new Set([...LANGS, ...[...n.entries()].filter(([, c]) => c >= 3).map(x => x[0])])].sort((a, b) => a.localeCompare(b));
}

// Passive Perception moves with the Perception bonus.
const perception = m => (m.skills && m.skills.Perception != null ? m.skills.Perception : abilMod(m.abil[4]));
export const skillBonus = (m, name) => (m.skills && m.skills[name] != null ? m.skills[name] : abilMod(m.abil[AB.indexOf(SKILL_AB[name])]));
// 0 = none, 1 = proficient, 2 = expertise.
export const skillLevel = (m, name) => (!m.skills || m.skills[name] == null ? 0 : m.skills[name] - abilMod(m.abil[AB.indexOf(SKILL_AB[name])]) >= 2 * (m.pb || 2) ? 2 : 1);
export function setSkill(m, name, level) {
  const was = perception(m), skills = { ...(m.skills || {}) };
  if (level) skills[name] = abilMod(m.abil[AB.indexOf(SKILL_AB[name])]) + level * (m.pb || 2); else delete skills[name];
  m.skills = skills;
  if (name === "Perception" && m.senses) m.senses = m.senses.replace(/(Passive Perception )(\d+)/, (_, w, v) => w + (Number(v) + perception(m) - was));
}
export const hasSave = (m, ab) => !!m.saves && m.saves[ab] != null;
export function toggleSave(m, ab) {
  const saves = { ...(m.saves || {}) };
  if (saves[ab] != null) delete saves[ab]; else saves[ab] = abilMod(m.abil[AB.indexOf(ab)]) + (m.pb || 2);
  m.saves = saves;
}

export const initOf = m => (m.init != null ? m.init : abilMod(m.abil[1]));
export function initMode(m) { const d = abilMod(m.abil[1]), over = initOf(m) - d, pb = m.pb || 2; return over === 0 ? "dex" : over === pb ? "pb" : over === 2 * pb ? "pb2" : "custom"; }
export function setInitMode(m, mode) { const d = abilMod(m.abil[1]), pb = m.pb || 2; if (mode === "custom") m.init = initOf(m); else m.init = d + (mode === "pb" ? pb : mode === "pb2" ? 2 * pb : 0); }

// Hit Dice: the die goes with the size, and Constitution adds to each one.
const DIE_BY_SIZE = { tiny: 4, small: 6, medium: 8, large: 10, huge: 12, gargantuan: 20 };
export function hitDiceOf(m) {
  const x = /(\d+)d(\d+)/.exec(m.hpRoll || ""); if (x) return { n: Number(x[1]), die: Number(x[2]) };
  const die = DIE_BY_SIZE[String(m.size || "").toLowerCase().split(" ")[0]] || 8;
  return { n: Math.max(1, Math.round(m.hp / Math.max(1, (die + 1) / 2 + abilMod(m.abil[2])))), die };
}
export function setHitDice(m, count) {
  const { die } = hitDiceOf(m), n = Math.max(1, Math.min(60, count)), flat = n * abilMod(m.abil[2]);
  m.hp = Math.max(1, Math.floor(n * (die + 1) / 2) + flat); m.hpRoll = `${n}d${die}${flat ? ` ${flat < 0 ? "-" : "+"} ${Math.abs(flat)}` : ""}`;
}

export const USES = ["", "1/Day", "2/Day", "3/Day", "Recharge 6", "Recharge 5-6", "Recharge 4-6", "Recharge after rest"];

const REACH = /(reach )(\d+)( ft\.)/, RANGE = /(range )(\d+)((?:\/\d+)? ft\.)/;
export const reachOf = d => { const r = REACH.exec(d || "") || RANGE.exec(d || ""); return r ? { kind: REACH.test(d) ? "Reach" : "Range", ft: Number(r[2]) } : null; };
export const writeReach = (d, ft) => String(d || "").replace(REACH.test(d) ? REACH : RANGE, (_, a, n, b) => a + ft + b);

// ---- the name a creature calls itself. A book stat block writes "the dragon", "the aboleth" or a bare first name.
const re = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const plain = name => String(name || "").replace(/\([^)]*\)/g, " ").replace(/\s+copy$/i, "").trim();
export function selfNoun(name, texts) {
  const words = plain(name).toLowerCase().split(/[\s,]+/).filter(Boolean), all = (texts || []).join("\n"), skip = /^(of|the|a|an|and)$/;
  let best = "", top = 0;
  // On a tie the later words win: they are usually the kind of creature ("the elemental", not "the fire").
  for (let size = words.length; size > 0; size--) for (let i = words.length - size; i >= 0; i--) {
    if (skip.test(words[i]) || skip.test(words[i + size - 1])) continue;
    const run = words.slice(i, i + size).join(" "), n = (all.match(new RegExp(`\\b[Tt]he ${re(run)}(?![\\w-])`, "g")) || []).length;
    if (n > top) { top = n; best = run; }
  }
  if (best) return { noun: best, proper: false };
  const first = plain(name).split(/[\s,]+/)[0];
  if (/^[A-Z]/.test(first || "") && new RegExp(`(?<![Tt]he )\\b${re(first)}(?='s | (?:can|has|is|makes|uses|regains|takes|targets)\\b)`).test(all)) return { noun: first, proper: true };
  return null;
}
export function retarget(text, self, name) {
  const to = plain(name).toLowerCase(); if (!self || !to) return text;
  // "Elder Red Dragon" is still "the dragon".
  if (new RegExp(`(^| )${re(self.noun.toLowerCase())}( |$)`).test(to)) return text;
  if (!self.proper) return String(text).replace(new RegExp(`\\b([Tt])he ${re(self.noun)}(?![\\w-])`, "g"), (_, t) => `${t}he ${to}`);
  return String(text).replace(new RegExp(`\\b${re(self.noun)}\\b`, "g"), (_, at, all) => `${at === 0 || /[.!?:]\s+$/.test(all.slice(0, at)) ? "The" : "the"} ${to}`);
}
const LISTS = ["traits", "actions", "bonus", "reactions", "legendary"];
export const textsOf = m => LISTS.flatMap(k => ((m && m[k]) || []).map(e => e.d));
export function renameSelf(m, was) {
  const self = selfNoun(was, textsOf(m)); if (!self) return;
  LISTS.forEach(k => { if (m[k]) m[k] = m[k].map(e => ({ ...e, d: retarget(e.d, self, m.name) })); });
}
