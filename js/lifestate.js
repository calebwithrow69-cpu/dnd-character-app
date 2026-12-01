// Life state: death is a recorded transition on the character, not a filter. Pure, no DOM. ASCII only.
// c.dead = {cause, at, words} while dead, null otherwise. c.deathLog keeps every death (and revival) so history survives Revive.
export const isDead = c => !!(c && c.dead);
export const MAX_LOG = 20;
const day = now => new Date(now == null ? Date.now() : now).toISOString().slice(0, 10);

// Mark dead. Safe to call twice (a second call only fills an empty cause or last words).
export function die(c, { cause = "", words = "", now } = {}) {
  if (!c) return c;
  if (c.dead) { if (cause && !c.dead.cause) c.dead.cause = cause; if (words && !c.dead.words) c.dead.words = words; return c; }
  c.dead = { cause: String(cause).slice(0, 300), at: day(now), words: String(words).slice(0, 200) };
  c.hp = { ...(c.hp || {}), cur: 0 };
  c.deathSaves = { success: 0, fail: 3 };
  c.active = []; c.concentration = null;
  c.deathLog = (c.deathLog || []).concat({ at: c.dead.at, cause: c.dead.cause, words: c.dead.words, revived: "" }).slice(-MAX_LOG);
  return c;
}
// Edit the certificate (cause, last words) of a character that is already dead; the log follows.
export function sign(c, cause, words) {
  if (!c || !c.dead) return c;
  c.dead.cause = String(cause || "").slice(0, 300); c.dead.words = String(words || "").slice(0, 200);
  const last = (c.deathLog || [])[(c.deathLog || []).length - 1];
  if (last && !last.revived) { last.cause = c.dead.cause; last.words = c.dead.words; }
  return c;
}
// "Not dead": the death never happened (misclicked pip, wrong damage). Back to two failures, log entry dropped.
export function undoDeath(c) {
  if (!c || !c.dead) return c;
  c.dead = null; c.deathSaves = { success: 0, fail: 2 };
  if ((c.deathLog || []).length) c.deathLog = c.deathLog.slice(0, -1);
  return c;
}
// Revive: alive with 1 HP, saves cleared. The death stays in the log, stamped with the revival date.
export function revive(c, { now } = {}) {
  if (!c || !c.dead) return c;
  const last = (c.deathLog || [])[(c.deathLog || []).length - 1];
  if (last && !last.revived) last.revived = day(now);
  else c.deathLog = (c.deathLog || []).concat({ at: c.dead.at, cause: c.dead.cause, words: c.dead.words, revived: day(now) }).slice(-MAX_LOG);
  c.dead = null; c.hp = { ...(c.hp || {}), cur: 1 }; c.deathSaves = { success: 0, fail: 0 };
  return c;
}
// A third failed save is death at once. Repairs old saves that stopped between the third failure and the certificate.
export function settle(c) {
  if (c && !c.dead && c.deathSaves && (c.deathSaves.fail | 0) >= 3) die(c);
  return c;
}
// Damage while at 0 HP: a failure (two on a critical hit), none of the earlier successes survive; damage of max HP or more kills.
export function hitWhileDown(c, amount, { crit = false } = {}) {
  const ds = c.deathSaves || { success: 0, fail: 0 };
  if (amount >= (c.hp && c.hp.max || 1)) c.deathSaves = { success: 0, fail: 3 };
  else c.deathSaves = { success: 0, fail: Math.min(3, (ds.fail | 0) + (crit ? 2 : 1)) };
  return c.deathSaves.fail >= 3;
}
// The two lists a Graveyard view needs, newest death first.
export function splitLife(list) {
  const living = list.filter(c => !c.dead), dead = list.filter(c => c.dead).sort((a, b) => String(b.dead.at || "").localeCompare(String(a.dead.at || "")));
  return { living, dead, hasDead: dead.length > 0 };
}
export const ripName = c => "RIP " + (c && c.name ? c.name : "Unnamed");
export const causeOf = c => (c && c.dead && c.dead.cause) || "Cause unknown";
// What may be done with a character in each state.
export const CAN = {
  living: { open: true, edit: true, pdf: true, backup: true, delete: true, revive: false },
  dead: { open: true, edit: false, pdf: true, backup: true, delete: true, revive: true }
};
export const canDo = (c, what) => (isDead(c) ? CAN.dead : CAN.living)[what];
