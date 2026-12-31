// Studio on a laptop (1100 px and wider): one screen with the shelf, the bench, the inspector and the CR track. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as p from "./studioparts.js";
import { bench, inspector } from "./studiobench.js";
import * as mk from "./studiomake.js";

export const MODES = [["make", "Make", ICONS.plus], ["edit", "Edit", ICONS.edit], ["merge", "Merge", ICONS.swap]];
export const modeSeg = g => `<div class="seg sw-modes" role="group" aria-label="Mode">${MODES.map(([k, l, i], n) => `<button data-a="swMode" data-v="${k}" aria-pressed="${g.mode === k}" title="${l} (${n + 1})">${i}<span>${l}</span></button>`).join("")}</div>`;
export const compare = g => `<button class="btn sm" data-a="swCompare" aria-pressed="${g.ab}" title="Compare (C)">Before</button>`;
export const copyAct = `<button class="btn sm" data-a="swCopy">Copy</button>`;
export const history = g => `<button class="btn sm" data-a="swUndo" title="Undo (Ctrl+Z)"${g.undo.length ? "" : " disabled"}>Undo</button><button class="btn sm" data-a="swRedo" title="Redo (Ctrl+Y)"${g.redo.length ? "" : " disabled"}>Redo</button>`;
export const saveAct = (g, m) => `${g.out.includes(m) ? `<button class="btn sm pri" data-a="swSave" title="Save (Ctrl+S)">Save</button>` : `<span class="st-now">Saved</span>`}`;

export function laptopStudio(app, s, g, m) {
  const mix = g.mode === "merge" ? p.mixed(app, s) : null, edit = g.mode === "edit";
  const mid = g.mode === "make" ? mk.makeBench(app, s, g) : g.mode === "merge" ? mk.mergeBench(app, s, g, mix) : m ? bench(app, s, g, m) : `<div class="sw-empty">Drop a monster</div>`;
  const side = g.mode === "make" ? mk.makePanel(app, g) : g.mode === "merge" ? mk.mergePanel(g, mix) : m ? inspector(app, s, g, m) : "";
  const foot = g.mode === "make" ? mk.makeTrack(g) : g.mode === "merge" ? mk.mergeTrack(g, mix) : p.track("edit", m ? m.cr : "-", m ? p.reads(m, g.base ? JSON.parse(g.base) : null) : "", m && g.base ? [[JSON.parse(g.base).cr, "Start", "a"]] : []);
  return `<div class="st sw sw-lap"><div class="sw-bar" role="toolbar" aria-label="Studio">${modeSeg(g)}<span class="sw-title">${edit && m ? esc(m.name) : ""}</span>
      ${edit && m ? `${compare(g)}${history(g)}${copyAct}${saveAct(g, m)}` : ""}</div>
    <aside class="sw-shelf" aria-label="Shelf">${p.shelf(app, s)}</aside>
    <section class="sw-bench" data-keep="${g.mode}:${esc(g.sel)}"${edit ? ' data-drop="monster"' : ""} aria-label="Bench">${mid}</section>
    <aside class="sw-insp" data-keep="${g.mode}:${esc(g.pick)}" aria-label="Inspector">${side}</aside>${foot}</div>`;
}
