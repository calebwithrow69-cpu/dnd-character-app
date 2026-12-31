// The Studio editor: full window. The stat block in the middle; on the left Details, Tools and History, with Save at the
// bottom; all the tools for a tapped part on the right; the numbers below. Every tool is in Tools. The bar on top holds
// Exit, the save state, Undo, Redo and Copy. A new tool is one row in p.TOOLS and one case in panelBody. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as p from "./studioparts.js";
import { bench, inspector, versions, changes, details } from "./studiobench.js";
import * as mk from "./studiomake.js";

// [id, label, icon, panels]. The Tools panels are opened from the grid, not from sub-tabs.
export const TABS = [["details", "Details", ICONS.edit, [["details", "Details"]]], ["tools", "Tools", ICONS.tool, [["tools", "Tools"], ["traits", "Abilities"], ["weapons", "Weapons"], ["armor", "Armor"], ["merge", "Merge"]]],
  ["history", "History", ICONS.list, [["changes", "Changes"], ["versions", "Versions"]]]];
export const tabOf = panel => TABS.find(t => t[3].some(x => x[0] === panel));
const exit = `<button class="btn sm ghost" data-a="swExit">${ICONS.back}Exit</button>`;
const subtabs = (g, list, label) => `<div class="sw-tabs sw-subtabs" role="group" aria-label="${label}">${list.map(([k, l]) => `<button data-a="swSub" data-v="${k}" aria-pressed="${g.tool === k}"><span>${l}</span></button>`).join("")}</div>`;

// ---- editor
const toolsPanel = (app, s, g) => `<input class="f sw-tq" type="search" id="sw-tq" value="${esc(g.tq)}" placeholder="Tools, abilities, gear" aria-label="Search tools" autocomplete="off"><div class="sw-tool" data-keep="tq">${p.toolResults(app, s)}</div>`;
function panelBody(app, s, g, m, mix) {
  if (g.tool === "new") return mk.makePanel(app, s, g);
  if (g.tool === "merge") return mk.mergePanel(app, s, g, mix);
  if (g.tool === "tools") return toolsPanel(app, s, g);
  if (g.tool === "changes") return changes(g, m);
  if (g.tool === "versions") return versions(g, m);
  if (g.tool === "details") return details(m);
  return p.shelf(app, s);
}
function panel(app, s, g, m, mix) {
  if (!m) return g.tool === "new" ? `<div class="sw-ih"><h2>Generate</h2></div>${mk.makePanel(app, s, g)}` : "";
  const tab = tabOf(g.tool); if (!tab) return "";
  const [id, label] = tab, inTool = id === "tools" && g.tool !== "tools", gear = g.tool === "weapons" || g.tool === "armor";
  const title = inTool ? (gear ? "Gear" : tab[3].find(x => x[0] === g.tool)[1]) : label;
  const subs = id === "history" ? subtabs(g, tab[3], label) : gear ? subtabs(g, [["weapons", "Weapons"], ["armor", "Armor"]], "Gear") : "";
  return `<div class="sw-ih">${inTool ? `<button class="iconbtn" data-a="swSub" data-v="tools" aria-label="All tools">${ICONS.back}</button>` : ""}<h2>${title}</h2><button class="iconbtn" data-a="swTool" data-v="${id}" aria-label="Close ${label}">${ICONS.close}</button></div>${subs}${panelBody(app, s, g, m, mix)}`;
}
// The numbers along the bottom. They only show.
function strip(g, m, mix) {
  const merge = g.tool === "merge" && !!mix, mon = merge ? mix.all : m, base = !merge && g.base ? JSON.parse(g.base) : null;
  return mon ? `<section class="sw-track sw-mini" aria-label="Numbers"><div class="sw-reads"><span class="sw-cr">CR <b data-fl="cr">${esc(mon.cr)}</b></span>${p.reads(mon, base)}</div></section>` : "";
}
const dirtyNow = (s, m) => !!m && (p.unsaved(s, m) || !!m.peek);
// Save sits at the foot of the rail. A dot shows that there is something to save.
function saveButtons(s, g, m) {
  const dirty = dirtyNow(s, m);
  return `<div class="sw-save${dirty ? " dirty" : ""}"><button class="sw-savebtn" data-a="swSave" title="Save (Ctrl+S)"${dirty ? "" : " disabled"}>${ICONS.download}<span>${dirty ? "Save" : "Saved"}</span></button><button class="sw-savemore" data-a="swMenu" aria-haspopup="true" aria-expanded="${g.menu}" aria-label="Save as a file">\u25be</button>
    ${g.menu ? `<div class="sw-menu" role="group" aria-label="Save as a file"><button class="btn sm ghost" data-a="swPng">Save as PNG</button><button class="btn sm ghost" data-a="swPdf">Save as PDF</button></div>` : ""}</div>`;
}
function editor(app, s, g, m) {
  const merge = !!m && g.tool === "merge", mix = merge ? p.mixed(app, s) : null, shown = panel(app, s, g, m, mix);
  const mid = mix ? mk.mergeBench(g, mix) : m ? bench(app, s, g, m) : `<div class="sw-empty">Make a monster</div>`;
  const side = !mix && m && g.pick ? inspector(app, s, g, m) : "";
  const state = m ? `<span class="sw-state${dirtyNow(s, m) ? " dirty" : ""}" role="status">${dirtyNow(s, m) ? "Unsaved changes" : "Saved"}</span>` : "";
  const acts = !mix && m ? `<button class="btn sm" data-a="swUndo" title="Undo (Ctrl+Z)"${g.undo.length ? "" : " disabled"}>Undo</button><button class="btn sm" data-a="swRedo" title="Redo (Ctrl+Y)"${g.redo.length ? "" : " disabled"}>Redo</button>
      <button class="btn sm" data-a="swCopy">Copy</button>` : "";
  const rail = m ? `${TABS.map(([id, label, icon]) => `<button class="sw-railbtn" data-a="swTool" data-v="${id}" aria-pressed="${!!tabOf(g.tool) && tabOf(g.tool)[0] === id}">${icon}<span>${label}</span></button>`).join("")}${mix ? "" : saveButtons(s, g, m)}` : "";
  return `<div class="st sw sw-lap"><div class="sw-bar" role="toolbar" aria-label="Studio">${exit}<span class="sw-title">${m ? esc(m.name) : ""}</span>${state}${acts}</div>
    <div class="sw-body"><nav class="sw-rail" aria-label="Tools"${rail ? "" : " hidden"}>${rail}</nav>
    <aside class="sw-shelf" data-keep="${esc(g.tool)}" aria-label="Tool"${shown ? "" : " hidden"}>${shown}</aside>
    <section class="sw-bench" data-keep="${esc(g.sel)}"${mix ? "" : ' data-drop="monster"'} aria-label="Stat block">${mid}</section>
    <aside class="sw-insp" data-keep="${esc(g.pick)}" aria-label="Selected part"${side ? "" : " hidden"}>${side ? `<button class="iconbtn sw-x" data-a="swUnpick" aria-label="Close">${ICONS.close}</button>${side}` : ""}</aside></div>
    ${strip(g, m, mix)}</div>`;
}
export function laptopStudio(app, s, g, m) { return editor(app, s, g, m); }
