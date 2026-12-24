// Reads a spell's rules text for what casting it should roll: spell attack or saving throw, damage or healing dice,
// the damage of a second type, how many darts, rays or beams, and how all of it grows with slot and character level.
// Plain patterns over the book's wording; a spell nothing matches casts without a roll. ASCII only.

const TYPE = "Acid|Bludgeoning|Cold|Fire|Force|Lightning|Necrotic|Piercing|Poison|Psychic|Radiant|Slashing|Thunder";
// Words that sit before "damage" without being a damage type ("1d4 less damage", "an extra 1d6 damage").
const NOTYPE = /^(less|extra|additional|more|bonus|same|that|this|the|of|any|each|total|half)$/i;
const ABIL = "Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma";
const ABMOD = "your spellcasting ability modifier";
const WORDS = { two: 2, three: 3, four: 4, five: 5 };
const rx = (s, f = "i") => new RegExp(s, f);

// "increases by 1d6 for each spell slot level above 2", and which damage types that sentence names.
function upcastOf(t) {
  let m = rx("(?:^|[.] )([^.]*?(?:damage|healing)[^.]*?) increases? by (\\d+)d(\\d+)[^.]*? for (?:each|every) (?:spell )?slot (?:level )?above (?:level )?(\\d)").exec(t);
  if (m) return { n: +m[2], die: +m[3], base: +m[4], all: /\bboth\b/i.test(m[1]), types: (m[1].match(rx(`\\b(?:${TYPE})\\b`, "gi")) || []).map(x => x.toLowerCase()) };
  m = /for (?:each|every) (?:spell )?slot level above (\d),?[^.]*?damage[^.]*? increases? by (\d+)d(\d+)/i.exec(t);
  return m ? { n: +m[2], die: +m[3], base: +m[1], types: [] } : null;
}
// Darts, rays and beams: how many at the lowest level, and what adds more.
function shotsOf(t, level) {
  const word = "(dart|ray|beam)", beams = level === 0 && rx(`two ${word}s at (?:level 5|5th level)`).exec(t);
  if (beams) return { word: beams[1].toLowerCase(), n: 1, cantrip: true };
  const m = rx(`you (?:create|hurl) (two|three|four|five) (?:[a-z]+ ){0,3}?${word}s\\b`).exec(t); if (!m) return null;
  const up = rx(`(?:one|an) (?:more|additional) ${word} for (?:each|every) (?:spell )?slot level above (\\d)`).exec(t);
  return { word: m[2].toLowerCase(), n: WORDS[m[1].toLowerCase()], perSlot: up ? 1 : 0 };
}

export function analyzeSpell(sp) {
  const t = String(sp?.text || "").replace(/\s+/g, " "), level = sp?.level;
  const made = /\bmake a (ranged|melee) attack roll\b/i.exec(t);
  const attack = /\bmelee spell attack\b/i.test(t) ? "Melee spell attack" : /\bspell attack\b/i.test(t) ? "Ranged spell attack" : made ? (/melee/i.test(made[1]) ? "Melee spell attack" : "Ranged spell attack") : null;
  const sv = rx(`\\b(${ABIL}) saving throw`).exec(t);
  const dmg = rx(`(\\d+d\\d+)(\\s*\\+\\s*(\\d+|${ABMOD}))?\\s+([A-Z][a-z]+) damage`, "gi");
  let dm = null; for (let m; (m = dmg.exec(t));) if (!NOTYPE.test(m[4])) { dm = m; break; }
  let damage = dm ? { dice: dm[1], flat: dm[3] && /^\d+$/.test(dm[3]) ? +dm[3] : 0, addMod: /spellcasting/.test(dm[3] || ""), type: dm[4] } : null;
  if (damage) { // "5d6 Fire damage and 5d6 Radiant damage", but not damage dealt later
    const two = rx(`^ (?:and|plus) (\\d+d\\d+) (${TYPE}) damage(?! at the (?:end|start))`).exec(t.slice(dm.index + dm[0].length));
    if (two) damage.more = [{ dice: two[1], type: two[2] }];
  } else {
    const eq = rx(`\\b(${TYPE}) damage equal to (\\d+d\\d+)(?: (?:\\+|plus) (\\d+|${ABMOD}))?`).exec(t); // "Force damage equal to 1d8 plus your spellcasting ability modifier"
    if (eq && !/Hit: $/.test(t.slice(0, eq.index))) damage = { dice: eq[2], flat: /^\d+$/.test(eq[3] || "") ? +eq[3] : 0, addMod: /spellcasting/i.test(eq[3] || ""), type: eq[1] };
    // The caster picks the type: "3d8 damage of the chosen type", "2d6 Acid, Cold or Fire damage (your choice)". A glyph deals its damage later.
    const pick = !damage && !/\bthe glyph\b/i.test(t) && rx(`\\btak(?:es?|ing) (\\d+d\\d+) (?:damage of (?:a|the) [^.]{0,40}?type|(?:(?:${TYPE}),? )+or (?:${TYPE}) damage)`).exec(t);
    if (pick) damage = { dice: pick[1], flat: 0, addMod: false, type: "" };
  }
  const heal = rx(`regains? (?:a number of )?Hit Points equal to (\\d+d\\d+)( plus ${ABMOD})?`).exec(t) || /(?:regains?|restores?) (\d+d\d+)( ?\+ ?\d+)? hit points/i.exec(t);
  const tg = /you gain temporary hit points equal to (half )?(?:of )?the damage dealt/i.exec(t);
  const half = /half as much damage on a successful/i.test(t) || /on a successful save, the target takes half as much damage/i.test(t);
  const grow = level === 0 && /increases? by (?:\d+d\d+( ?\+ ?\d+)?|one die) when you reach (?:levels? 5|5th level)/i.exec(t);
  return {
    attack, save: sv ? sv[1] : null, half, damage,
    heal: heal ? { dice: heal[1], flat: parseInt(String(heal[2] || "").replace(/[ +]/g, ""), 10) || 0, addMod: /plus/i.test(heal[2] || "") } : null,
    upcast: upcastOf(t),
    cantripScale: !!grow || (level === 0 && /for moving increases to 2d8/i.test(t)), flatScale: !!(grow && grow[1]),
    shots: damage ? shotsOf(t, level) : null,
    tempFrac: tg ? (tg[1] ? 0.5 : 1) : 0
  };
}

const steps = lv => 1 + (lv >= 5) + (lv >= 11) + (lv >= 17);
// Dice string for this cast: cantrips scale at 5/11/17, upcasting adds dice.
export function castDice(base, info, { charLevel, slotLevel, spellLevel }) {
  const m = /^(\d+)d(\d+)$/.exec(base);
  if (!m) return base;
  let n = +m[1];
  const die = +m[2];
  if (info.cantripScale) n *= steps(charLevel);
  if (info.upcast && slotLevel > spellLevel && info.upcast.die === die) n += info.upcast.n * (slotLevel - spellLevel);
  return `${n}d${die}`;
}

// Everything one cast rolls, or null: { heal, dice, mod, type, more: [{ dice, type }], count, word, each }.
// Darts land together, so their dice are added up and `each` says what one deals. Rays and beams are `count` separate attacks of `dice` each.
export function castRoll(info, opts, abilMod = 0) {
  const fx = info.damage || info.heal; if (!fx) return null;
  const up = info.upcast, named = up ? up.types : [], parts = [fx, ...(fx.more || [])], grows = p => !named.length || named.includes(String(p.type || "").toLowerCase());
  const listed = parts.some(grows) || !fx.type; // the sentence names a type this roll does not hold: nothing here grows
  const dice = (p, i) => castDice(p.dice, up && listed && (named.length && fx.type ? grows(p) : i === 0 || up.all) ? info : { ...info, upcast: null }, opts);
  const flat = (fx.flat || 0) * (info.flatScale ? steps(opts.charLevel) : 1), mod = flat + (fx.addMod ? abilMod : 0), s = info.shots;
  const count = s ? (s.cantrip ? steps(opts.charLevel) : s.n + s.perSlot * Math.max(0, opts.slotLevel - opts.spellLevel)) : 1;
  const out = { heal: !info.damage, dice: dice(fx, 0), mod, type: info.damage ? fx.type || "" : "healing", more: parts.slice(1).map((p, i) => ({ dice: dice(p, i + 1), type: p.type })), count, word: s ? s.word : "", each: "", split: count > 1 && !!info.attack };
  if (count > 1 && !info.attack) { const m = /^(\d+)d(\d+)$/.exec(out.dice); out.each = out.dice + plus(mod); out.dice = `${m[1] * count}d${m[2]}`; out.mod = mod * count; }
  return out;
}
const plus = n => (n ? (n > 0 ? "+" : "\u2212") + Math.abs(n) : "");
// "8d6", "3d4+3", "5d6+5d6"
export const rollText = r => r.dice + plus(r.mod) + r.more.map(x => "+" + x.dice).join("");
export const plural = r => `${r.count} ${r.word}${r.count === 1 ? "" : "s"}`;
