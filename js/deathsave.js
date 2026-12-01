// Death saves, pure rules. No DOM. ASCII only.
// A death save is a d20 with no ability modifier. 10 or more (after bonuses to saving throws) is a success,
// a natural 1 is two failures, a natural 20 brings you back with 1 HP. Three successes stabilize, three failures kill.

export const NEED = 10;
// mode: "adv" | "dis" | null. Rolls two dice for adv/dis.
export const diceFor = mode => (mode === "adv" || mode === "dis" ? 2 : 1);
// Which natural roll counts.
export function pick(rolls, mode) {
  if (!rolls.length) return 0;
  return mode === "adv" ? Math.max(...rolls) : mode === "dis" ? Math.min(...rolls) : rolls[0];
}
// Advantage and disadvantage cancel. auto = names from effects, manual = the chip the player picked (overrides).
export function modeOf(adv, dis, manual) {
  if (manual === "adv" || manual === "dis") return manual;
  if (manual === "none") return null;
  return adv.length && !dis.length ? "adv" : dis.length && !adv.length ? "dis" : null;
}
// ds = {success, fail}; nat = the natural d20 kept; bonus = flat + dice from effects (0 if none).
// Returns the next counts and what happened: kind = nat20 | nat1 | pass | fail; end = revived | stable | dead | null.
export function resolve(ds, nat, bonus = 0) {
  let success = Math.min(3, Math.max(0, ds.success | 0)), fail = Math.min(3, Math.max(0, ds.fail | 0));
  let kind, end = null;
  if (nat === 20) { kind = "nat20"; success = 0; fail = 0; end = "revived"; }
  else if (nat === 1) { kind = "nat1"; fail = Math.min(3, fail + 2); }
  else if (nat + bonus >= NEED) { kind = "pass"; success = Math.min(3, success + 1); }
  else { kind = "fail"; fail = Math.min(3, fail + 1); }
  if (!end && fail >= 3) end = "dead";
  else if (!end && success >= 3) end = "stable";
  return { kind, success, fail, end, total: nat + bonus };
}
// The slots that just changed, for the animation: [{side: "fail"|"pass", i}].
export function fresh(before, after) {
  const out = [];
  for (let i = before.fail; i < after.fail; i++) out.push({ side: "fail", i });
  for (let i = before.success; i < after.success; i++) out.push({ side: "pass", i });
  return out;
}
// A reroll is offered after the roll: Heroic Inspiration always, a species reroll only on a natural 1.
export const rerollOptions = (rerolls, nat) => (rerolls || []).filter(r => r.mode !== "set" && (r.insp || (r.onNat1 && nat === 1)));
// Timings in ms. calm = reduced motion or quick roll.
export function timing(calm) {
  return calm ? { tumble: 120, land: 200, slot: 250, gap: 120, end: 400 } : { tumble: 1150, land: 750, slot: 900, gap: 520, end: 1700 };
}
