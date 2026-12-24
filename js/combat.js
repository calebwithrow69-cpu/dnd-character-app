// The Combat tab's list: everything a character can do on a turn, with the
// cost (Action / Bonus Action / Reaction / always on) and whether it can be
// used right now. Nothing is reworded: the cost is the app's reading of the
// rules text (same reading the species picker uses), shown as such.
import { findByName, findFeat, enabledSpells, enabledFeats } from "./data.js";
import { attacksOf } from "./gear.js";
import { optionNames, optionGroup } from "./progression.js";
import { parseSpecies, classifyText } from "./species.js";
import { variantDef, stripVariantText } from "./choices.js";
import { evalDice, evalExpr, abilScore, evalCond } from "./effects.js";
import { live } from "./duration.js";
import { ownText, ownToggle, turnRounds, grantsAction, bonusStd, strikes, tempGain, isRageMode, rageModes, poolCost, poolWord, leadPara, lastsOnYou } from "./interactions.js";

export const COSTS = ["Action", "Bonus", "Reaction", "Passive"];
export const COST_LABEL = { Action: "Action", Bonus: "Bonus Action", Reaction: "Reaction", Passive: "Passive", Other: "Other" };
const DOWN = ["Incapacitated", "Stunned", "Paralyzed", "Unconscious", "Petrified"];

// Which kind of action a block of rules text uses: the earliest mention wins.
export function costOfText(text) {
  const full = String(text || "").replace(/\u2019/g, "'"), t = ownText(full);
  if (classifyText(t).kind !== "active") return "Passive";
  // Grants an extra action rather than costing one (Action Surge): takes no action of its own.
  if (/\b(?:take|get|have) (?:one |an )?additional action\b/i.test(t)) return "Other";
  const hits = [["Bonus", /\bBonus Action\b/], ["Reaction", /\bReaction\b/], ["Action", /\b(?:Magic action|as an action|Use an action)\b/i]]
    .map(([k, re]) => [k, t.search(re)]).filter(h => h[1] >= 0).sort((a, b) => a[1] - b[1]);
  return hits.length ? hits[0][0] : t !== full ? "Passive" : "Other"; // nothing left once the parts that ride on another ability are gone
}
// True when the text describes something that stays on for a while (Rage, Wild Shape,
// Bladesong...), as opposed to a one-shot like Action Surge or Second Wind.
export function isSustained(text) {
  const t = String(text || "").replace(/\u2019/g, "'");
  return /\b(?:for|lasts?|up to) (?:1|one|\d+|a|an) (?:minute|hour|round)s?\b|\buntil (?:the end of|the start of|it ends|dawn|you (?:end|drop|choose|are))|\blasts? (?:for )?(?:a number of|up to|\d+)|\bstay in that form|\bleave the form early|\bends early if\b|\bfor the duration\b|\bwhile (?:you are|you're|it is) (?:raging|transformed|in this form)/i.test(t);
}

function costOfSpell(time) {
  const t = String(time || "");
  return /bonus/i.test(t) ? "Bonus" : /reaction/i.test(t) ? "Reaction" : /^\s*(?:1 )?action/i.test(t) ? "Action" : "Other";
}

const LEAD = /^([A-Z][\w'-]*(?: [A-Za-z][\w'-]*){0,4})\.\s+(?=\S)/;

export const RAGE = "f:Barbarian:Rage";
// True when using the entry switches something on until it ends (Rage, Reckless Attack), rather than a one-shot.
export const staysOn = e => e.type === "feature" && e.kind === "Ability" && e.cost !== "Passive" && !e.spell && !e.swapMode && !(e.std || []).length && !e.strikes && (e.own || e.on || (e.data ? false : e.soft ? lastsOnYou(e.text) : isSustained(e.text)));

export function turnBlock(c, turn, cost, isAttack) {
  if (!["Action", "Bonus", "Reaction"].includes(cost)) return "";
  if (c.hp.cur <= 0) return "You're at 0 HP, so you can't take actions or reactions.";
  const bad = (c.conditions || []).find(x => DOWN.includes(x));
  if (bad) return `You're ${bad.toLowerCase()}, so you can't take actions or reactions.`;
  const s = turn && turn.on ? turn.spent[cost] : null;
  if (s === true || (s === "attack" && !isAttack)) return `${COST_LABEL[cost]} already used this turn. Tap Next turn to reset.`;
  return "";
}

// A boon whose text rolls dice ("roll 1d12, add your Constitution modifier", "deal 1d8 Thunder damage").
function boonRoll(text, c) {
  const t = String(text || "").replace(/\u2019/g, "'");
  const m = /\b(\d*d\d+)\b/.exec(t);
  if (!m) return null;
  const ab = /Add your (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) modifier/i.exec(t);
  const key = ab ? ab[1].slice(0, 3).toLowerCase() : null;
  const mod = key ? Math.floor((Number(abilScore(c, key) || 10) - 10) / 2) : 0;
  const type = (/(\d*d\d+) (\w+) damage/i.exec(t) || [])[2] || (/reduce the damage/i.test(t) ? "damage reduced" : "");
  return { dice: m[1], mod, type, label: /reduce the damage/i.test(t) ? "Damage reduced" : "Damage", note: ab ? `includes your ${ab[1]} modifier` : "" };
}

export function buildCombat(app, c, d) {
  const L = app.library, turn = app.turn;
  const out = [];
  // An ability halfway through its attacks (Flurry of Blows, 1 of 2) is not blocked by what the first one spent.
  const add = e => out.push({ res: null, block: "", ...e, ...(turn && turn.free && turn.free.id === e.id ? { block: "", more: turn.free.n } : {}) });
  // What the button does besides spending: standard actions as a Bonus Action, attacks outside the Attack action, giving the Action back.
  const does = (text, cost) => ({ std: cost === "Bonus" ? bonusStd(text) : [], strikes: cost === "Bonus" || cost === "Reaction" ? strikes(text) : null, refill: grantsAction(text), temp: tempGain(text), rounds: turnRounds(text) });
  const resFor = name => {
    const n = name.toLowerCase();
    const i = c.resources.findIndex(r => r.name.toLowerCase() === n || r.name.toLowerCase().includes(n) || n.includes(r.name.toLowerCase()));
    return i < 0 ? null : { i, cur: c.resources[i].max - c.resources[i].used, max: c.resources[i].max, reset: c.resources[i].reset };
  };
  // An ability without a counter of its own may spend a shared one ("expend 1 Focus Point", "a use of your Channel Divinity").
  const resOf = (name, text) => {
    const own = resFor(name), p = own ? null : poolCost(text), i = p ? c.resources.findIndex(r => r.name === p.name) : -1;
    return own || (i < 0 ? null : { i, cur: c.resources[i].max - c.resources[i].used, max: c.resources[i].max, reset: c.resources[i].reset, n: p.n, pool: p.name });
  };
  const outOf = r => !r || r.cur >= (r.n || 1) ? "" : r.pool ? `Needs ${poolWord(r.pool, r.n)}. Back on a ${r.reset === "short" ? "short or long" : "long"} rest.` : `No uses left. Back on a ${r.reset === "short" ? "short or long" : "long"} rest.`;
  const spend = r => r ? { a: "useRes", i: r.i, n: r.n || 1 } : null;

  // Attacks
  attacksOf(c).forEach(it => {
    const w = it.weapon;
    const heavy = /heavy/i.test(w.props || "");
    let block = turnBlock(c, turn, "Action", true);
    if (!block && w.ammo && w.ammo.cur <= 0) block = `Out of ${w.ammo.name}.`;
    add({ id: "w:" + it.id, name: it.name, cost: "Action", src: "Attack", type: "attack", ranged: !!w.ammo || /ammunition/i.test(w.props || "") || /ranged/i.test(String(w.cat || w.category || w.type || "")), kind: "Ability", block,
      note: heavy && c.feats.includes("Great Weapon Master") && app.gwm ? "+PB" : "",
      act: { a: "attackRoll", id: it.id }, detail: it.virtual ? null : { kind: "weapon", name: it.name }, weaponId: it.id, unarmed: !!it.virtual,
      text: it.virtual ? "Unarmed Strike: you hit with a fist, foot, claw or whatever your body offers. Damage is 1 plus your Strength modifier unless a trait or feat gives you something better." : undefined,
      res: w.ammo ? { cur: w.ammo.cur, max: null, label: w.ammo.name } : null });
  });

  // Spells
  const info = d.spellInfo;
  const free = lv => !info || !info.slots.length ? true
    : info.slots.some(r => r.level >= lv && (c.spellcasting.slotsUsed[r.level - 1] || 0) < r.max);
  c.spellcasting.spells.forEach(s => {
    const ref = findByName(enabledSpells(L, app.campaign), s.name) || findByName(L.spells, s.name);
    if (!ref) return;
    const cost = costOfSpell(ref.time);
    let block = turnBlock(c, turn, cost, false);
    if (!block && ref.level > 0 && !s.prepared && !s.always) block = "Not prepared. Tick it in the Spells tab to prepare it.";
    if (!block && ref.level > 0 && info && !free(ref.level)) block = "No spell slots remaining.";
    if (!block && ref.level > 0 && !info) block = "Your class doesn't give you spell slots.";
    add({ id: "s:" + s.name, name: s.name, cost, src: ref.level ? "Spell " + ref.level : "Cantrip", type: "spell", level: ref.level || 0, kind: "Ability", block,
      act: { a: ref.level === 0 ? "castCantrip" : "openCast", name: s.name }, detail: { kind: "spell", name: s.name },
      conc: !!ref.conc, ritual: !!ref.ritual || /ritual/i.test(String(ref.time || ref.casting || "")), spell: true });
  });

  // Class and subclass features
  const cls = findByName(L.classes, c.class), sub = c.subclass ? findByName(L.subclasses, c.subclass) : null;
  const hide = optionNames(cls), group = optionGroup(cls);
  const chosen = new Set(group ? (c.choices[group.key] || []) : []);
  const feats = [
    ...((cls?.features) || []).filter(f => f.lv <= c.level && (!hide.has(f.name) || chosen.has(f.name))).map(f => ({ ...f, from: c.class, kind: "classFeature" })),
    ...((sub?.features) || []).filter(f => f.lv <= c.level && !f.intro).map(f => ({ ...f, from: c.subclass, kind: "subclassFeature" }))
  ];
  const rolls = ((sub && sub.features) || []).concat((cls && cls.features) || []).flatMap(f => (f.actions || []).map(a => ({ ...a, lv: a.lv || f.lv })));
  // Temporary HP another feature adds when you use this one (Circle Forms on Wild Shape, Vitality of the Tree on Rage).
  const bonusTemp = host => ["Rage", "Wild Shape"].includes(host) ? feats.filter(f => f.name !== host && f.text.includes(host) && costOfText(f.text) === "Passive").map(f => tempGain(f.text)).find(Boolean) : null;
  const raging = live(c.active).some(a => a.id === RAGE), modes = rageModes(feats);
  feats.forEach(f => {
    const own = ownToggle(f), mode = isRageMode(f), swap = mode && /\bas an Action\b/i.test(f.text);
    let cost = f.noUse ? "Passive" : mode ? (swap ? "Action" : "Passive") : costOfText(f.text);
    if (cost === "Passive" && own) cost = "Other"; // free, but it switches something on (Reckless Attack)
    // Rolls the rules already list for this feature (Deflect Redirect) take the points themselves.
    const listed = f.noUse || !!f.actions || rolls.some(a => a.lv === f.lv && a.res === (poolCost(f.text) || {}).name);
    const res = mode && !swap ? null : listed ? resFor(f.name) : resOf(f.name, f.text);
    // Something to spend means something to press, even when it takes no action.
    const soft = cost === "Passive" && !!res && !mode && !f.noUse && (!!res.pool || c.resources[res.i].name === f.name);
    if (soft) cost = "Other";
    let block = turnBlock(c, turn, cost, false);
    if (mode && swap && !raging) block = "Picked when you Rage.";
    if (!block) block = outOf(res);
    const id = "f:" + f.from + ":" + f.name;
    add({ ...does(f.text, cost), temp: f.picks || rolls.some(a => a.temp && a.lv === f.lv) ? null : bonusTemp(f.name) || tempGain(f.text), own: !!own, soft, swapMode: swap, modes: id === RAGE || swap ? modes : [], id, name: f.name, cost, src: f.from + " " + f.lv, type: "feature", lv: f.lv, kind: cost === "Passive" ? "Trait" : "Ability",
      block, res, text: f.text, detail: { kind: f.kind, name: f.name, from: f.from }, resIdx: res ? res.i : null,
      act: spend(res) });
  });

  const tempOf = t => { if (!t) return null; const x = { times: 0, per: "", abil: "", ...t, dice: (evalDice(t.dice, c) || "").replace(/^0$/, "") }; return x.dice || x.times || x.abil ? x : null; };
  const pickText = (f, name) => { for (const p of f.picks || []) { const o = (p.options || []).find(x => x.v === name); if (o) return o.text || ""; } return leadPara(f.text, name); };
  // Data-driven rolls on a feature (`actions` in the rules: Energy Blast, Guard Breaker, Deflect redirect...).
  // { name, cost, dice: Expr, mod: "dex" or ["str", "dex"] (the better), flat: Expr, type, label, note, res: "Focus Points", save: "Dexterity", dcAbil: "wis", half: true, lv, when }
  // Instead of a roll: std: ["dash"] standard actions, strikes: n + with: "unarmed" + plus: "1d8" attacks, heal: { hd | dice, abil, over },
  // apply: ["disengage", "dodge"] both at once, fx: { t: "ac" } the roll becomes a bonus until your next turn.
  // on: 1 switches the ability on for that many rounds (next: true until your next attack). swing: true uses one attack of the Attack action.
  // of: the paragraph of the feature's text that describes it, when its name differs.
  [...((cls?.features) || []).map(f => ({ ...f, from: c.class })), ...((sub?.features) || []).map(f => ({ ...f, from: c.subclass }))]
    .filter(f => f.lv <= c.level && f.actions).forEach(f => f.actions.filter(a => (a.lv || f.lv || 1) <= c.level && evalCond(a.when, {}, c)).forEach(a => {
      const res = a.res ? resFor(a.res) : null, cost = a.cost || "Other"; // `swing`: takes the place of one attack
      let block = a.swing ? turnBlock(c, turn, "Action", true) : turnBlock(c, turn, cost, false);
      if (res && a.res !== a.name) { res.pool = c.resources[res.i].name; res.n = a.n || 1; }
      if (!block) block = outOf(res);
      const mods = [].concat(a.mod || []).map(k => ({ k, v: Math.floor((Number(abilScore(c, k) || 10) - 10) / 2) })).sort((x, y) => y.v - x.v), best = mods[0];
      const modv = (best ? best.v : 0) + (a.flat ? evalExpr(a.flat, c) : 0);
      const dice = evalDice(a.dice, c);
      const dc = a.dcAbil ? 8 + d.prof + Math.floor((Number(abilScore(c, a.dcAbil) || 10) - 10) / 2) : null;
      const note = [a.save && dc != null ? `${a.save} save DC ${dc}${a.half ? ", half on a success" : ""}` : "", best ? `includes your ${best.k.toUpperCase()} modifier` : "", a.note || ""].filter(Boolean).join(" \u00b7 ");
      add({ id: "a:" + f.from + ":" + a.name, name: a.name, cost, src: f.from + " " + (a.lv || f.lv), type: "feature", lv: a.lv || f.lv, kind: "Ability", block, res, text: a.text || pickText(f, a.of || a.name) || a.note || "",
        std: a.std || [], strikes: a.strikes ? { n: evalExpr(a.strikes, c), kind: a.with || "unarmed", plus: evalDice(a.plus, c) || "" } : null, apply: a.apply || null, fx: a.fx ? { t: a.fx.t, dice } : null, next: !!a.next, refill: false, temp: tempOf(a.temp), heal: a.heal || null, swing: !!a.swing, on: !!a.on, rounds: a.on > 0 ? a.on : 0, own: false, data: true,
        act: a.std || a.strikes || a.heal || a.apply || a.fx || !a.dice && !a.mod ? spend(res) : { a: "rollBoon", dice: dice || String(modv), mod: dice ? modv : 0, type: a.type || "", label: a.label || "Damage", note, title: a.name, res: res ? res.i : "", n: res ? res.n || 1 : 1 } });
    }));

  // Species traits
  const sp = findByName(L.species, c.species);
  const vd = variantDef(sp, L, app.campaign);
  parseSpecies(sp).traits.filter(t => t.level <= c.level).forEach(t => {
    // The trait that holds the variant menu (Giant Ancestry, Gem Origin...): show the player's pick as its own ability
    if (vd && t.name === vd.trait) {
      const picked = [].concat((c.choices || {})[`${sp.name}: ${vd.label}`] || []);
      const opts = picked.map(v => vd.options.find(o => o.v === v)).filter(o => o && o.detail && !/^Level \d/.test(o.detail));
      if (opts.length) {
        const pres = resFor(t.name);
        add({ id: "t:" + t.name, name: t.name, cost: "Passive", src: c.species, type: "feature", kind: "Trait", text: stripVariantText(t.body, vd) || t.body });
        opts.forEach(o => {
          const lead = /^([A-Z][\w' -]{2,28})\.\s+(?=\S)/.exec(o.detail);
          const name = lead ? lead[1] : o.v, text = lead ? o.detail.slice(lead[0].length) : o.detail;
          const cost = classifyText(text).kind === "active" ? costOfText(text) : "Passive";
          let block = turnBlock(c, turn, cost, false);
          if (!block && pres && cost !== "Passive" && pres.cur <= 0) block = `No uses left. Back on a ${pres.reset === "short" ? "short or long" : "long"} rest.`;
          const roll = cost === "Reaction" || cost === "Bonus" ? boonRoll(text, c) : null;
          add({ id: "t:" + t.name + ":" + name, name, cost, src: `${c.species} \u00b7 ${(/\(([^)]+)\)/.exec(o.label || "") || [])[1] || o.v}`, type: "feature", kind: cost === "Passive" ? "Trait" : "Ability", block, res: pres, text,
            act: roll ? { a: "rollBoon", ...roll, title: name, res: pres ? pres.i : "" } : pres ? { a: "useRes", i: pres.i } : null });
        });
        return;
      }
    }
    const cost = t.kind === "active" ? costOfText(t.body) : "Passive", res = resOf(t.name, t.body);
    const block = turnBlock(c, turn, cost, false) || outOf(res);
    add({ ...does(t.body, cost), id: "t:" + t.name, name: t.name, cost, src: c.species, type: "feature", kind: cost === "Passive" ? "Trait" : "Ability", block, res,
      text: t.body, act: spend(res) });
  });

  // Feats (each named paragraph is its own entry, like Hew in Great Weapon Master)
  [...new Set(c.feats || [])].forEach(name => {
    const f = findFeat(enabledFeats(L, app.campaign), name) || findFeat(L.feats, name);
    if (!f || !f.text) return;
    const paras = f.text.split(/\n{2,}/);
    let any = false;
    paras.forEach(p => {
      const m = LEAD.exec(p);
      if (!m || /^Ability Score Increase$/i.test(m[1])) return;
      any = true;
      const cost = costOfText(p), res = resOf(m[1], p), block = turnBlock(c, turn, cost, false) || outOf(res);
      add({ ...does(p.slice(m[0].length), cost), id: "ft:" + name + ":" + m[1], name: m[1], cost, src: name, type: "feature", kind: cost === "Passive" ? "Trait" : "Ability", block, res,
        text: p.slice(m[0].length), act: spend(res) });
    });
    if (!any) {
      const cost = costOfText(f.text);
      add({ id: "ft:" + name, name, cost, src: "Feat", type: "feature", kind: cost === "Passive" ? "Trait" : "Ability", block: turnBlock(c, turn, cost, false),
        detail: { kind: "feat", name } });
    }
  });
  return out;
}

