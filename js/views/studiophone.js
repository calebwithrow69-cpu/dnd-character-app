// Studio on a phone and on a narrow tablet. The stat block fills the screen. A strip of tools stays at the bottom, and each
// tool opens a tray above it, so the stat block stays in view. Cards and parts are tapped, not dragged. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as p from "./studioparts.js";
import { bench, inspector } from "./studiobench.js";
import * as mk from "./studiomake.js";
import { modeSeg, history, saveAct, compare, copyAct } from "./studiolaptop.js";

const tool = (g, id, label, icon) => `<button data-a="swTray" data-v="${id}" aria-pressed="${g.tray === id}">${icon}<span>${label}</span></button>`;
const dock = (g, tools, tray) => `<div class="sw-dock">${tray ? `<div class="sw-tray" data-keep="${esc(g.tray + g.pick)}">${tray}</div>` : ""}<div class="sw-strip" role="toolbar" aria-label="Tools">${tools.map(t => tool(g, ...t)).join("")}</div></div>`;

export function phoneStudio(app, s, g, m) {
  const wrap = (body, foot = "") => `<div class="st sw sw-ph${foot ? " docked" : ""}">${modeSeg(g)}${body}${foot}</div>`;
  if (g.mode === "make") return wrap(`${mk.makeTrack(g)}<section class="sw-panel sw-shelf across" aria-label="Species">${p.shelf(app, s)}</section>${mk.makeBench(app, s, g)}<section class="sw-panel">${mk.makePanel(app, g)}</section>`);
  if (g.mode === "merge") {
    const mix = p.mixed(app, s), shelf = p.SHELVES.slice(0, 2).map(([id, l, i]) => [id, l, i]);
    const tray = g.tray === "cr" ? mk.mergeTrack(g, mix) : g.tray === "insp" ? mk.mergePanel(g, mix) : g.tray ? p.shelf(app, s, false) : "";
    return wrap(mk.mergeBench(app, s, g, mix), dock(g, [...shelf, ["cr", "CR", ICONS.stats], ["insp", "Create", ICONS.check]], tray));
  }
  if (!m) return wrap(`<section class="sw-panel sw-shelf tall" aria-label="Shelf">${p.shelf(app, s)}</section>`);
  const base = g.base ? JSON.parse(g.base) : null;
  const tray = g.tray === "cr" ? p.track("edit", m.cr, p.reads(m, base), base ? [[base.cr, "Start", "a"]] : []) : g.tray === "insp" ? (g.pick ? "" : `<div class="sw-row">${compare(g)}${copyAct}</div>`) + inspector(app, s, g, m) : g.tray ? p.shelf(app, s, false) : "";
  return wrap(`<div class="sw-bar" role="toolbar" aria-label="Monster"><button class="btn sm ghost" data-a="swClose">${ICONS.back}Go back</button>${history(g)}${saveAct(g, m)}</div>
    <div class="sw-bench">${bench(app, s, g, m)}</div>`,
    dock(g, [["cr", "CR", ICONS.stats], ["insp", "Details", ICONS.edit], ...p.SHELVES.slice(2).map(([id, l, i]) => [id, l, i])], tray));
}
