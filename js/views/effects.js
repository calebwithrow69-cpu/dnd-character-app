// Active effects: conditions, spell effects, drains and other temporary changes in one menu.
// Anything that changes a number is a `c.custom` entry ({id,t,v,label,kind}); the effects
// engine reads it, so the sheet updates and ending it puts the number back.
import { leftLabel } from "../duration.js";
import { esc, modalShell, formatText, infoRow, conditionIcon, glossaryEntry } from "../ui.js";
import { CONDITIONS, ABILITIES, ABILITY_LABEL } from "../rules.js";
import { condLine } from "../conditions.js";
import { condEffectsBlock } from "./tools.js";
import { FX_TARGETS } from "../effects.js";
import { spellsWithFx, summary } from "../spellfx.js";

export const FX_TABS = [["all", "All"], ["conditions", "Conditions"], ["spells", "Spells"], ["drains", "Drains"], ["custom", "Custom"]];

// One tap adds these. v is the default amount.
export const SPELL_FX = [
  { name: "Aid (2nd level)", t: "hp.max", v: 5, note: "Max and current HP" },
  { name: "Aid (3rd level)", t: "hp.max", v: 10, note: "Max and current HP" },
  { name: "Aid (4th level)", t: "hp.max", v: 15, note: "Max and current HP" },
  { name: "Shield of Faith", t: "ac", v: 2, note: "Concentration" },
  { name: "Shield", t: "ac", v: 5, note: "Until your next turn" },
  { name: "Longstrider", t: "speed", v: 10, note: "1 hour" }
];
const tLabel = t => { const f = FX_TARGETS.find(x => x[0] === t); if (f) return f[1]; const m = /^abil\.(\w+)$/.exec(t); return m ? ABILITY_LABEL[m[1]] + " score" : t; };
const sg = n => (n > 0 ? "+" : "") + n;
const match = (q, ...s) => !q || s.join(" ").toLowerCase().includes(q);

function condRows(app, c, q) {
  const firstLine = n => { const g = glossaryEntry(n); return g ? esc(g.text.split(/(?<=\.)\s/)[0]).slice(0, 110) : ""; };
  const rows = CONDITIONS.filter(x => match(q, x, condLine(x))).map(x => {
    const on = c.conditions.includes(x), key = "condition:" + x;
    return infoRow({ key, action: "toggleCondition", data: { name: x }, title: x, sub: condLine(x) || firstLine(x), pressed: on, open: app.info.has(key),
      detail: app.info.has(key) ? formatText(glossaryEntry(x)?.text || "") : "", badge: conditionIcon(x) });
  }).join("");
  const exh = match(q, "Exhaustion") ? `<div class="rowline"><span class="nm">${conditionIcon("Exhaustion")} <button class="term" data-term="condition:Exhaustion">Exhaustion</button></span>
    <span class="stepper"><button data-a="exhStep" data-n="-1" aria-label="Less exhaustion">\u2212</button><b>${c.exhaustion}</b><button data-a="exhStep" data-n="1" aria-label="More exhaustion">+</button></span></div>` : "";
  return rows || exh ? `<div class="condgrid">${rows}</div>${exh}` : "";
}
function activeRows(c, q) {
  const sp = (c.spellfx || []).filter(x => match(q, x.name, summary(x.effects))).map(x => `<div class="rowline"><span class="nm">${esc(x.name)} <span class="sub2">${esc(summary(x.effects))}${x.conc ? " \u00b7 Concentration" : ""}</span></span>
    <button class="btn sm" data-a="spellfxEnd" data-id="${esc(x.id)}" aria-label="End ${esc(x.name)}">End</button></div>`).join("");
  return sp + (c.custom || []).filter(x => match(q, x.label, tLabel(x.t))).map(x => `<div class="rowline"><span class="nm">${esc(x.label || "Effect")} <span class="sub2">${esc(tLabel(x.t))}</span></span><b>${sg(x.v)}</b>
    <button class="btn sm" data-a="customRemove" data-id="${esc(x.id)}" aria-label="End ${esc(x.label || "effect")}">End</button></div>`).join("");
}
function spellRows(app, q) {
  const lib = spellsWithFx(app.library);
  if (!lib.length) return SPELL_FX.map((x, i) => ({ x, i })).filter(({ x }) => match(q, x.name, x.note, tLabel(x.t))).map(({ x, i }) =>
    `<div class="rowline"><span class="nm">${esc(x.name)} <span class="sub2">${esc(tLabel(x.t))} ${sg(x.v)} \u00b7 ${esc(x.note)}</span></span><button class="btn sm" data-a="fxPreset" data-i="${i}">Apply</button></div>`).join("");
  return lib.filter(s => match(q, s.name, summary(s.effects))).map(s =>
    `<div class="rowline"><span class="nm">${esc(s.name)} <span class="sub2">${esc(summary(s.effects))}${s.conc ? " \u00b7 Concentration" : ""}</span></span><button class="btn sm" data-a="applySpellOpen" data-name="${esc(s.name)}" data-lvl="${s.level}">Apply</button></div>`).join("");
}
function drainForm(m) {
  return `<div class="grid3" style="grid-template-columns:1.2fr .8fr 1fr;gap:8px;align-items:end">
    <div class="field"><label for="fx-ab">Ability</label><select class="f" id="fx-ab">${ABILITIES.map(a => `<option value="${a}">${esc(ABILITY_LABEL[a])}</option>`).join("")}</select></div>
    <div class="field"><label for="fx-n">Lower by</label><input class="f num" id="fx-n" type="number" inputmode="numeric" min="1" max="20" value="1"></div>
    <div class="field"><label for="fx-l">Label</label><input class="f" id="fx-l" maxlength="24" placeholder="Strength Drain"></div></div>
  <div class="rowline" style="border:0"><button class="btn sm" data-a="fxRollDrain" data-d="4">Roll 1d4</button><button class="btn sm" data-a="fxRollDrain" data-d="6">Roll 1d6</button><button class="btn pri" data-a="fxDrain">Apply drain</button></div>`;
}
function customForm() {
  return `<div class="grid3" style="grid-template-columns:1.4fr .7fr 1fr;gap:8px;align-items:end">
    <div class="field"><label for="cb-t">Changes</label><select class="f" id="cb-t">${FX_TARGETS.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("")}</select></div>
    <div class="field"><label for="cb-v">By</label><input class="f num" id="cb-v" type="number" inputmode="numeric" value="1"></div>
    <div class="field"><label for="cb-l">Label</label><input class="f" id="cb-l" maxlength="24" placeholder="Why"></div></div>
  <button class="btn block" data-a="customAdd">Add effect</button>`;
}
const sec = (h, body) => body ? `<h3 class="bd-h"><span>${h}</span></h3>${body}` : "";

// The part under the search box; the search field re-draws only this.
export function fxList(app, c) {
  const q = String(app.fxQ || "").trim().toLowerCase(), tab = q ? "all" : (app.fxTab || "all");
  const show = k => tab === "all" || tab === k;
  const act = show("custom") || show("spells") || show("drains") ? activeRows(c, q) : "";
  let out = "";
  if (tab === "all") out += sec("Active", activeRows(c, q) || (q ? "" : `<p class="sub2">Nothing active.</p>`));
  if (show("conditions")) out += sec("Conditions", condRows(app, c, q));
  if (show("spells")) out += sec("Spell effects", spellRows(app, q)) + (tab !== "all" ? sec("Active", act) : "");
  if (show("drains") && !q) out += sec("Drains", drainForm()) + (tab !== "all" ? sec("Active", act) : "");
  if (show("custom") && !q) out += sec("Custom effect", customForm()) + (tab !== "all" ? sec("Active", act) : "");
  if (tab === "all" && !q) out += `<p class="sub2">Pick Spells, Drains or Custom to add one.</p>`;
  if (!out.trim() || (q && !out.includes("rowline") && !out.includes("condgrid"))) out = `<p class="sub2">No match.</p>`;
  return out + (show("conditions") ? condEffectsBlock(c) : "");
}

export function renderEffectsModal(app, c) {
  const tab = app.fxTab || "all", n = c.conditions.length + (c.exhaustion ? 1 : 0) + (c.custom || []).length;
  return modalShell(`Active effects${n ? ` (${n})` : ""}`,
    `<div class="search"><input class="f" type="search" id="fx-q" data-query="fx" placeholder="Search effects" aria-label="Search effects" value="${esc(app.fxQ || "")}"></div>
     <div class="seg fxtabs" role="group" aria-label="Effect type">${FX_TABS.map(([k, l]) => `<button data-a="fxTab" data-v="${k}" aria-pressed="${!app.fxQ && tab === k}">${l}</button>`).join("")}</div>
     <div id="fx-list">${fxList(app, c)}</div>`,
    `<button class="btn pri" data-a="closeModal">Done</button>`);
}

// One effect on the sheet bar, opened from its chip. Closing never removes; Remove asks first.
import { COND_INFO } from "../conditions.js";
export function effectInfo(c, kind, id) {
  if (kind === "cond") { if (!(c.conditions || []).includes(id)) return null; const i = COND_INFO[id] || { rolls: [], others: [] };
    return { name: id, icon: conditionIcon(id), type: "Condition", applied: i.rolls, manual: i.others, gloss: "condition:" + id }; }
  if (kind === "exh") { if (!(c.exhaustion > 0)) return null; const i = COND_INFO.Exhaustion;
    return { name: "Exhaustion " + c.exhaustion, icon: conditionIcon("Exhaustion"), type: "Condition", applied: ["-" + c.exhaustion * 2 + " on d20 Tests", "-" + c.exhaustion * 5 + " ft speed"], manual: i.others, gloss: "condition:Exhaustion", step: true }; }
  if (kind === "active") { const a = (c.active || []).find(x => x.id === id); if (!a) return null;
    return { name: a.name, icon: "", type: "Active ability", timer: a, applied: [], manual: ["You turned this on. The sheet does not apply its effects."], src: a.src, tile: a.id }; }
  if (kind === "conc") { if (!c.concentration) return null;
    return { name: c.concentration, icon: "", type: "Concentrating", applied: [], manual: ["Ends if you cast another Concentration spell, are Incapacitated, or fail a Constitution save after damage."], gloss: "spell:" + c.concentration }; }
  if (kind === "spellfx") { const x = (c.spellfx || []).find(y => y.id === id); if (!x) return null;
    return { name: x.name, icon: "", type: "Spell effect", timer: x, applied: [summary(x.effects)], manual: x.conc ? ["Concentration"] : [] }; }
  if (kind === "custom") { const x = (c.custom || []).find(y => y.id === id); if (!x) return null;
    return { name: x.label, icon: "", type: x.kind === "drain" ? "Drain" : "Custom bonus", applied: [tLabel(x.t) + " " + sg(x.v)], manual: [] }; }
  return null;
}
export function renderEffectDetail(app, c) {
  const m = app.modal, e = effectInfo(c, m.kind, m.id);
  if (!e) return modalShell("Effect", `<p class="sub2">No longer active.</p>`, `<button class="btn" data-a="closeModal">Close</button>`);
  const list = (t, a, cls) => a.length ? `<h3 class="lrh">${t}</h3><ul class="fxlist ${cls || ""}">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  const body = `<p class="sub2">${esc(e.type)}${e.src ? " \u00b7 " + esc(e.src) : ""}${e.timer && e.timer.left >= 0 ? " \u00b7 " + leftLabel(e.timer.left) + " left" : e.timer && e.timer.rounds ? " \u00b7 lasts " + e.timer.rounds + " rounds" : ""}</p>
    ${list("On your sheet", e.applied)}${list("You track", e.manual, "m")}
    ${e.gloss ? `<p><button class="linkbtn" data-term="${esc(e.gloss)}">Rules text</button></p>` : ""}${e.tile ? `<p><button class="linkbtn" data-a="openTile" data-id="${esc(e.tile)}">Ability details</button></p>` : ""}`;
  const foot = `<button class="btn" data-a="closeModal">Close</button>${e.step ? `<button class="btn" data-a="exhStep" data-n="-1">Lower by 1</button>` : ""}<button class="btn danger" data-a="effectDrop" data-kind="${esc(m.kind)}" data-id="${esc(m.id)}" data-name="${esc(e.name)}">Remove</button>`;
  return modalShell(e.name, body, foot, "fxdetail");
}
