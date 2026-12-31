// The Studio editor: full window. The stat block in the middle, tabs on the left that each open one panel with its own
// sub-tabs, the tapped part on the right, the numbers below. Every tool is in the left tabs; the bar on top holds only Exit,
// Undo, Redo, Copy and Save. A new tool is one row in TABS and one case in panelBody. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as p from "./studioparts.js";
import { bench, inspector, versions, changes, details } from "./studiobench.js";
import * as mk from "./studiomake.js";
import { CRS } from "../dmmode.js";

// [id, label, icon, panels]. A panel named apart from its tab shows as a sub-tab.
export const TABS = [["add", "Add", ICONS.plus, [["add", "Add"]]], ["gear", "Gear", ICONS.sword, [["weapons", "Weapons"], ["armor", "Armor"]]], ["traits", "Traits", ICONS.scroll, [["traits", "Traits"]]],
  ["cr", "CR", ICONS.skull, [["cr", "CR"]]], ["tools", "Tools", ICONS.tool, [["merge", "Merge"]]], ["history", "History", ICONS.list, [["changes", "Changes"], ["versions", "Versions"]]], ["details", "Details", ICONS.edit, [["details", "Details"]]]];
export const tabOf = panel => TABS.find(t => t[3].some(x => x[0] === panel));
const exit = `<button class="btn sm ghost" data-a="swExit">${ICONS.back}Exit</button>`;

// Write an entry by hand.
const addPanel = () => `<div class="sw-addlist">${p.SECTIONS.map(([sec, , one]) => `<button class="btn" data-a="swAdd" data-v="${sec}">${ICONS.plus}${one}</button>`).join("")}</div>`;
// Change CR: every number moves with it. The list position is what the slider holds.
function crPanel(g, m) {
  const base = g.base ? JSON.parse(g.base) : null, at = Math.max(0, CRS.indexOf(String(m.cr)));
  return `<div class="sw-slide sw-crset"><span class="lab">CR</span><input type="range" min="0" max="${CRS.length - 1}" step="1" value="${at}" data-sl="cr" aria-label="CR" aria-valuetext="CR ${esc(m.cr)}"><select class="f" data-dmf="g-crset" aria-label="CR number">${CRS.map(c => `<option value="${c}"${String(c) === String(m.cr) ? " selected" : ""}>${c}</option>`).join("")}</select></div>
    <div class="sw-reads sw-crreads">${p.reads(m, base)}</div>${base && String(base.cr) !== String(m.cr) ? `<p class="sw-fact">Opened at CR ${esc(base.cr)}</p>` : ""}`;
}

// ---- editor
function panelBody(app, s, g, m, mix) {
  if (g.tool === "new") return mk.makePanel(app, s, g);
  if (g.tool === "merge") return mk.mergePanel(app, s, g, mix);
  if (g.tool === "add") return addPanel();
  if (g.tool === "cr") return crPanel(g, m);
  if (g.tool === "changes") return changes(g, m);
  if (g.tool === "versions") return versions(g, m);
  if (g.tool === "details") return details(m);
  return p.shelf(app, s);
}
function panel(app, s, g, m, mix) {
  if (!m) return g.tool === "new" ? `<div class="sw-ih"><h2>Generate</h2></div>${mk.makePanel(app, s, g)}` : "";
  const tab = tabOf(g.tool); if (!tab) return "";
  const [id, label] = tab;
  const subs = tab[3].length > 1 || tab[3][0][1] !== label ? `<div class="sw-tabs sw-subtabs" role="group" aria-label="${label}">${tab[3].map(([k, l]) => `<button data-a="swSub" data-v="${k}" aria-pressed="${g.tool === k}"><span>${l}</span></button>`).join("")}</div>` : "";
  return `<div class="sw-ih"><h2>${label}</h2><button class="iconbtn" data-a="swTool" data-v="${id}" aria-label="Close ${label}">${ICONS.close}</button></div>${subs}${panelBody(app, s, g, m, mix)}`;
}
// The numbers along the bottom. They only show; CR is changed in the side panel.
function strip(g, m, mix) {
  const merge = g.tool === "merge" && !!mix, mon = merge ? mix.all : m, base = !merge && g.base ? JSON.parse(g.base) : null;
  return mon ? `<section class="sw-track sw-mini" aria-label="Numbers"><div class="sw-reads"><span class="sw-cr">CR <b data-fl="cr">${esc(mon.cr)}</b></span>${p.reads(mon, base)}</div></section>` : "";
}
function saveButtons(s, g, m) {
  const dirty = p.unsaved(s, m) || m.peek;
  return `<div class="sw-save"><button class="btn sm pri" data-a="swSave" title="Save (Ctrl+S)"${dirty ? "" : " disabled"}>${dirty ? "Save" : "Saved"}</button><button class="btn sm pri sw-more" data-a="swMenu" aria-haspopup="true" aria-expanded="${g.menu}" aria-label="Save as a file">\u25be</button>
    ${g.menu ? `<div class="sw-menu" role="group" aria-label="Save as a file"><button class="btn sm ghost" data-a="swPng">Save as PNG</button><button class="btn sm ghost" data-a="swPdf">Save as PDF</button></div>` : ""}</div>`;
}
function editor(app, s, g, m) {
  const merge = !!m && g.tool === "merge", mix = merge ? p.mixed(app, s) : null, shown = panel(app, s, g, m, mix);
  const mid = mix ? mk.mergeBench(g, mix) : m ? bench(app, s, g, m) : `<div class="sw-empty">Make a monster</div>`;
  const side = !mix && m && g.pick ? inspector(app, s, g, m) : "";
  const acts = !mix && m ? `<button class="btn sm" data-a="swUndo" title="Undo (Ctrl+Z)"${g.undo.length ? "" : " disabled"}>Undo</button><button class="btn sm" data-a="swRedo" title="Redo (Ctrl+Y)"${g.redo.length ? "" : " disabled"}>Redo</button>
      <button class="btn sm" data-a="swCopy">Copy</button>${saveButtons(s, g, m)}` : "";
  const rail = m ? TABS.map(([id, label, icon]) => `<button data-a="swTool" data-v="${id}" aria-pressed="${!!tabOf(g.tool) && tabOf(g.tool)[0] === id}">${icon}<span>${label}</span></button>`).join("") : "";
  return `<div class="st sw sw-lap"><div class="sw-bar" role="toolbar" aria-label="Studio">${exit}<span class="sw-title">${m ? esc(m.name) : ""}</span>${acts}</div>
    <div class="sw-body"><nav class="sw-rail" aria-label="Tools"${rail ? "" : " hidden"}>${rail}</nav>
    <aside class="sw-shelf" data-keep="${esc(g.tool)}" aria-label="Tool"${shown ? "" : " hidden"}>${shown}</aside>
    <section class="sw-bench" data-keep="${esc(g.sel)}"${mix ? "" : ' data-drop="monster"'} aria-label="Stat block">${mid}</section>
    <aside class="sw-insp" data-keep="${esc(g.pick)}" aria-label="Selected part"${side ? "" : " hidden"}>${side ? `<button class="iconbtn sw-x" data-a="swUnpick" aria-label="Close">${ICONS.close}</button>${side}` : ""}</aside></div>
    ${strip(g, m, mix)}</div>`;
}
export function laptopStudio(app, s, g, m) { return editor(app, s, g, m); }
