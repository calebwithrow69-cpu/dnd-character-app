// The armor class shield. The higher your AC, the sturdier it is drawn:
// plain cloth (10 or less) -> leather -> wood -> steel -> banded steel -> mithral -> radiant.
// Drawn from SVG so it stays sharp at any size and follows the theme only through its text colour.

export const ARMOR_TIERS = [
  { max: 10, key: "cloth", name: "plain cloth" },
  { max: 12, key: "leather", name: "leather" },
  { max: 14, key: "wood", name: "wood" },
  { max: 17, key: "steel", name: "steel" },
  { max: 19, key: "banded", name: "banded steel" },
  { max: 22, key: "mithral", name: "mithral" },
  { max: Infinity, key: "radiant", name: "radiant gold" }
];
export const armorTier = ac => ARMOR_TIERS.find(t => ac <= t.max);

const OUT = "M40 3l33 9v26c0 28-15 43-33 51C22 81 7 66 7 38V12z";
const INN = "M40 10l27 7.5V38c0 23-12 36-27 43C25 74 13 61 13 38V17.5z";
let uid = 0;

const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const rivets = (pts, c) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${c}"/>`).join("");

// Flat shield: one gradient face, a rim in the tier's metal, a thin inner outline. Tier colours: [light, dark, rim].
export const TIER_PAL = {
  cloth: ["#F2E8CF", "#C9B88D", "#7A6648"], leather: ["#B98355", "#7B4F2B", "#3B2412"], wood: ["#C08A52", "#8A5A2E", "#3E2713"],
  steel: ["#E8EEF2", "#9AA6B0", "#4B5660"], banded: ["#97A6B2", "#59636D", "#B08A2A"], mithral: ["#F3FAFF", "#8DB6D6", "#B0842A"], radiant: ["#FFF1B8", "#E8B83C", "#9A6A12"]
};
export function shieldSvg(ac, glint) {
  const t = armorTier(ac).key, n = ++uid, f = `shf${n}`, [lo, hi, rim] = TIER_PAL[t], shine = t === "mithral" || t === "radiant" || t === "steel" || t === "banded";
  return `<svg class="shieldsvg tier-${t}" viewBox="0 0 80 92" aria-hidden="true" focusable="false"><defs><linearGradient id="${f}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset="1" stop-color="${hi}"/></linearGradient><clipPath id="${f}c"><path d="${OUT}"/></clipPath></defs>
    <path d="${OUT}" fill="url(#${f})" stroke="${rim}" stroke-width="3" stroke-linejoin="round"/>
    <path d="${INN}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.3"/>
    <path d="M40 10V82M13 30H67" stroke="${rim}" stroke-opacity=".16" stroke-width="1"/>
    ${shine ? `<g clip-path="url(#${f}c)"><path class="shine${glint ? " go" : ""}" d="M14 8l10 0 -18 84 -10 0z" fill="#fff" opacity="0"/></g>` : ""}</svg>`;
}
// Where this AC sits among the seven tiers, and how far to the next one.
export function tierInfo(ac) {
  const i = ARMOR_TIERS.findIndex(t => ac <= t.max), next = ARMOR_TIERS[i + 1];
  return { index: i, tier: ARMOR_TIERS[i], next: next || null, need: next ? ARMOR_TIERS[i].max + 1 - ac : 0 };
}
export function tierLadder(ac) {
  const info = tierInfo(ac), range = (t, k) => (k === ARMOR_TIERS.length - 1 ? `${ARMOR_TIERS[k - 1].max + 1}+` : k === 0 ? `0-${t.max}` : `${ARMOR_TIERS[k - 1].max + 1}-${t.max}`);
  return `<div class="tl-head"><b>${info.tier.name.replace(/^./, c => c.toUpperCase())} tier</b><span>${info.next ? `${info.need} more AC reaches ${info.next.name}` : "Highest tier"}</span></div>
    <div class="ladder" role="img" aria-label="Armor tiers, you are at ${info.tier.name}">${ARMOR_TIERS.map((t, k) => `<div class="lad${k === info.index ? " on" : ""}"><svg viewBox="0 0 80 92" aria-hidden="true"><path d="${OUT}" fill="${TIER_PAL[t.key][1]}" stroke="${TIER_PAL[t.key][2]}" stroke-width="5"/></svg><b>${t.key}</b><small>${range(t, k)}</small></div>`).join("")}</div>`;
}
