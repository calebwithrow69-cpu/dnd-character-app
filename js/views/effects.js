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
import { statFx, fxLabel, fxSigned } from "../statfx.js";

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
    <div class="field"><label for="fx-n">Lower score by</label><input class="f num" id="fx-n" type="number" inputmode="numeric" min="1" max="20" value="1"></div>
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
import { conditionRows, exhaustionRows, numberRow } from "../effectrows.js";
import { fxIcon } from "../ui.js";
const ARROW = {
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v13M6 13l6 6 6-6"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>',
  flat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>'
};
const DIRWORD = { down: "Penalty", up: "Bonus", flat: "Note" };
export function effectInfo(c, kind, id) {
  if (kind === "cond") { if (!(c.conditions || []).includes(id)) return null; const r = conditionRows(id);
    return { name: id, icon: conditionIcon(id), type: "Condition", ...r, gloss: "condition:" + id }; }
  if (kind === "exh") { if (!(c.exhaustion > 0)) return null; const r = exhaustionRows(c.exhaustion);
    return { name: "Exhaustion " + c.exhaustion, icon: conditionIcon("Exhaustion"), type: "Condition", ...r, gloss: "condition:Exhaustion", step: true }; }
  if (kind === "active") { const a = (c.active || []).find(x => x.id === id); if (!a) return null;
    return { name: a.name, icon: fxIcon("active"), type: "Active ability", rows: [], more: true, src: a.src, timer: a, tile: a.id }; }
  if (kind === "conc") { if (!c.concentration) return null;
    return { name: c.concentration, icon: fxIcon("conc"), type: "Concentrating", rows: [{ dir: "flat", term: "Concentrating", scope: "on " + c.concentration, applied: false, tip: "Ends if you cast another Concentration spell, are Incapacitated, or fail a Constitution save after taking damage." }], more: true, gloss: "spell:" + c.concentration }; }
  if (kind === "spellfx") { const x = (c.spellfx || []).find(y => y.id === id); if (!x) return null;
    const rows = x.effects.filter(e => typeof e.v === "number").map(e => numberRow(e.v, tLabel(e.t)));
    return { name: x.name, icon: fxIcon("spell"), type: "Spell effect", rows, more: rows.length < x.effects.length || !!x.conc, timer: x, gloss: "spell:" + x.name.replace(/ \(level \d+\)$/, "") }; }
  if (kind === "dying") { if (!(c.hp.cur <= 0)) return null;
    return { name: c.deathSaves.fail >= 3 ? "Dead" : c.deathSaves.success >= 3 ? "Stable" : "Dying", icon: conditionIcon("Unconscious"), type: "Death saves", rows: [{ dir: "down", term: "0 HP", scope: "unconscious", applied: false, tip: "You fall Unconscious. Each turn you make a death save." }], more: true, gloss: "Death Saving Throw", noRemove: true }; }
  if (kind === "custom") { const x = (c.custom || []).find(y => y.id === id); if (!x) return null;
    return { name: x.label, icon: fxIcon("custom"), type: x.kind === "drain" ? "Drain" : "Custom bonus", rows: [numberRow(x.v, tLabel(x.t))], more: false }; }
  return null;
}
const rowHtml = r => `<details class="fxrow ${r.dir}"><summary title="${esc(r.tip)}"><span class="fxarr" aria-label="${DIRWORD[r.dir]}">${ARROW[r.dir]}</span><b class="fxterm">${esc(r.term)}</b><span class="fxscope">${esc(r.scope)}</span>${r.applied ? `<i class="fxon" title="Applied to your sheet">On sheet</i>` : ""}</summary><p>${esc(r.tip)}</p></details>`;
export function renderEffectDetail(app, c) {
  const m = app.modal, e = effectInfo(c, m.kind, m.id);
  if (!e) return modalShell("Effect", `<p class="sub2">No longer active.</p>`, `<button class="btn" data-a="closeModal">Close</button>`);
  const t = e.timer, when = t && t.left >= 0 ? leftLabel(t.left) + " left" : t && t.rounds ? "Lasts " + t.rounds + " rounds" : "";
  const readMore = e.gloss ? `<button class="fxrow flat more" data-term="${esc(e.gloss)}"><span class="fxarr">${ARROW.flat}</span><b class="fxterm">${e.rows.length ? "Other effects" : "Effects"}</b><span class="fxscope">Read more</span></button>`
    : e.tile ? `<button class="fxrow flat more" data-a="openTile" data-id="${esc(e.tile)}"><span class="fxarr">${ARROW.flat}</span><b class="fxterm">Effects</b><span class="fxscope">Read more</span></button>` : "";
  const body = `<p class="fxmeta"><span>${esc(e.type)}</span>${e.src ? `<span>${esc(e.src)}</span>` : ""}${when ? `<span class="fxwhen">${esc(when)}</span>` : ""}</p>
    <div class="fxlegend"><span class="down">${ARROW.down}Penalty</span><span class="up">${ARROW.up}Bonus</span><span class="flat">${ARROW.flat}Note</span></div>
    <div class="fxtable">${e.rows.map(rowHtml).join("")}${e.more ? readMore : ""}</div>
    ${e.gloss ? `<button class="btn" data-term="${esc(e.gloss)}">Full rules text</button>` : e.tile ? `<button class="btn" data-a="openTile" data-id="${esc(e.tile)}">Full rules text</button>` : ""}`;
  const foot = `<button class="btn" data-a="closeModal">Close</button>${e.step ? `<button class="btn" data-a="exhStep" data-n="-1">Lower by 1</button>` : ""}${e.noRemove ? "" : `<button class="btn danger" data-a="effectDrop" data-kind="${esc(m.kind)}" data-id="${esc(m.id)}" data-name="${esc(e.name)}">Remove</button>`}`;
  return modalShell(e.name, body, foot, "fxdetail");
}

// Why one number is raised or lowered: every temporary effect acting on it and what it adds.
export function renderStatFx(app, c) {
  const m = app.modal || {}, key = m.k, o = statFx(c)[key];
  if (!o) return modalShell(fxLabel(key || ""), `<p class="sub2">No temporary effects.</p>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
  const rows = o.parts.map(p => `<div class="rowline"><span class="nm"><span class="fxa ${p.v > 0 ? "up" : "down"}" aria-hidden="true">${p.v > 0 ? "\u25B2" : "\u25BC"}</span> ${esc(p.src)}</span><b class="${p.v > 0 ? "fxc-up" : "fxc-down"}">${esc(fxSigned(p.v, key))}</b></div>`).join("");
  return modalShell(fxLabel(key), `<div class="bd">${rows}</div><div class="rowline"><span class="nm">Total</span><b class="${o.net > 0 ? "fxc-up" : "fxc-down"}">${esc(fxSigned(o.net, key))}</b></div>`,
    `<button class="btn" data-a="openConditions">Active effects</button><button class="btn pri" data-a="closeModal">Done</button>`);
}
