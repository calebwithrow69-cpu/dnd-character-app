// Alchemist Experimental Elixirs (pure, tests/elixirs.test.mjs). c.elixirs = [{id, effect, at}].
// Numbers follow the Experimental Elixir table: tiers at Artificer levels 9 and 15.
export const EFFECTS = ["Healing", "Swiftness", "Resilience", "Boldness", "Flight"];
const tier = lv => (lv >= 15 ? 2 : lv >= 9 ? 1 : 0);
export const maxAt = lv => (lv >= 15 ? 5 : lv >= 9 ? 4 : lv >= 5 ? 3 : lv >= 3 ? 2 : 0);
export const has = c => c.subclass === "Alchemist" && (c.class === "Artificer") && (c.level || 1) >= 3;
const imod = c => Math.floor((((c.abilities || {}).int || 10) - 10) / 2);

// What an elixir does at this character's level: label, dice, speed/AC bonus, duration text and rounds.
export function detail(c, effect) {
  const t = tier(c.level || 1), im = imod(c);
  switch (effect) {
    case "Healing": return { effect, dice: `${[2, 3, 4][t]}d8`, flat: im, text: `Regain ${[2, 3, 4][t]}d8 + ${im} Hit Points` };
    case "Swiftness": { const v = [10, 15, 20][t]; return { effect, bonus: v, dur: "1 hour", text: `Speed +${v} ft for 1 hour`, fx: [{ t: "speed", v, name: "Elixir of Swiftness" }] }; }
    case "Resilience": { const d = ["10 minutes", "1 hour", "8 hours"][t]; return { effect, dur: d, rounds: t === 0 ? 100 : 0, text: `+1 AC for ${d}`, fx: [{ t: "ac", v: 1, name: "Elixir of Resilience" }] }; }
    case "Boldness": { const d = ["1 minute", "10 minutes", "1 hour"][t]; return { effect, dur: d, rounds: t === 0 ? 10 : 0, text: `Add 1d4 to attack rolls and saves for ${d}`, fx: [] }; }
    case "Flight": { const f = [10, 20, 30][t]; return { effect, dur: "10 minutes", rounds: 100, text: `Fly Speed ${f} ft for 10 minutes`, fx: [] }; }
    default: return null;
  }
}
// 1d6 table: 6 lets the player choose, so the roller picks any of the five.
export function rollEffect(rng) { const n = Math.floor(rng() * 6); return n < 5 ? EFFECTS[n] : EFFECTS[Math.floor(rng() * 5)]; }
const mk = (effect, i) => ({ id: "elx" + Date.now().toString(36) + i + Math.floor(Math.random() * 1e4).toString(36), effect, at: new Date().toISOString().slice(0, 10) });
// A Long Rest: old elixirs vanish, the maximum number is made fresh with random effects.
export function longRest(c, rng = Math.random) { if (!has(c)) return []; c.elixirs = Array.from({ length: maxAt(c.level || 1) }, (_, i) => mk(rollEffect(rng), i)); return c.elixirs; }
// Extra elixir: a spell slot, a chosen effect, only while below nothing but the slot limit (no cap in the rules).
export function addChosen(c, effect) { if (!has(c) || !EFFECTS.includes(effect)) return null; const e = mk(effect, (c.elixirs || []).length); c.elixirs = [...(c.elixirs || []), e]; return e; }
export function take(c, id) { const i = (c.elixirs || []).findIndex(e => e.id === id); if (i < 0) return null; return c.elixirs.splice(i, 1)[0]; }
// Lowest spell slot row (from spellInfo.slots: {level, max}) that still has one left; returns its level or 0.
export function slotFor(c, rows) {
  const used = (c.spellcasting || {}).slotsUsed || [];
  for (const r of rows || []) if (r.max - (used[r.level - 1] || 0) > 0) return r.level;
  return 0;
}
