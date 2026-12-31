// The Studio screen: full window, laptop and desktop only. Two views. The project list: every saved and new monster, by
// folder. The editor: the stat block in the middle, a rail of tools on the left that opens one panel, the selected part on
// the right, the CR strip below. A new tool is one row in TOOLS and one case in panelBody. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as p from "./studioparts.js";
import { bench, inspector, versions } from "./studiobench.js";
import * as mk from "./studiomake.js";

// [id, label, icon, needs an open monster]
export const TOOLS = [["open", "Open", ICONS.book, false], ["new", "New", ICONS.plus, false], ["merge", "Merge", ICONS.swap, false],
  ["weapons", "Weapons", ICONS.sword, true], ["armor", "Armor", ICONS.shield, true], ["traits", "Traits", ICONS.scroll, true], ["versions", "Versions", ICONS.list, true]];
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
  if (g.tool === "versions") return m ? versions(g, m) : "";
  return p.shelf(app, s);
}
function strip(g, m, mix) {
  const merge = g.tool === "merge", mon = merge ? mix && mix.all : m, base = !merge && g.base ? JSON.parse(g.base) : null;
  if (!mon) return "";
  const reads = p.reads(mon, base);
  if (!g.crOpen) return `<section class="sw-track sw-mini" aria-label="Challenge Rating"><div class="sw-reads"><span class="sw-cr">CR <b data-fl="cr">${esc(mon.cr)}</b></span>${reads}<button class="btn sm sw-scale" data-a="swScale">Change CR</button></div></section>`;
  const marks = merge ? [[mix.a.cr, "A", "a"], [mix.b.cr, "B", "b"]] : base ? [[base.cr, "Start", "a"]] : [];
  return `<div class="sw-crbox">${p.track(merge ? "merge" : "edit", mon.cr, reads, marks)}<button class="btn sm sw-scale" data-a="swScale">Close</button></div>`;
}
function editor(app, s, g, m) {
  const tool = TOOLS.find(t => t[0] === g.tool && (!t[3] || m)), merge = g.tool === "merge", mix = merge ? p.mixed(app, s) : null;
  const mid = merge ? mk.mergeBench(g, mix) : m ? bench(app, s, g, m) : `<div class="sw-empty">${g.tool === "new" ? "Make a monster" : "Choose a monster"}</div>`;
  const side = !merge && m && g.pick && !g.ab ? inspector(app, s, g, m) : "";
  const acts = !merge && m ? `<button class="btn sm" data-a="swCompare" aria-pressed="${g.ab}" title="Compare (C)">Before</button>
      <button class="btn sm" data-a="swUndo" title="Undo (Ctrl+Z)"${g.undo.length ? "" : " disabled"}>Undo</button><button class="btn sm" data-a="swRedo" title="Redo (Ctrl+Y)"${g.redo.length ? "" : " disabled"}>Redo</button>
      <button class="btn sm" data-a="swCopy">Copy</button>${p.unsaved(s, m) || m.peek ? `<button class="btn sm pri" data-a="swSave" title="Save (Ctrl+S)">Save</button>` : `<span class="st-now">Saved</span>`}` : "";
  const rail = TOOLS.filter(t => !t[3] || (m && !merge)).map(([id, label, icon]) => `<button data-a="swTool" data-v="${id}" aria-pressed="${g.tool === id}">${icon}<span>${label}</span></button>`).join("")
    + (m && !merge ? `<button data-a="swDetails" aria-pressed="${g.pick === "name"}">${ICONS.edit}<span>Details</span></button>` : "");
  return `<div class="st sw sw-lap"><div class="sw-bar" role="toolbar" aria-label="Studio">${exit}<button class="btn sm" data-a="swHome">All projects</button><span class="sw-title">${!merge && m ? esc(m.name) : merge ? "Merge" : ""}</span>${acts}</div>
    <div class="sw-body"><nav class="sw-rail" aria-label="Tools">${rail}</nav>
    <aside class="sw-shelf" data-keep="${esc(g.tool)}" aria-label="Tool"${tool ? "" : " hidden"}>${tool ? `<div class="sw-ih"><h2>${tool[1]}</h2><button class="iconbtn" data-a="swTool" data-v="${tool[0]}" aria-label="Close ${tool[1]}">${ICONS.close}</button></div>${panelBody(app, s, g, m, mix)}` : ""}</aside>
    <section class="sw-bench" data-keep="${esc(g.sel)}"${merge ? "" : ' data-drop="monster"'} aria-label="Stat block">${mid}</section>
    <aside class="sw-insp" data-keep="${esc(g.pick)}" aria-label="Selected part"${side ? "" : " hidden"}>${side ? `<button class="iconbtn sw-x" data-a="swUnpick" aria-label="Close">${ICONS.close}</button>${side}` : ""}</aside></div>
    ${strip(g, m, mix)}</div>`;
}
export function laptopStudio(app, s, g, m) { return !g.sel && !g.tool ? home(app, s, g) : editor(app, s, g, m); }
