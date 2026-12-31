// The Studio screen: full window, laptop and desktop only. Two views. The project list: every saved and new monster, by
// folder. The editor: the stat block in the middle, tabs on the left that each open one panel with its own sub-tabs, the
// tapped part on the right, the CR strip below. New and Open are only on screens with no monster. A new tool is one row in
// TABS and one case in panelBody. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as p from "./studioparts.js";
import { bench, inspector, versions, changes, details } from "./studiobench.js";
import * as mk from "./studiomake.js";

// [id, label, icon, panels]. A panel named apart from its tab shows as a sub-tab.
export const TABS = [["gear", "Gear", ICONS.sword, [["weapons", "Weapons"], ["armor", "Armor"]]], ["traits", "Traits", ICONS.scroll, [["traits", "Traits"]]],
  ["tools", "Tools", ICONS.tool, [["merge", "Merge"]]], ["history", "History", ICONS.list, [["changes", "Changes"], ["versions", "Versions"]]], ["details", "Details", ICONS.edit, [["details", "Details"]]]];
export const tabOf = panel => TABS.find(t => t[3].some(x => x[0] === panel));
// Panels for a screen with no monster open.
const LOOSE = [["new", "New"], ["open", "Open"]];
const exit = `<button class="btn sm ghost" data-a="swExit">${ICONS.back}Exit</button>`;
const when = at => (at ? new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "");
const SORTS = [["recent", "Recent"], ["name", "Name"], ["cr", "CR"]];
const crNum = c => { const [a, b] = String(c).split("/"); return b ? a / b : Number(a) || 0; };

// ---- project list
export function projectCards(s) {
  const g = p.studioState(s), q = g.hq.trim().toLowerCase();
  let list = p.projects(s).filter(m => (!g.folder || m.folder === g.folder) && (!q || `${m.name} ${m.type}`.toLowerCase().includes(q)));
  const by = { recent: (a, b) => (b.savedAt || 9e15) - (a.savedAt || 9e15), name: (a, b) => a.name.localeCompare(b.name), cr: (a, b) => crNum(a.cr) - crNum(b.cr) || a.name.localeCompare(b.name) };
  list = list.slice().sort(by[g.sort] || by.recent);
  return list.map(m => `<li class="sw-proj"><button class="sw-foe" data-a="swOpen" data-id="${esc(m.id)}"><span class="sw-ct">${esc(m.name)}</span><span class="sub2">CR ${esc(m.cr)} \u00b7 ${esc(m.size)} ${esc(m.type)}</span><span class="sub2">${[p.unsaved(s, m) ? "Not saved" : when(m.savedAt), esc(m.folder || "")].filter(Boolean).join(" \u00b7 ") || "Saved"}</span></button><button class="iconbtn" data-a="swDelete" data-id="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">${ICONS.trash}</button></li>`).join("")
    || `<li class="sub2 sw-none">${q || g.folder ? "No results." : "None yet."}</li>`;
}
function home(app, s, g) {
  const names = p.folders(s), all = p.projects(s);
  if (g.folder && !names.includes(g.folder)) g.folder = "";
  const row = (v, label, n) => `<button class="sw-folder" data-a="swFolder" data-v="${esc(v)}" aria-pressed="${g.folder === v}"><span>${esc(label)}</span><i>${n}</i></button>`;
  return `<div class="st sw sw-lap sw-home"><div class="sw-bar">${exit}<h1 class="sw-title">Studio</h1>
      <button class="btn sm" data-a="swTool" data-v="open">From the bestiary</button><button class="btn sm pri" data-a="swTool" data-v="new">New monster</button></div>
    <div class="sw-body"><nav class="sw-folders" aria-label="Folders">${row("", "All", all.length)}${names.map(n => row(n, n, all.filter(m => m.folder === n).length)).join("")}</nav>
    <section class="sw-projects" data-keep="home:${esc(g.folder)}" aria-label="Projects">
      <div class="sw-row"><input class="f" type="search" id="sw-hq" value="${esc(g.hq)}" placeholder="Search" aria-label="Search projects" autocomplete="off">
        <div class="seg" role="group" aria-label="Sort">${SORTS.map(([k, l]) => `<button data-a="swSort" data-v="${k}" aria-pressed="${g.sort === k}">${l}</button>`).join("")}</div></div>
      ${g.trash ? `<button class="btn sm" data-a="swUndelete">Undo delete</button>` : ""}
      <ul class="sw-grid">${projectCards(s)}</ul></section></div></div>`;
}

// ---- editor
function panelBody(app, s, g, m, mix) {
  if (g.tool === "new") return mk.makePanel(app, s, g);
  if (g.tool === "merge") return mk.mergePanel(app, s, g, mix);
  if (g.tool === "changes") return changes(g, m);
  if (g.tool === "versions") return versions(g, m);
  if (g.tool === "details") return details(m);
  return p.shelf(app, s);
}
function panel(app, s, g, m, mix) {
  const tab = m ? tabOf(g.tool) : null, loose = !m && LOOSE.find(x => x[0] === g.tool); if (!tab && !loose) return "";
  const id = tab ? tab[0] : loose[0], label = tab ? tab[1] : loose[1];
  const subs = tab && (tab[3].length > 1 || tab[3][0][1] !== tab[1]) ? `<div class="sw-tabs sw-subtabs" role="group" aria-label="${label}">${tab[3].map(([k, l]) => `<button data-a="swSub" data-v="${k}" aria-pressed="${g.tool === k}"><span>${l}</span></button>`).join("")}</div>` : "";
  return `<div class="sw-ih"><h2>${label}</h2><button class="iconbtn" data-a="swTool" data-v="${id}" aria-label="Close ${label}">${ICONS.close}</button></div>${subs}${panelBody(app, s, g, m, mix)}`;
}
function strip(g, m, mix) {
  const merge = g.tool === "merge" && !!mix, mon = merge ? mix.all : m, base = !merge && g.base ? JSON.parse(g.base) : null;
  if (!mon) return "";
  const reads = p.reads(mon, base);
  if (!g.crOpen) return `<section class="sw-track sw-mini" aria-label="Challenge Rating"><div class="sw-reads"><span class="sw-cr">CR <b data-fl="cr">${esc(mon.cr)}</b></span>${reads}<button class="btn sm sw-scale" data-a="swScale">Change CR</button></div></section>`;
  const marks = merge ? [[mix.a.cr, "A", "a"], [mix.b.cr, "B", "b"]] : base ? [[base.cr, "Start", "a"]] : [];
  return `<div class="sw-crbox">${p.track(merge ? "merge" : "edit", mon.cr, reads, marks)}<button class="btn sm sw-scale" data-a="swScale">Close</button></div>`;
}
function saveButtons(s, g, m) {
  const dirty = p.unsaved(s, m) || m.peek;
  return `<div class="sw-save"><button class="btn sm pri" data-a="swSave" title="Save (Ctrl+S)"${dirty ? "" : " disabled"}>${dirty ? "Save" : "Saved"}</button><button class="btn sm pri sw-more" data-a="swMenu" aria-haspopup="true" aria-expanded="${g.menu}" aria-label="Save as a file">\u25be</button>
    ${g.menu ? `<div class="sw-menu" role="group" aria-label="Save as a file"><button class="btn sm ghost" data-a="swPng">Save as PNG</button><button class="btn sm ghost" data-a="swPdf">Save as PDF</button></div>` : ""}</div>`;
}
function editor(app, s, g, m) {
  const merge = !!m && g.tool === "merge", mix = merge ? p.mixed(app, s) : null, shown = panel(app, s, g, m, mix);
  const mid = mix ? mk.mergeBench(g, mix) : m ? bench(app, s, g, m) : `<div class="sw-empty">${g.tool === "new" ? "Make a monster" : "Choose a monster"}</div>`;
  const side = !mix && m && g.pick ? inspector(app, s, g, m) : "";
  const acts = !mix && m ? `<button class="btn sm" data-a="swUndo" title="Undo (Ctrl+Z)"${g.undo.length ? "" : " disabled"}>Undo</button><button class="btn sm" data-a="swRedo" title="Redo (Ctrl+Y)"${g.redo.length ? "" : " disabled"}>Redo</button>
      <button class="btn sm" data-a="swCopy">Copy</button>${saveButtons(s, g, m)}` : "";
  const rail = m ? TABS.map(([id, label, icon]) => `<button data-a="swTool" data-v="${id}" aria-pressed="${!!tabOf(g.tool) && tabOf(g.tool)[0] === id}">${icon}<span>${label}</span></button>`).join("") : "";
  return `<div class="st sw sw-lap"><div class="sw-bar" role="toolbar" aria-label="Studio">${exit}<button class="btn sm" data-a="swHome">All projects</button><span class="sw-title">${m ? esc(m.name) : ""}</span>${acts}</div>
    <div class="sw-body"><nav class="sw-rail" aria-label="Tools"${rail ? "" : " hidden"}>${rail}</nav>
    <aside class="sw-shelf" data-keep="${esc(g.tool)}" aria-label="Tool"${shown ? "" : " hidden"}>${shown}</aside>
    <section class="sw-bench" data-keep="${esc(g.sel)}"${mix ? "" : ' data-drop="monster"'} aria-label="Stat block">${mid}</section>
    <aside class="sw-insp" data-keep="${esc(g.pick)}" aria-label="Selected part"${side ? "" : " hidden"}>${side ? `<button class="iconbtn sw-x" data-a="swUnpick" aria-label="Close">${ICONS.close}</button>${side}` : ""}</aside></div>
    ${strip(g, m, mix)}</div>`;
}
export function laptopStudio(app, s, g, m) { return !g.sel && !g.tool ? home(app, s, g) : editor(app, s, g, m); }
