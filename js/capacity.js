// Carrying capacity (2024 PHB p.362). Pure; the app wires two hooks so effects and species text can reach it. ASCII only.
// Carry = Strength x multiplier by size; drag, lift or push = twice that. Powerful Build counts as one size larger.
export const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
const CARRY = [7.5, 15, 15, 30, 60, 120]; // Tiny, Small, Medium, Large, Huge, Gargantuan

let HOOKS = { score: null, species: null };
// score(c) -> effective Strength; species(c) -> the species entry (with traits text) or null.
export function setCapacityHooks(h) { HOOKS = { score: (h && h.score) || null, species: (h && h.species) || null }; }

// First size word in a size text ("Medium or Small", "Small") -> index; unknown or empty = Medium.
export function sizeIndex(text) {
  const t = String(text || "").toLowerCase();
  let best = -1, at = Infinity;
  SIZES.forEach((s, i) => { const k = t.indexOf(s.toLowerCase()); if (k >= 0 && k < at) { at = k; best = i; } });
  return best < 0 ? 2 : best;
}

// "You count as one size larger when determining your carrying capacity ..." in the species text.
export const POWERFUL = /count as one size larger[^.]*carrying capacity/i;
export function powerfulBuild(c) {
  const sp = HOOKS.species ? HOOKS.species(c) : null;
  return !!(sp && POWERFUL.test(`${sp.traits || ""} ${sp.desc || ""}`));
}

export function capacityOf(c, strOverride) {
  const str = Math.max(1, Number(strOverride != null ? strOverride : HOOKS.score ? HOOKS.score(c) : c && c.abilities && c.abilities.str) || 10);
  const base = sizeIndex(c && c.size), pb = powerfulBuild(c), i = Math.min(SIZES.length - 1, base + (pb ? 1 : 0));
  const carry = str * CARRY[i];
  return { str, size: SIZES[base], counts: SIZES[i], powerful: pb, carry, drag: carry * 2 };
}
