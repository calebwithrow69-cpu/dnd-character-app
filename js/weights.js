import { capacityOf } from "./capacity.js";
// Carrying weight in pounds for common gear, taken from the SRD 5.2 equipment tables (CC-BY-4.0, credit in Settings).
// Items that are not listed show no weight and are left out of the total. A character's own item can carry `weight`.
const W = {
  // simple melee
  "club": 2, "dagger": 1, "greatclub": 10, "handaxe": 2, "javelin": 2, "light hammer": 2, "mace": 4, "quarterstaff": 4, "sickle": 2, "spear": 3,
  // simple ranged
  "dart": .25, "light crossbow": 5, "shortbow": 2, "sling": 0,
  // martial melee
  "battleaxe": 4, "flail": 2, "glaive": 6, "greataxe": 7, "greatsword": 6, "halberd": 6, "lance": 6, "longsword": 3, "maul": 10, "morningstar": 4, "pike": 18,
  "rapier": 2, "scimitar": 3, "shortsword": 2, "trident": 4, "war pick": 2, "warhammer": 5, "whip": 3,
  // martial ranged
  "blowgun": 1, "hand crossbow": 3, "heavy crossbow": 18, "longbow": 2, "musket": 10, "pistol": 3,
  // armor
  "padded armor": 8, "leather armor": 10, "studded leather armor": 13, "hide armor": 12, "chain shirt": 20, "scale mail": 45, "breastplate": 20, "half plate armor": 40, "half plate": 40,
  "ring mail": 40, "chain mail": 55, "splint armor": 60, "plate armor": 65, "shield": 6,
  // adventuring gear
  "backpack": 5, "bedroll": 7, "rope": 5, "torch": 1, "rations": 2, "waterskin": 5, "healer's kit": 3, "tinderbox": 1, "crowbar": 5, "hooded lantern": 2, "bullseye lantern": 2,
  "lamp": 1, "ladder": 25, "mess kit": 1, "sack": .5, "shovel": 5, "hammer": 3, "piton": .25, "chain": 10, "manacles": 6, "caltrops": 2, "ball bearings": 2, "oil": 1,
  "book": 5, "spellbook": 3, "component pouch": 2, "crystal": 1, "orb": 3, "rod": 2, "staff": 4, "wand": 1, "amulet": 1, "emblem": 0, "reliquary": 2,
  "sprig of mistletoe": 0, "totem": 0, "wooden staff": 4, "yew wand": 1, "thieves' tools": 1, "quiver": 1,
  "potion of healing": .5, "case, map or scroll": 1, "map case": 1, "bell": 0, "candle": 0, "chalk": 0, "fishing tackle": 4, "flask": 1, "jug": 4, "pot, iron": 10, "iron pot": 10, "tent": 20,
  "holy symbol (amulet)": 1, "holy symbol (emblem)": 0, "holy symbol (reliquary)": 2, "arcane focus (crystal)": 1, "arcane focus (orb)": 3, "arcane focus (rod)": 2, "arcane focus (staff)": 4, "arcane focus (wand)": 1, "druidic focus (sprig of mistletoe)": 0, "druidic focus (totem)": 0, "druidic focus (wooden staff)": 4, "druidic focus (yew wand)": 1, "musical instrument": 3, "lute": 2, "flute": 1, "drum": 3, "horn": 2, "lyre": 2, "pan flute": 2, "shawm": 1, "viol": 1, "dulcimer": 10,
  "artisan's tools": 5, "herbalism kit": 3, "navigator's tools": 2, "poisoner's kit": 2, "disguise kit": 3, "forgery kit": 5, "gaming set": 0, "alchemist's supplies": 8, "brewer's supplies": 9, "calligrapher's supplies": 5,
  "carpenter's tools": 6, "cartographer's tools": 6, "cobbler's tools": 5, "cook's utensils": 8, "glassblower's tools": 5, "jeweler's tools": 2, "leatherworker's tools": 5, "mason's tools": 8, "painter's supplies": 5,
  "potter's tools": 3, "smith's tools": 8, "tinker's tools": 10, "weaver's tools": 5, "woodcarver's tools": 5, "vehicles (land or water)": 0,
  // extradimensional containers weigh what their text says, whatever is inside
  "bag of holding": 5, "portable hole": 0, "handy haversack": 5, "heward's handy haversack": 5, "efficient quiver": 2,
  // packs
  "burglar's pack": 46.5, "diplomat's pack": 39, "dungeoneer's pack": 61.5, "entertainer's pack": 38, "explorer's pack": 55, "priest's pack": 29, "scholar's pack": 22
};
const clean = n => String(n || "").toLowerCase().replace(/^\s*(adamantine|mithral|silvered)\s+/, "").replace(/^\s*[+-]\d+\s+/, "").replace(/\s+[+-]\d+\s*$/, "").replace(/\s*\([^)]*\)\s*$/, "").trim();
const lookup = n => { const raw = String(n || "").toLowerCase().trim(), full = raw in W ? raw : raw.replace(/^([^,]+),\s*(.+)$/, "$2 $1"); if (full in W) return W[full]; const k = clean(n); return k in W ? W[k] : (k.endsWith("s") && k.slice(0, -1) in W ? W[k.slice(0, -1)] : null); };


// Estimates for items the SRD tables do not weigh (book gear, magic items): rules of thumb by what the thing is.
// First match wins. Shown with a leading "~" so nobody mistakes them for book values; a weight set by hand always wins.
const GUESS = [
  // ammunition and scrolls
  [/^(arrows?|walloping arrow|arrow of .*)$/, .05], [/^(bolts?)$/, .075], [/^sling bullets$/, .075], [/^firearm bullets$/, .2], [/^needles$/, .02], [/^ammunition\b/, .05],
  [/^(spell )?scroll\b/, 0], [/^(paper|parchment|map|ink|ink pen|dice|dice set|playing cards|dragonchess|three-dragon ante|perfume|string|vial|signal whistle|signal wistle|magnifying glass|basic poison|antitoxin)$/, 0],
  // mundane gear the table lacks
  [/^(acid|acid vial|alchemist's fire|holy water|radiant grenade)$/, 1], [/^dragonchess set$/, .5], [/^barrel$/, 70], [/^chest$/, 25], [/^battle axe$/, 4], [/^block and tackle$/, 5], [/^(bucket|basket)$/, 2],
  [/^buckler$/, 3], [/^climber's kit$/, 12], [/^costume$/, 4], [/^(fine clothes)$/, 6], [/^(traveler's clothes|robe)$/, 4], [/^glass bottle$/, 2], [/^grappling hook$/, 4], [/^hunting trap$/, 25],
  [/^iron spikes?$/, .5], [/^lock$/, 1], [/^(map or scroll case|crossbow bolt case)$/, 1], [/^mirror$/, .5], [/^net$/, 3], [/^pole$/, 7], [/^portable ram$/, 35], [/^pouch$/, 1], [/^spyglass$/, 1],
  [/^(violin|bandore)$/, 1.5], [/^bagpipes$/, 6], [/^blanket$/, 3], [/^pack saddle$/, 15], [/^riding saddle$/, 25], [/^military saddle$/, 30], [/^exotic saddle$/, 40],
  // armor and shields with no base
  [/shield\b/, 6], [/^(dwarven plate|armor of invulnerability|plate armor of etherealness)$/, 65], [/^dragon scale mail$/, 45], [/^elven chain$/, 20], [/^glamoured studded leather$/, 13], [/^(mithral|adamantine) armor$|^armor\b|^demon armor$/, 25],
  // weapons with no base
  [/^hammer of thunderbolts$/, 10], [/^dwarven thrower$/, 5], [/^trident of\b/, 4], [/\baxe\b/, 7], [/^javelin of lightning$/, 2], [/^dagger of venom$/, 1], [/^mace of\b/, 4], [/^oathbow$/, 2], [/\bsword\b|\bblade\b|^defender$|\bslayer\b|\bscimitar\b|^holy avenger$|^nine lives stealer$|^flame tongue$|^frost brand$|\bweapon\b/, 3],
  // rings, charms and other things worn that weigh next to nothing
  [/^ring of\b/, 0], [/^inspiring rose$/, 0], [/^(amulet|periapt|medallion|brooch|scarab|necklace|pearl|gem|ioun stone|bead|feather|tear|scale|rose|talisman|stone of good luck|stormbreath|gambler|candle|instant fortress|universal solvent|sovereign glue|sphere of annihilation|well of many worlds|marvelous pigments|eyes of|elemental gem|deck|mysterious deck|dust of|cube|cubic gate)\b/, 0],
  // potions, oils and doses
  [/^(potion|draught|oil|philter|elixir)\b|\boil$|injection$|ointment$|tincture$|phosphate$|powder$|^liquid\b/, .5],
  // worn kit
  [/^(boots|winged boots|wings of flying)\b/, 2], [/^slippers\b/, 1], [/^(gloves|bracers|belt|cloak|cape|mantle|hat|headband|goggles|circlet)\b/, 1], [/^gauntlets\b/, 2], [/^crown\b/, 2], [/^helm\b/, 4], [/^scale of\b/, 0],
  // wondrous items that are real objects
  [/^apparatus of the crab$/, 500], [/^mirror of life trapping$/, 50], [/^(crystal ball)\b/, 7], [/^(manual|tome)\b/, 5], [/^(bowl|censer|stone of controlling)\b/, 5], [/^brazier\b/, 10], [/^dragon orb$/, 3], [/^folding boat$/, 4],
  [/^(broom of flying)$/, 3], [/^carpet of flying$/, 10], [/^horseshoes\b/, 8], [/^(horn|brass horn|silver horn|bronze horn|iron horn)\b|\bhorn of\b/, 2], [/^(rope of\b)/, 3], [/^(pipes|decanter|lantern|iron bands|iron flask|efreeti bottle|eversmoking bottle|figurine|bag of (beans|devouring|tricks)|wind fan|cloak of the manta ray)\b/, 1],
  [/^robe\b/, 4], [/^dimensional shackles$/, 6], [/^(immovable rod)$|\brod$/, 2], [/^chime of opening$/, 1]
];
const guess = n => { const k = String(n || "").toLowerCase().trim(); for (const [re, lb] of GUESS) if (re.test(k)) return lb; return null; };
const ARMOR_GUESS = { light: 10, medium: 25, heavy: 55 };

// Magic items weigh what their kind weighs (SRD 5.2 Wand 1, Rod 2, Staff 4, Potion 1/2 lb).
const KIND = [[/^wand\b/, 1], [/^rod\b/, 2], [/^staff\b/, 4], [/^potions?\b/, .5]];
// Weight of ONE of the item, in lb, or null if unknown. A saved weight wins when it is above 0 or was set on purpose
// (`wset`); a bare 0 from an import never hides the table weight.
const own = it => typeof it.weight === "number" && Number.isFinite(it.weight) && it.weight >= 0 && (it.weight > 0 || it.wset === true);
// -> { lb, est } : est is true when the number is a rule-of-thumb estimate rather than a table or saved weight.
export function weightInfo(it) {
  if (own(it)) return { lb: it.weight, est: false };
  if (Array.isArray(it.contents)) return { lb: it.contents.reduce((t, x) => t + (lookup(x.name) ?? 0) * (x.qty || 0), 0), est: false };
  const w = lookup(it.name);
  if (w != null) return { lb: w, est: false };
  const kind = KIND.find(([re]) => re.test(String(it.name || "").toLowerCase()));
  if (kind && !it.weapon) return { lb: kind[1], est: false };
  const base = it.weapon && it.weapon.base ? lookup(it.weapon.base) : null;
  if (base != null) return { lb: base, est: false };
  const plate = it.ref && it.armor && it.armor.type ? lookup(it.armor.type) : null; // magic armor weighs what its armor weighs
  if (plate != null) return { lb: plate, est: false };
  const g = guess(it.name);
  if (g != null) return { lb: g, est: true };
  const at = it.armor && String(it.armor.type || "").toLowerCase();
  if (at && ARMOR_GUESS[at] != null) return { lb: ARMOR_GUESS[at], est: true };
  return { lb: null, est: false };
}
export const unitWeight = it => weightInfo(it).lb;
export const isEstimate = it => weightInfo(it).est;
export const qtyOf = it => { const q = it && it.qty == null ? 1 : Number(it && it.qty); return Number.isFinite(q) && q > 0 ? q : 0; };
export const fmtLb = n => (Math.round(n * 100) / 100).toString().replace(/\.0+$/, "") + " lb";

// { total, unknown, coins, capacity, drag } for a character. Coins weigh 1 lb per 50. Capacity: see capacity.js.
export function carried(c) {
  let total = 0, unknown = 0;
  (c.inventory || []).forEach(it => { const u = unitWeight(it); if (u == null) { unknown++; return; } total += u * qtyOf(it); });
  const coins = Object.values(c.coins || {}).reduce((a, n) => a + (+n || 0), 0) / 50;
  const cap = capacityOf(c);
  return { total: total + coins, unknown, coins, capacity: cap.carry, drag: cap.drag, cap };
}

// Where the weight goes: [{ key, label, lb }] biggest first (coins included), the heaviest single stacks, and the
// items with no weight. `catOf` maps an item to a label key (the caller passes itemCategory).
export function weightBreakdown(c, catOf) {
  const by = {}, stacks = [], unknown = [];
  (c.inventory || []).forEach(it => {
    const u = unitWeight(it); if (u == null) { unknown.push(it); return; }
    const lb = u * qtyOf(it); if (lb <= 0) return;
    const k = catOf(it); by[k] = (by[k] || 0) + lb; stacks.push({ it, lb });
  });
  const coins = Object.values(c.coins || {}).reduce((a, n) => a + (+n || 0), 0) / 50;
  if (coins > 0) by.coins = coins;
  const rows = Object.entries(by).map(([key, lb]) => ({ key, lb })).sort((a, b) => b.lb - a.lb);
  return { rows, total: rows.reduce((t, r) => t + r.lb, 0), heaviest: stacks.sort((a, b) => b.lb - a.lb).slice(0, 3), unknown };
}
