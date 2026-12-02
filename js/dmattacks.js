// DM combat: reads a stat block action into something the DM can roll. Pure. ASCII only.
// "Melee Attack Roll: +4, reach 5 ft. Hit: 5 (1d6 + 2) Slashing damage, plus 2 (1d4) Slashing damage if ..."
// "Dexterity Saving Throw: DC 12 ... Failure: 14 (4d6) Fire damage. Success: Half damage."
const ABIL = { strength: "str", dexterity: "dex", constitution: "con", intelligence: "int", wisdom: "wis", charisma: "cha" };

export function parseAction(a) {
  const n = String((a && a.n) || ""), d = String((a && a.d) || "");
  const out = { n, d, atk: null, reach: "", save: null, dmg: [], half: /success:[^.]*half/i.test(d) };
  const at = d.match(/(Melee|Ranged|Melee or Ranged)\s+Attack Roll:\s*([+-]\d+)(?:,\s*([^.]*))?/i);
  if (at) { out.atk = parseInt(at[2], 10); out.reach = (at[3] || "").trim(); }
  const sv = d.match(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw:\s*DC\s*(\d+)/i);
  if (sv) out.save = { ab: ABIL[sv[1].toLowerCase()], dc: parseInt(sv[2], 10) };
  const re = /\d+\s*\(([0-9d+\-\s]+?)\)\s*([A-Za-z]+)\s+damage/g;
  let m;
  while ((m = re.exec(d))) {
    const rest = d.slice(re.lastIndex), nx = rest.search(/\d+\s*\([0-9d+\-\s]+?\)\s*[A-Za-z]+\s+damage/), ahead = rest.slice(0, nx >= 0 ? nx : 60);
    out.dmg.push({ dice: m[1].replace(/\s+/g, ""), type: m[2].toLowerCase(), cond: /\bif\b/i.test(ahead) });
  }
  return out;
}

// Only actions with a roll are buttons; the rest are text (Multiattack, traits).
export const rollable = p => !!(p.atk != null || p.save || p.dmg.length);
