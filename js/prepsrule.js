// How each class may change its prepared spells (2024 rules, read from the class text in the rules file). Pure. ASCII only.
// The app warns, it does not block: a baseline of the prepared list is kept at the last Long Rest or level-up.
export const PREP_RULES = {
  Artificer: { when: "long", n: Infinity },
  Cleric: { when: "long", n: Infinity }, Druid: { when: "long", n: Infinity }, Wizard: { when: "long", n: Infinity },
  Paladin: { when: "long", n: 1 }, Ranger: { when: "long", n: 1 },
  Bard: { when: "level", n: 1 }, Sorcerer: { when: "level", n: 1 }, Warlock: { when: "level", n: 1 }
};
export const prepRule = cls => PREP_RULES[cls] || null;
const WHEN = { long: "after a Long Rest", level: "when you gain a level" };
export function ruleText(cls) {
  const r = prepRule(cls);
  if (!r) return "";
  return r.n === Infinity ? `Change any prepared spell ${WHEN[r.when]}` : `Replace one prepared spell ${WHEN[r.when]}`;
}
const uniq = a => [...new Set((a || []).map(String))];
// Spells added and removed against the baseline. A swap is one add paired with one removal.
export function changes(base, now) {
  const b = new Set(uniq(base)), n = new Set(uniq(now));
  const added = [...n].filter(x => !b.has(x)), removed = [...b].filter(x => !n.has(x));
  return { added, removed, swaps: Math.max(added.length, removed.length) };
}
// Status for the Prepare window: the rule line, how many changes so far, and whether the class allowed that many.
export function prepStatus(cls, base, now) {
  const r = prepRule(cls);
  if (!r) return null;
  const ch = changes(base, now);
  return { text: ruleText(cls), swaps: ch.swaps, limit: r.n, over: ch.swaps > r.n, added: ch.added, removed: ch.removed };
}
// Ritual casting needs the spell prepared (2024 rules); a Wizard may also use a spell in the spellbook.
export function canRitual(c, name) {
  const sp = ((c && c.spellcasting && c.spellcasting.spells) || []).find(x => x && x.name === name);
  if (!sp) return false;
  return !!(sp.prepared || sp.always || (c.class === "Wizard"));
}
