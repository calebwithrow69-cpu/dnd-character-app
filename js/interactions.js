// What an ability's button should DO, read from its rules text and effects. Pure, no DOM, ASCII only.
//   ownText      the text without sentences that ride on another ability's cost ("As part of the Bonus Action you take to enter your Rage...")
//   ownToggle    an ability that is free but switches a roll effect on (Reckless Attack): it gets an Activate button
//   turnRounds   how many of your turns an ability lasts when it ends with one, so Next turn switches it off
//   grantsAction Action Surge: using it gives the Action back
//   bonusStd     standard actions it lets you take as a Bonus Action (Cunning Action, Nimble Physique): the button runs them
//   strikes      attacks it gives outside the Attack action (War Priest, Bonus Unarmed Strike): they do not spend the Action
//   poolCost     what it spends from a counter that belongs to another ability (Focus Points, Channel Divinity)
//   tempGain     Temporary Hit Points it gives you on use (Adrenaline Rush)
//   rageModes    choices made each time you Rage (serums, animal spirits, beast forms): asked in the Rage window
import { STD_FLOW } from "./stdactions.js";

const clean = t => String(t || "").replace(/\u2019/g, "'");
const sentences = t => clean(t).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);

const RIDES = [
  /^As part of the Bonus Action you take to enter your Rage\b/i,
  /^(?:When|Whenever) you (?:activate|use) your (?:Second Wind|Tactical Shift)\b/i,
  /^When you (?:activate|enter) your Rage, you can take the\b/i,
  /^When you expend [^.]*Inspiration as part\b/i,
  /^When you take a Bonus Action to give [^.]*Inspiration\b/i
];
export const ridesOn = s => RIDES.some(re => re.test(s));
export const ownText = text => { const s = sentences(text); return s.some(ridesOn) ? s.filter(x => !ridesOn(x)).join(" ") : clean(text); };

// Names of the toggles a feature's own effects wait for, when the feature itself is that toggle ("Reckless" in Reckless Attack).
export function ownToggle(f) {
  const hits = [...JSON.stringify((f && f.effects) || []).matchAll(/"toggle":"([^"]+)"/g)].map(m => m[1]);
  return hits.find(t => String((f && f.name) || "").includes(t)) || "";
}
// Rounds for "until the start of your next turn" (1) and "until the end of your next turn" (2); 0 when the text names minutes or hours.
export const turnRounds = text => { const t = clean(text); return /\b(?:minute|hour)s?\b/i.test(t) ? 0 : /\buntil the end of your next turn\b/i.test(t) ? 2 : /\buntil the start of your next turn\b|\b(?:on|end of) the current turn\b/i.test(t) ? 1 : 0; };
// Something that costs no action but spends a shared counter stays on only when it lasts minutes on you, not on a target that saves.
export const lastsOnYou = text => /\bfor (?:1|10|one|ten) (?:minute|hour)s?\b/i.test(clean(text)) && !/\bsaving throw\b/i.test(text);
export const grantsAction = text => /\b(?:take|get|gain) (?:one |an )?additional action\b/i.test(clean(text));

const ACT = "Dash|Disengage|Dodge|Hide|Help|Search|Study|Utilize|Influence";
const LIST = `((?:${ACT})(?:(?:,? or|,) (?:the )?(?:${ACT})(?: action)?)*)(?: actions?)?`;
const STD_RE = [
  new RegExp(`\\byou can take the ${LIST} as a Bonus Action$`, "i"),
  new RegExp(`\\byou can take one of the following actions as a Bonus Action: ${LIST}$`, "i"),
  new RegExp(`\\byou can take a Bonus Action to take the ${LIST}(?: action)?$`, "i"),
  new RegExp(`^As a Bonus Action, you can take the ${LIST}$`, "i")
];
// ids of standard actions ("dash", "dodge"); empty when the text offers more than that
export function bonusStd(text) {
  const all = sentences(text);
  if (/\b(?:Focus Point|Superiority Die|Wild Shape|underwater|Bloodied|command)\b/i.test(clean(text))) return [];
  for (const s of all) for (const re of STD_RE) {
    const m = re.exec(s.replace(/[.!?]$/, ""));
    if (m) return [...new Set([...m[1].matchAll(new RegExp(ACT, "gi"))].map(x => x[0].toLowerCase()))].filter(id => STD_FLOW[id]);
  }
  return [];
}

const N = { a: 1, an: 1, one: 1, two: 2, three: 3 };
const WHAT = "(a|an|one|two|three) (?:extra |additional )?(?:(melee) )?(Unarmed Strikes?|attacks?)\\b([^.]*)";
const STRIKE_RE = [
  new RegExp(`^(?:Immediately )?As a (?:Bonus Action|Reaction), (?:you can )?make ${WHAT}`, "i"),
  new RegExp(`\\byou can (?:take|use) (?:a|your) (?:Bonus Action|Reaction) to make ${WHAT}`, "i"),
  new RegExp(`\\byou can make ${WHAT}`, "i")
];
// { n, kind, dice, dtype } or null. kind: "unarmed", "melee" (a held melee weapon or Unarmed Strike), "weapon" (held),
// "any" (held or Unarmed Strike), "dual" (the other hand's weapon, no ability modifier on damage).
export function strikes(text) {
  for (const s of sentences(text)) for (const re of STRIKE_RE) {
    const m = re.exec(s); if (!m) continue;
    const tail = m[4] || "";
    if (re === STRIKE_RE[2] && !/\bas a (?:Bonus Action|Reaction)\b/i.test(tail)) continue;
    if (/\bspell attack|instead of\b/i.test(tail)) continue;
    const kind = /unarmed/i.test(m[3]) ? "unarmed" : /\bdifferent weapon\b/i.test(tail) ? "dual" : /\b(?:end of the|with the same) weapon\b/i.test(tail) ? "weapon"
      : m[2] ? "melee" : /unarmed/i.test(tail) ? "any" : "weapon";
    const t = clean(text), die = /\bdamage die for this attack is a (d\d+)\b/i.exec(t), ty = die && /\bThe weapon deals (\w+) damage\b/i.exec(t);
    return { n: N[m[1].toLowerCase()] || 1, kind, ...(die ? { dice: "1" + die[1] } : {}), ...(ty ? { dtype: ty[1] } : {}) };
  }
  return null;
}

// { name, n } of the shared counter an ability spends when used, or null. Sentences about getting a use back, or about a
// second way to pay, do not count.
const POOL = /\b(?:expend|spend) (a|an|one|two|three|\d+) (?:use of (?:your |the )?)?(Focus Points?|Superiority Di(?:e|ce)|Sorcery Points?|Channel Divinity|Wild Shape|Bardic Inspiration|Rage|Second Wind)\b/i;
const POOL_NAME = { f: "Focus Points", sup: "Superiority Dice", sor: "Sorcery Points", c: "Channel Divinity", w: "Wild Shape", b: "Bardic Inspiration", r: "Rage", sec: "Second Wind" };
export function poolCost(text) {
  for (const s of sentences(text)) {
    if (/\b(?:unless|alternatively|restore|regain|in addition|also|without|doesn't|spell slot|no uses)\b|^When you (?:expend|create)\b|\bto use Flurry\b/i.test(s)) continue;
    const m = POOL.exec(s); if (!m) continue;
    const k = m[2].toLowerCase(), id = Object.keys(POOL_NAME).filter(x => k.startsWith(x)).sort((a, b) => b.length - a.length)[0];
    return { name: POOL_NAME[id], n: N[m[1].toLowerCase()] || +m[1] || 1 };
  }
  return null;
}
// "1 Focus Point", "2 Sorcery Points", "1 use of Channel Divinity"
export const poolWord = (name, n) => / Points$/.test(name) ? `${n} ${n === 1 ? name.slice(0, -1) : name}` : / Dice$/.test(name) ? `${n} ${n === 1 ? name.replace(/Dice$/, "Die") : name}` : `${n} use${n === 1 ? "" : "s"} of ${name}`;

// The paragraph of a longer text that starts with this name ("Flurry of Blows. You can..."), without the name.
export const leadPara = (text, name) => (clean(text).split(/\n+/).map(p => p.trim()).find(p => p.startsWith(name + ". ")) || "").slice(name.length + 2);

// Temporary Hit Points the ability gives you when you use it: { dice, times, per, abil } or null.
//   total = dice + times x (level or proficiency bonus) + ability modifier
const AB = { strength: "str", dexterity: "dex", constitution: "con", intelligence: "int", wisdom: "wis", charisma: "cha" };
const TEMP_RE = /^(?:When you (?:do so|shift|assume a[^,]*|activate your Rage), you|(?:While \w+, )?(?:As a (?:Magic|Bonus) Action, )?you|You)(?: can)?(?: take a Bonus Action to| expend your Heroic Inspiration to| give yourself)?(?: also)?(?: gain)? (?:a number of )?Temporary Hit Points equal to ([^.]+)$/i;
export function tempGain(text) {
  for (const s of sentences(text)) {
    const m = TEMP_RE.exec(s.replace(/[.]$/, "")); if (!m) continue;
    const out = { dice: "", times: 0, per: "", abil: "" };
    const rest = m[1].replace(/\s*\(minimum[^)]*\)/i, "").replace(/\bplus\b|\+/gi, "&").split("&").map(x => x.trim()).every(p => {
      let k;
      if (/^\d+d\d+$/.test(p)) { out.dice = p; return true; }
      if ((k = /^(?:(\d+|two|three|half) (?:times |of )?)?your (?:(Proficiency Bonus)|(?:character |\w+ )?level)$/i.exec(p))) {
        out.times = !k[1] ? 1 : /half/i.test(k[1]) ? 0.5 : N[k[1].toLowerCase()] || +k[1]; out.per = k[2] ? "pb" : "level"; return true; }
      if ((k = /^your (\w+) modifier$/i.exec(p)) && AB[k[1].toLowerCase()]) { out.abil = AB[k[1].toLowerCase()]; return true; }
      return false;
    });
    if (rest) return out;
  }
  return null;
}

// Named options written as "Name. Text" paragraphs.
export const leadOptions = text => clean(text).split(/\n+/).map(p => /^([A-Z][A-Za-z' ]{2,28})\.\s+(\S[\s\S]+)$/.exec(p.trim())).filter(Boolean).map(m => ({ name: m[1], text: m[2].trim() }));
const RAGE_PICK = /\b(?:when|whenever|each time) you (?:enter|activate) your Rage\b[^.]*(?:\bchoose\b|\bof your choice\b)|\bactivate one of\b[^.]*\bwhen you enter your Rage\b|\beach time you rage\b/i;
export const isRageMode = f => RAGE_PICK.test(clean(f && f.text)) && leadOptions(f.text).length >= 2;
// features: [{ name, text, from, lv }] the character has now
export const rageModes = features => (features || []).filter(isRageMode).map(f => ({ key: f.name, from: f.from, options: leadOptions(f.text), swap: /\bas an Action\b/i.test(clean(f.text)) }));
export const modeId = (key, name) => `m:${key}:${name}`;
// Active entries for the chosen options, tied to the ability that switched them on.
export const modeEntries = (modes, picks, host) => modes.flatMap(m => { const o = m.options.find(x => x.name === (picks || {})[m.key]); return o ? [{ id: modeId(m.key, o.name), name: o.name, src: m.key, with: host, tile: `f:${m.from}:${m.key}` }] : []; });
