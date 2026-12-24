// The cast window: rules text, the slot to use, what the spell will ask you to roll, then Cancel or go.
// Nothing is spent here; the slot and the action are spent when the first die is rolled (or at once for a spell
// with no dice), so Cancel anywhere before that leaves everything as it was.
import { esc, formatText } from "../ui.js";
import { findByName } from "../data.js";
import { analyzeSpell, castRoll, rollText, plural } from "../spells.js";
import { slotRows, deriveCharacter, fmtMod } from "../rules.js";
import { spellIcon } from "./spellicon.js";
import { componentNote } from "../spellinfo.js";
import { untrainedArmor } from "../gear.js";
import { canRitual } from "../prepsrule.js";

const ORD = ["Cantrip", "1st level", "2nd level", "3rd level", "4th level", "5th level", "6th level", "7th level", "8th level", "9th level"];

// Slots that can cast this spell, with how many are left.
export function castSlots(c, sp) {
  return slotRows(c.class, c.level).filter(r => r.level >= (sp.level || 1))
    .map(r => ({ level: r.level, pact: !!r.pact, left: r.max - ((c.spellcasting.slotsUsed || [])[r.level - 1] || 0) }));
}
// The slot level the window opens on: the lowest with a slot left, 0 for a cantrip or a character without slots.
export function castDefault(c, sp) {
  if (!sp || !sp.level) return 0;
  const s = castSlots(c, sp);
  const open = s.find(x => x.left > 0);
  return open ? open.level : s.length ? sp.level : 0;
}

// What the spell asks you to roll, in order. Pure, so it can be tested.
export function castSteps(sp, info, si, c, lvl) {
  const out = [], slotLevel = lvl > 0 ? lvl : sp.level;
  if (info.attack) out.push({ t: "atk", k: "Attack roll", v: si ? fmtMod(si.attackBonus) : "?", s: info.attack });
  if (info.save) out.push({ t: "save", k: `${info.save} save`, v: si ? `DC ${si.dc}` : "DC ?", s: "The target rolls" });
  const r = castRoll(info, { charLevel: c.level, slotLevel, spellLevel: sp.level }, si ? si.mod : 0);
  if (r) {
    if (r.split && out[0]) out[0].s = `${plural(r)}, one roll each`;
    out.push({ t: r.heal ? "heal" : "dmg", k: r.heal ? "Healing" : r.split ? `Damage per ${r.word}` : "Damage", v: rollText(r), s: r.heal ? "" : [[r.type, ...r.more.map(x => x.type)].filter(Boolean).join(" and "), r.each ? `${plural(r)}, ${r.each} each` : ""].filter(Boolean).join(", ") });
    if (info.save && info.damage) out.push({ t: "half", k: "Target saves", v: info.half ? "Half" : "None", s: info.half ? "Half damage" : "No damage" });
  }
  return out;
}
export function castLabel(info) {
  return info.attack ? "Roll attack" : info.damage ? "Roll damage" : info.heal ? "Roll healing" : "Cast";
}

export function renderCastFlow(app, c, m) {
  const sp = findByName(app.library.spells, m.name);
  if (!sp) return "";
  const d = deriveCharacter(c), si = d.castInfo, info = analyzeSpell(sp), lvl = m.lvl == null ? castDefault(c, sp) : m.lvl;
  const slots = sp.level > 0 ? castSlots(c, sp) : [];
  const chip = (l, v, sub, on, dis, tag) => `<button type="button" class="cfs" data-a="castPick" data-lvl="${l}" aria-pressed="${on}" ${dis ? "disabled" : ""}><b>${v}</b><span>${esc(sub)}</span>${tag ? `<em>${tag}</em>` : ""}</button>`;
  const picker = sp.level > 0 ? `<div class="cfslots" role="group" aria-label="Spell slot">
      ${slots.map(s => chip(s.level, s.pact ? "Pact" : "Level " + s.level, s.left + " left", lvl === s.level, s.left <= 0, s.level > sp.level ? "Upcast" : "")).join("")}
      ${chip(0, "No slot", "Free cast", lvl === 0, false, "")}
      ${sp.ritual && canRitual(c, sp.name) ? chip(-1, "Ritual", "+10 minutes", lvl === -1, false, "") : ""}
    </div>` : "";
  const steps = castSteps(sp, info, si, c, lvl);
  const tiles = steps.length ? `<div class="cfsteps" role="list">${steps.map((s, i) => `<div class="cfst ${s.t}" role="listitem"><small>${i + 1}</small><span>${esc(s.k)}</span><b>${esc(s.v)}</b>${s.s ? `<em>${esc(s.s)}</em>` : ""}</div>`).join("")}</div>`
    : `<p class="cfnone">No dice to roll</p>`;
  const compNote = componentNote(sp, c.class);
  const hampered = untrainedArmor(c), slotUsed = lvl > 0 && app.turn && app.turn.once && app.turn.once.slotSpell && app.turn.once.slotSpell !== sp.name ? app.turn.once.slotSpell : "";
  const warn = sp.conc && c.concentration && c.concentration !== sp.name ? `<p class="cfwarn">Ends your concentration on ${esc(c.concentration)}</p>` : "";
  const left = lvl > 0 ? ((slots.find(s => s.level === lvl) || {}).left || 0) : 1;
  const facts = [["Time", sp.time], ["Range", sp.range], ["Duration", (sp.conc ? "Concentration, " : "") + sp.dur], ["Components", sp.comp]].filter(x => x[1]);
  const body = `<div class="cfhead">${spellIcon(sp, "big")}<div><h3>${esc(sp.name)}</h3><p class="sub2">${esc(ORD[sp.level] || "")} \u00b7 ${esc(sp.school || "")}${sp.ritual ? " \u00b7 Ritual" : ""}</p></div></div>
    <dl class="cffacts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    <div class="cftext">${formatText(sp.text)}</div>
    ${picker}${warn}${hampered.length ? `<p class="cfwarn">Untrained in ${esc(hampered.join(", "))}: no spellcasting</p>` : ""}${slotUsed ? `<p class="cfwarn">Already used a slot on ${esc(slotUsed)} this turn</p>` : ""}${compNote ? `<p class="cfwarn ${compNote.kind === "free" ? "cfok" : ""}">${esc(compNote.text)}</p>` : ""}
    <h4 class="cfh">What happens</h4>${tiles}`;
  const foot = `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="castWith" data-lvl="${lvl}" ${left <= 0 ? "disabled" : ""}>${castLabel(info)}</button>`;
  return { title: "Cast " + sp.name, body, foot };
}
