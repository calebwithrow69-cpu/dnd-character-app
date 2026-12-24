// Long rest: rations, and the things a character may change when finishing one. No DOM in here.
import { masteryOk } from "./progression.js";
import { subclassSpellTables, pickKey, syncSubclassSpells } from "./subclassspells.js";

// ---- rations: they stay ordinary bag items (so they weigh something); the count is read from the bag
export const isRation = it => !!it && !it.weapon && /^rations?(?:\s*\(.*\))?$/i.test(String(it.name || ""));
export const rationsHave = c => (c.inventory || []).filter(isRation).reduce((n, it) => n + Math.max(0, it.qty || 0), 0);
// How many rations a long rest eats: the device setting (Settings > Experimental features) when given, else 1.
export const rationsNeed = (c, pref) => { const v = pref !== undefined ? Number(pref) : c.restRations; return Number.isFinite(v) ? Math.max(0, Math.min(9, Math.floor(v))) : 1; };
// Takes n rations out of the bag. Returns false (and takes nothing) when there are not enough.
export function spendRations(c, n) {
  if (n <= 0) return true;
  if (rationsHave(c) < n) return false;
  let left = n;
  for (const it of (c.inventory || []).filter(isRation)) { const take = Math.min(it.qty || 0, left); it.qty -= take; left -= take; if (!left) break; }
  return true;
}

// ---- what can be changed on a long rest
const PREPARES = new Set(["Artificer", "Cleric", "Druid", "Paladin", "Ranger", "Wizard"]);
// Returns rows the long rest screen shows, each already at its current value:
//   pick: choose one of several (a subclass spell list), `required` = nothing chosen yet
//   swap: replace one of your choices with another (a weapon mastery)
//   note: a reminder with a shortcut
export function restOptions(L, c, weapons = []) {
  const out = [];
  const sc = c.subclass && (L.subclasses || []).find(s => s.name === c.subclass && s.cls === c.class);
  const t = sc ? subclassSpellTables(sc, L) : null;
  if (t && t.choices.length) {
    const current = (c.choices || {})[pickKey(sc.name)] || "";
    out.push({ kind: "pick", id: "list", label: `${sc.name}: spell list`, current, required: true,
      options: t.choices.map(o => ({ v: o.name, hint: o.rows.filter(r => r.lv <= (c.level || 1)).flatMap(r => r.spells).join(", ") })) });
  }
  if ((c.masteries || []).length) {
    const have = c.masteries.slice(), taken = new Set(have);
    const info = {}; weapons.forEach(w => { if (w.mastery) info[w.name] = w.mastery; });
    out.push({ kind: "swap", id: "mastery", label: "Weapon mastery", have, info, choices: weapons.filter(w => masteryOk(c.class, w) && !taken.has(w.name)).map(w => w.name).sort() });
  }
  if (PREPARES.has(c.class)) out.push({ kind: "note", id: "prepared", label: "Prepared spells", text: "You can change your prepared spells after this rest.", action: "lrSpells", button: "Open spells" });
  return out;
}

// Applies the player's picks (sel) when the rest finishes. Anything untouched stays as it was; a required pick
// that was never made is chosen at random. Returns { log, random }.
export function applyRestPicks(c, L, sel = {}, weapons = [], rand = Math.random) {
  const log = [], random = [];
  restOptions(L, c, weapons).forEach(o => {
    if (o.kind === "pick") {
      let v = sel[o.id] || o.current;
      if (!v && o.required && o.options.length) { v = o.options[Math.floor(rand() * o.options.length)].v; random.push(`${o.label}: ${v}`); }
      if (v && v !== o.current) { c.choices = c.choices || {}; const sc = c.subclass; c.choices[pickKey(sc)] = v; log.push(`${o.label}: ${v}`); }
    } else if (o.kind === "swap") {
      const drop = sel["mastery.drop"], add = sel["mastery.add"];
      if (drop && add && o.have.includes(drop) && o.choices.includes(add)) { c.masteries = c.masteries.map(n => n === drop ? add : n); log.push(`Weapon mastery: ${drop} \u2192 ${add}`); }
    }
  });
  const gained = syncSubclassSpells(c, L);
  if (gained.length) log.push(`Subclass spells: ${gained.join(", ")}`);
  return { log, random };
}

// ---- review: what a long rest changes, read before it happens (2024 rules)
// Hit Dice come back up to half of your total (at least one), not all of them.
export const hitDiceBack = c => { const h = c.hitDice || { total: 0, spent: 0 }; return Math.max(0, Math.min(h.spent || 0, Math.max(1, Math.floor((h.total || c.level || 1) / 2)))); };
// Counters after a long rest. Most refill; a wand gets back only what its dice say (`regain`); reset "none" stays spent.
// roll(formula) -> { total, rolls }. Returns what was rolled: [{ name, left, max, total, rolls, dice }].
export function refillCounters(c, roll) {
  const out = [];
  (c.resources || []).forEach(r => {
    if (r.reset === "none" || !(r.used > 0)) return;
    if (!r.regain) { r.used = 0; return; }
    const x = roll(r.regain); r.used = Math.max(0, r.used - x.total);
    out.push({ name: r.name, left: r.max - r.used, max: r.max, total: x.total, rolls: x.rolls, dice: r.regain });
  });
  return out;
}
const LONG_GAIN = /\bgain Heroic Inspiration whenever you finish a Long Rest\b/i;
// Species, class, subclass and feat text that says what you may do when you finish a Long Rest.
const REST_SENT = /[^.\n]*\b(?:whenever|when|as) you finish a (?:Short or )?Long Rest,[^.\n]*\byou (?:can|gain|choose|create)\b[^.\n]*\./gi;
export function restReminders(L, c, findFeat) {
  const src = [], out = [], lv = c.level || 1;
  const cls = (L.classes || []).find(x => x.name === c.class);
  if (cls) (cls.features || []).filter(f => (Number(f.lv) || 1) <= lv).forEach(f => src.push([f.name, f.text]));
  const sc = c.subclass && (L.subclasses || []).find(s => s.name === c.subclass && s.cls === c.class);
  if (sc) (sc.features || []).filter(f => (Number(f.lv) || 3) <= lv).forEach(f => src.push([f.name, f.text]));
  const sp = (L.species || []).find(s => s.name === c.species); if (sp) src.push([c.species, sp.traits]);
  (c.feats || []).forEach(n => { const f = findFeat ? findFeat(L.feats || [], typeof n === "string" ? n : n && n.name) : null; if (f) src.push([f.name, f.text]); });
  src.forEach(([name, text]) => {
    if (/weapon mastery/i.test(name)) return;
    String(text || "").replace(REST_SENT, s => {
      const t = s.replace(/\s+/g, " ").trim();
      if (LONG_GAIN.test(t)) return s;
      if (/list of prepared spells|replace one spell on your list/i.test(t)) return s;
      if (!out.some(o => o.text === t)) out.push({ source: name, text: t });
      return s;
    });
  });
  return out;
}
export function restAutoGains(L, c, findFeat) {
  const sp = (L.species || []).find(s => s.name === c.species);
  const feats = (c.feats || []).map(n => findFeat ? findFeat(L.feats || [], typeof n === "string" ? n : n && n.name) : null).filter(Boolean);
  return [sp && sp.traits, ...feats.map(f => f.text)].some(t => LONG_GAIN.test(String(t || ""))) ? ["Heroic Inspiration"] : [];
}
// Rows { label, from, to } for things that actually change, so the review only lists real changes.
export function restPlan(c, auto = []) {
  const rows = [], h = c.hitDice || { total: 0, spent: 0 }, hp = c.hp || { cur: 0, max: 0, temp: 0 };
  if (hp.cur < hp.max) rows.push({ label: "Hit points", from: `${hp.cur}/${hp.max}`, to: `${hp.max}/${hp.max}` });
  if (hp.temp > 0) rows.push({ label: "Temporary HP", from: String(hp.temp), to: "0" });
  const back = hitDiceBack(c), left = Math.max(0, (h.total || 0) - (h.spent || 0));
  if (back > 0) rows.push({ label: "Hit Dice", from: `${left}/${h.total}`, to: `${left + back}/${h.total}` });
  const used = ((c.spellcasting && c.spellcasting.slotsUsed) || []).reduce((a, b) => a + (b || 0), 0);
  if (used > 0) rows.push({ label: "Spell slots used", from: String(used), to: "0" });
  const spent = (c.resources || []).filter(r => r.used > 0 && r.reset !== "none" && !r.regain).length;
  if (spent > 0) rows.push({ label: "Counters used", from: String(spent), to: "0" });
  (c.resources || []).filter(r => r.used > 0 && r.regain && r.reset !== "none").forEach(r => rows.push({ label: r.name, res: r.name, from: `${r.max - r.used}/${r.max}`, to: `+${r.regain}` }));
  if ((c.exhaustion || 0) > 0) rows.push({ label: "Exhaustion", from: String(c.exhaustion), to: String(c.exhaustion - 1) });
  if (c.concentration) rows.push({ label: "Concentration", from: c.concentration, to: "Ends" });
  if ((c.active || []).length) rows.push({ label: "Active abilities", from: String(c.active.length), to: "End" });
  const ds = c.deathSaves || {}; if ((ds.success || 0) + (ds.fail || 0) > 0) rows.push({ label: "Death saves", from: `${ds.success || 0}/${ds.fail || 0}`, to: "Reset" });
  auto.forEach(a => { if (a === "Heroic Inspiration" && !c.inspiration) rows.push({ label: a, from: "No", to: "Gained" }); });
  return rows;
}
