// Studio tools that change one stat block: attack dials, armor, damage types, moving an action or trait. Pure. ASCII only.
// They change numbers and names that are already in the text. The rest of the text stays as it is.
import { ARMORS } from "./foegen.js";
import { abilMod } from "./dmmode.js";

const ATK = /(Attack Roll: )([+-]\d+)/, SAVE = /(DC )(\d+)/;
const DMG = /(\d+) \((\d+)d(\d+)(?: ([+-]) (\d+))?\)((?: [A-Z][a-z]+)?)( damage)/;
export const DICE = [4, 6, 8, 10, 12];
export const DAMAGE = ["Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder"];

export const isAttack = e => ATK.test(e.d);
// What the dials show. A part that the text does not have is undefined.
export function readAttack(text) {
  const a = ATK.exec(text || ""), s = SAVE.exec(text || ""), d = DMG.exec(text || ""), out = {};
  if (a) out.hit = Number(a[2]);
  if (s) out.dc = Number(s[2]);
  if (d) Object.assign(out, { dice: Number(d[2]), die: Number(d[3]), flat: d[5] ? (d[4] === "-" ? -1 : 1) * Number(d[5]) : 0, type: d[6].trim() });
  return out;
}
// Only the first attack roll, DC and damage in the text move.
export function writeAttack(text, patch) {
  let t = String(text || "");
  if (patch.hit != null) t = t.replace(ATK, (_, w) => w + (patch.hit >= 0 ? "+" : "") + patch.hit);
  if (patch.dc != null) t = t.replace(SAVE, (_, w) => w + patch.dc);
  const now = readAttack(t);
  if (now.die && ["dice", "die", "flat", "type"].some(k => patch[k] != null)) {
    const v = { ...now, ...patch }, avg = Math.max(1, Math.floor(v.dice * (v.die + 1) / 2 + v.flat));
    t = t.replace(DMG, () => `${avg} (${v.dice}d${v.die}${v.flat ? ` ${v.flat < 0 ? "-" : "+"} ${Math.abs(v.flat)}` : ""})${v.type ? " " + v.type : ""} damage`);
  }
  return t;
}
// A plain melee attack from the monster's own numbers, for an action that has no text yet.
export function plainAttack(m) {
  const mod = Math.max(abilMod(m.abil[0]), abilMod(m.abil[1])), hit = mod + (m.pb || 2), flat = Math.max(0, mod);
  return writeAttack("Melee Attack Roll: +0, reach 5 ft. Hit: 4 (1d8) Bludgeoning damage.", { hit, flat });
}

const items = x => String(x || "").split(",").map(v => v.trim()).filter(Boolean);
export const hasShield = m => /Shield/.test(m.acNote || "");
export const wornArmor = m => Object.keys(ARMORS).filter(a => a !== "None").sort((a, b) => b.length - a.length).find(a => (m.acNote || "").includes(a)) || "None";
export function wearArmor(m, name, shield = hasShield(m)) {
  const a = ARMORS[name]; if (!a) return false;
  m.ac = a[0] + (a[1] ? Math.min(abilMod(m.abil[1]), a[1]) : 0) + (shield ? 2 : 0); // Dexterity does not count in heavy armor, also when it is low
  const on = [name === "None" ? "" : name, shield ? "Shield" : ""].filter(Boolean); m.acNote = on.join(", ");
  const gear = [...on, ...items(m.gear).filter(x => !(x in ARMORS) && x !== "Shield")].join(", "); if (gear) m.gear = gear; else delete m.gear;
}
export function toggleShield(m) {
  const on = !hasShield(m), worn = wornArmor(m);
  if (worn !== "None" || !m.acNote || m.acNote === "Shield") {
    // Natural armor has no name, so only the Shield's 2 AC move.
    if (worn === "None") { m.ac += on ? 2 : -2; m.acNote = on ? "Shield" : ""; const gear = [...(on ? ["Shield"] : []), ...items(m.gear).filter(x => x !== "Shield")].join(", "); if (gear) m.gear = gear; else delete m.gear; return; }
    return wearArmor(m, worn, on);
  }
  m.ac += on ? 2 : -2; m.acNote = on ? `${m.acNote}, Shield` : items(m.acNote).filter(x => x !== "Shield").join(", ");
}

export const BRUSH = [["dr", "Resist"], ["di", "Immune"], ["dv", "Vulnerable"]];
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
export const paintedAs = (m, type) => (BRUSH.find(([k]) => (m[k] || []).some(x => same(x, type))) || [""])[0];
// One damage type is in one list only. The same brush again removes it.
export function paintDamage(m, type, kind) {
  const was = paintedAs(m, type);
  BRUSH.forEach(([k]) => { m[k] = (m[k] || []).filter(x => !same(x, type)); });
  if (was !== kind) m[kind] = [...m[kind], type];
}

// Entries are named "section:index". The entry goes in front of `to`; an index past the end puts it last.
export function moveEntry(m, from, to) {
  const [fs, fi] = from.split(":"), [ts, ti] = to.split(":"), i = Number(fi); let j = Number(ti);
  const e = (m[fs] || [])[i]; if (!e) return "";
  if (fs === ts && (j === i || j === i + 1)) return "";
  m[fs] = m[fs].filter((_, x) => x !== i); if (fs === ts && j > i) j--;
  const list = (m[ts] || []).slice(); j = Math.min(j, list.length); list.splice(j, 0, e); m[ts] = list; return `${ts}:${j}`;
}
