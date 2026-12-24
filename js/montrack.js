// What a creature has left in a fight: recharge abilities, uses per day, Legendary Actions, spells per day and counters (helmet cracks).
// Kept on the fight row as `use`: { "<group>:<name>": number spent } plus `roll`: { "<group>:<name>": last recharge die }. Nothing stored = everything ready.
// The words come from the stat block; nothing here changes its text. Pure, no DOM. ASCII only.
//   monster.counters (own creatures): [{ n, max | plus, off }]   plus = players in the fight + this many; off = the preset effect that ends when the counter is full
//   row.ctr: counters the DM added in this fight: [{ n, max }]
const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));
const str = (v, n) => String(v == null ? "" : v).slice(0, n).trim();
export const GROUPS = { t: "traits", a: "actions", b: "bonus", r: "reactions", l: "legendary" };
export const LEG = "leg", INTRO = /^legendary action uses$/i;
export const keyOf = (g, name) => g + ":" + str(name, 80);

// "Recharge 5-6" -> { kind: "die", min: 5 }, "3/Day" -> { kind: "day", max: 3 }, "Recharge after rest" -> one use
export function limitOf(e) {
  const u = String((e && e.u) || ""); let m;
  if ((m = /recharge\s+(\d)(?:\s*-\s*\d)?/i.exec(u))) return { kind: "die", min: int(m[1], 2, 6), max: 1 };
  if ((m = /(\d+)\s*\/\s*day/i.exec(u))) return { kind: "day", max: int(m[1], 1, 20) };
  if (/recharge/i.test(u)) return { kind: "day", max: 1 };
  if (/can.t take this action again until the start of (?:its|his|her|their) next turn/i.test(String((e && e.d) || ""))) return { kind: "turn", max: 1 };
  return null;
}
// Uses each round: from the block's own intro line, else the usual 3.
export function legendaryMax(mon) {
  const l = (mon && mon.legendary) || []; if (!l.some(e => !INTRO.test(e.n))) return 0;
  const intro = l.find(e => INTRO.test(e.n)), m = intro && /(\d+)/.exec(intro.d || ""); return m ? int(m[1], 1, 9) : 3;
}
// "1/Day Each: Fireball (level 5 version), Fly" -> [{ n: "Fireball", max: 1 }, { n: "Fly", max: 1 }]
export function spellsPerDay(e) {
  const out = [], re = /(\d+)\s*\/\s*Day(?:\s+Each)?\s*:\s*/gi, d = String((e && e.d) || ""); let m;
  while ((m = re.exec(d))) {
    const rest = d.slice(re.lastIndex), end = rest.search(/\d+\s*\/\s*Day|At Will:|\.\s|\n\n/i), list = end < 0 ? rest : rest.slice(0, end); let depth = 0, cur = "";
    const push = () => { const n = cur.replace(/\([^)]*\)/g, "").replace(/[.\s]+$/, "").replace(/^\s*(?:and\s+)?/, "").replace(/\s+/g, " "); if (n && n.length <= 40 && !out.some(x => x.n === n)) out.push({ n, max: int(m[1], 1, 20) }); cur = ""; };
    for (const ch of list) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && depth <= 0) push(); else cur += ch; }
    push();
  }
  return out.slice(0, 24);
}

export function cleanUse(o) { const out = {}; if (o && typeof o === "object") Object.keys(o).slice(0, 80).forEach(k => { const v = int(o[k], 0, 99); if (v) out[str(k, 90)] = v; }); return out; }
export function cleanCounters(l) {
  return (Array.isArray(l) ? l : []).map(c => { const n = str(c && c.n, 30); if (!n) return null; const o = { n }; if (c.plus != null) o.plus = int(c.plus, -5, 9); else o.max = int(c.max, 1, 99) || 1; if (c.off) o.off = str(c.off, 30); return o; }).filter(Boolean).slice(0, 8);
}

export const spent = (row, key) => int(row && row.use && row.use[key], 0, 99);
const put = (row, key, n) => { row.use = { ...(row.use || {}) }; if (n > 0) row.use[key] = n; else delete row.use[key]; };
export const leftOf = (row, key, max) => Math.max(0, max - spent(row, key));
// One more use gone. false when none were left (the DM may still go on).
export function spend(row, key, max) { const n = spent(row, key); if (n >= max) return false; put(row, key, n + 1); if (row.roll) { row.roll = { ...row.roll }; delete row.roll[key]; } return true; }
// Tap on the chip: spend one, or fill up again when empty.
export function tap(row, key, max) { if (!spend(row, key, max)) { put(row, key, 0); return "full"; } return "spent"; }
export function setLeft(row, key, max, left) { put(row, key, max - int(left, 0, max)); }

// Counters fill up instead of running out.
export const counterMax = (c, players) => (c.plus != null ? Math.max(1, (players || 4) + c.plus) : c.max);
export function counters(mon, row, players) {
  return [...((mon && mon.counters) || []), ...((row && row.ctr) || []).map(c => ({ ...c, own: true }))].map(c => { const max = counterMax(c, players), key = "c:" + c.n; return { ...c, key, max, v: Math.min(max, spent(row, key)) }; });
}
export function stepCounter(row, c, by) { const v = int(c.v + by, 0, c.max); put(row, c.key, v); return v; }

// The creature's turn starts: Legendary Actions and once-a-turn actions come back, and each spent recharge ability rolls its d6.
// -> [{ n, roll, min, ready }]
export function startTurn(mon, row, die) {
  const out = []; if (!mon || !row) return out;
  put(row, LEG, 0); row.roll = {};
  Object.keys(GROUPS).forEach(g => (mon[GROUPS[g]] || []).forEach(e => {
    const l = limitOf(e), key = keyOf(g, e.n); if (!l || !spent(row, key)) return;
    if (l.kind === "turn") put(row, key, 0);
    if (l.kind === "die") { const v = die(6), ready = v >= l.min; if (ready) put(row, key, 0); else row.roll[key] = v; out.push({ n: e.n, roll: v, min: l.min, ready }); }
  }));
  if (!Object.keys(row.roll).length) delete row.roll;
  return out;
}
export const rechargeText = l => l.map(x => `${x.n} rolled ${x.roll}: ${x.ready ? "ready" : "not ready"}`).join(". ");
