// What an effect does, as rows a player can read at a glance. Pure, no DOM. ASCII only.
// A row is { dir: "down" | "up" | "flat", term, scope, tip, applied }. down = hurts, up = helps.
import { COND_INFO } from "./conditions.js";

export const TIPS = {
  Disadvantage: "Roll two d20s and use the lower number. Several sources still give only one extra die.",
  Advantage: "Roll two d20s and use the higher number. Several sources still give only one extra die.",
  "Speed 0": "You cannot move until this ends.",
  "Auto-fail": "The roll fails without being rolled.",
  "Enemy Advantage": "Creatures attacking you roll two d20s and use the higher number.",
  "Enemy Disadvantage": "Creatures attacking you roll two d20s and use the lower number."
};
const SCOPE = { "attacks": "attack rolls", "ability checks": "ability checks", "Dex saves": "Dexterity saving throws", "Str saves": "Strength saving throws", "Str and Dex saves": "Strength and Dexterity saving throws" };
const scopeOf = s => SCOPE[s] || s;
const row = (dir, term, scope, applied, tip) => ({ dir, term, scope: scope || "", applied: !!applied, tip: tip || TIPS[term] || "" });

// One line of COND_INFO text -> rows. Anything it cannot read comes back as null (the caller shows "Tap to read more").
export function parseLine(t, applied) {
  let m;
  if ((m = /^(Disadvantage|Advantage) on (.+)$/.exec(t))) {
    const dir = m[1] === "Advantage" ? "up" : "down";
    return m[2].split(/ and (?=Dex|Str|attacks|ability)/).map(s => row(dir, m[1], "on " + scopeOf(s.trim()), applied));
  }
  if (t === "Speed 0") return [row("down", "Speed 0", "", applied)];
  if ((m = /^Auto-fail (.+)$/.exec(t))) return [row("down", "Auto-fail", scopeOf(m[1]), applied)];
  if (t === "Attacks against you have advantage") return [row("down", "Enemy Advantage", "on attacks against you", false)];
  if (t === "Attacks against you have disadvantage") return [row("up", "Enemy Disadvantage", "on attacks against you", false)];
  return null;
}

// Rows for a condition by name. flat is true when part of its text is not covered by a row.
export function conditionRows(name) {
  const info = COND_INFO[name]; if (!info) return { rows: [], more: true };
  const rows = []; let more = false;
  const seen = new Set();
  const add = (list, applied) => (list || []).forEach(t => {
    const r = parseLine(t, applied);
    if (!r) { more = true; return; }
    r.forEach(x => { const k = x.dir + x.term + x.scope; if (!seen.has(k)) { seen.add(k); rows.push(x); } });
  });
  add(info.rolls, true); add(info.others, false);
  return { rows, more };
}
export function exhaustionRows(n) {
  return { rows: [row("down", "-" + n * 2, "on d20 Tests", true, "Subtract this from every d20 Test."), row("down", "-" + n * 5 + " ft", "speed", true, "Your speed is reduced by this much.")], more: true };
}
// A numeric change: +2 AC is up, -1 Strength score is down.
export function numberRow(v, label, applied = true) {
  const n = Number(v) || 0;
  return row(n < 0 ? "down" : n > 0 ? "up" : "flat", (n > 0 ? "+" : "") + n, label, applied, label + " changes by " + (n > 0 ? "+" : "") + n + ".");
}
