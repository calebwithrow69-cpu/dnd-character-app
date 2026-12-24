// Combat timers for effects that last rounds. Pure, no DOM. ASCII only.
// An effect entry (c.spellfx item or c.active item) may carry rounds (its length) and left (rounds remaining
// while a combat runs). left is null outside combat, so there is one counter and nothing else to keep in step.
const WORD = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
export const MAX_ROUNDS = 100;

// "1 minute" / "up to 1 minute" / "for 10 rounds" -> rounds. One round is 6 seconds, so a minute is 10.
// Anything over 10 minutes (hours, until dawn) is not a combat timer and gives null.
export function parseRounds(text) {
  const t = String(text || "").toLowerCase();
  if (/instantaneous|until dispelled/.test(t)) return null;
  const m = /\b(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten) (round|minute|hour)s?\b/.exec(t);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : WORD[m[1]];
  const r = m[2] === "round" ? n : m[2] === "minute" ? n * 10 : null;
  return r && r >= 1 && r <= MAX_ROUNDS ? r : null;
}

// For a class feature the duration sentence must be about the player's own state ("you can maintain a Rage for up
// to 10 minutes", "you can unleash that magic for 1 minute"). A condition put on a target or a rite is not a timer.
export function parseAbilityRounds(text) {
  const parts = String(text || "").split(/(?<=[.!?])\s+|\n+/);
  for (const s of parts) {
    const r = parseRounds(s);
    if (r && /\b(?:you can maintain|unleash|lasts?|for the duration)\b/i.test(s) && !/\b(?:target|creature|enem(?:y|ies)|rite|bond)\b/i.test(s)) return r;
  }
  return null;
}

const timed = c => [...(c.spellfx || []).map(x => ["spellfx", x]), ...(c.active || []).map(x => ["active", x])].filter(([, x]) => x.rounds > 0);

// A combat starts: every timed effect gets its full length.
export function startTimers(c) { timed(c).forEach(([, x]) => { x.left = x.rounds; }); }
// A combat ends: nothing counts down any more.
// An effect whose rounds ran out no longer counts. It stays in the save for one turn so Back can bring it back, then it is dropped.
// Something switched on by another ability (`with`: a serum with Rage) goes when that ability goes.
export const live = list => { const on = (list || []).filter(x => x && !(x.rounds > 0 && x.left === 0)); return on.filter(x => !x.with || on.some(y => y.id === x.with)); };
export const isOn = (c, id) => live(c && c.active).some(a => a.id === id);
export function dropEnded(c) { ["spellfx", "active"].forEach(k => { if (Array.isArray(c[k])) c[k] = live(c[k]); }); }
export function clearTimers(c) { dropEnded(c); [...(c.spellfx || []), ...(c.active || [])].forEach(x => { delete x.left; }); }
// A new effect joins a running combat with its full length.
export function arm(x, inCombat) { if (x.rounds > 0 && inCombat) x.left = x.rounds; else delete x.left; return x; }
// Next turn (step 1) or Back turn (step -1). Returns the names that just reached 0.
export function tick(c, step) {
  if (step > 0) dropEnded(c);
  const ended = [];
  timed(c).forEach(([, x]) => {
    if (!(x.left >= 0)) return;
    const before = x.left;
    x.left = Math.max(0, Math.min(x.rounds, before - step));
    const base = String(x.name || "").replace(/ \(level \d+\)$/, ""), mine = x.conc && !x.other;
    if (before > 0 && x.left === 0) { ended.push(x.name); if (mine && c.concentration === base) c.concentration = null; }
    if (before === 0 && x.left > 0 && mine && !c.concentration) c.concentration = base; // Back undoes it
  });
  return ended;
}
// Effects with a running timer, soonest first.
export function timeline(c) {
  return timed(c).filter(([, x]) => x.left >= 0).map(([kind, x]) => ({ kind, id: x.id, name: x.name, left: x.left, rounds: x.rounds }))
    .sort((a, b) => a.left - b.left || a.name.localeCompare(b.name));
}
export const leftLabel = n => n <= 0 ? "Ended" : n === 1 ? "1 round" : n + " rounds";
// Saved data: keep only sane numbers.
export function cleanTimer(x) {
  const out = {}, r = Math.floor(Number(x && x.rounds));
  if (r >= 1 && r <= MAX_ROUNDS) { out.rounds = r; const l = Math.floor(Number(x.left)); if (l >= 0 && l <= r) out.left = l; }
  return out;
}
