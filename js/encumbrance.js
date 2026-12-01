// Encumbrance (variant rule): weight carried against Strength x 5 / x 10 / x 15. Pure. ASCII only.
// The bar and tier always show; the penalties only apply when the character has `encumbrance` switched on.
import { carried } from "./weights.js";
import { capacityOf } from "./capacity.js";

const ABS = ["str", "dex", "con", "int", "wis", "cha"];
export const TIERS = [
  { key: "light", label: "Light", note: "No penalty" },
  { key: "enc", label: "Encumbered", note: "Speed -10 ft" },
  { key: "heavy", label: "Heavily encumbered", note: "Speed -20 ft. Disadvantage on attacks, ability checks, Str, Dex and Con saves" },
  { key: "over", label: "Over capacity", note: "Speed 5 ft. Disadvantage on attacks, ability checks, Str, Dex and Con saves" }
];

// The tier at a given total weight (lb), for "what if" previews.
export function encTierFor(c, total) {
  const cap = capacityOf(c).carry; // the variant's 5x / 10x / 15x Strength marks are a third, two thirds and all of capacity
  const i = total > cap ? 3 : total > cap * 2 / 3 ? 2 : total > cap / 3 ? 1 : 0;
  return { ...TIERS[i], i, total, marks: [cap / 3, cap * 2 / 3, cap] };
}
export const encTier = c => encTierFor(c, carried(c).total);

export function encumbranceEffects(c) {
  if (!c.encumbrance) return [];
  const t = encTier(c), out = [], base = Number(c.speed) || 30;
  if (t.i === 1) out.push({ t: "speed", op: "add", v: -10, src: t.label });
  if (t.i === 2) out.push({ t: "speed", op: "add", v: -20, src: t.label });
  if (t.i === 3) out.push({ t: "speed", op: "add", v: -Math.max(0, base - 5), src: t.label });
  if (t.i >= 2) {
    out.push({ t: "atk", op: "dis", src: t.label });
    ABS.forEach(a => out.push({ t: "check." + a, op: "dis", src: t.label }));
    ["str", "dex", "con"].forEach(a => out.push({ t: "save." + a, op: "dis", src: t.label }));
  }
  return out;
}
