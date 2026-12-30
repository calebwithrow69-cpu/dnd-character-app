// Studio on a laptop (1100 px and wider): enemy list, editor and live stat block side by side. With no enemy open,
// the maker form takes the editor's place. ASCII only.
import { esc } from "../ui.js";
import * as p from "./studioparts.js";

export function laptopStudio(app, s, g, m) {
  const rail = `<div class="st-rail">${p.lists(s, g, false) || `<div class="empty"><h3>No enemies yet</h3></div>`}</div>`;
  if (!m) return `<div class="bst st st-lap">${rail}<div class="st-work${g.enter === "close" ? " st-fade" : ""}">${p.maker(app, g)}</div></div>`;
  const moved = g.enter === "open" ? " st-slide" : "";
  return `<div class="bst st st-lap st-open">${rail}
    <div class="st-work${moved}"><div class="st-tools" role="toolbar" aria-label="Enemy">${p.backBtn}<span class="st-gap"></span>${p.undoRedo(g)}${p.fileActs(g, m)}</div>${p.editor(app, s, g, m)}</div>
    <aside class="st-view${moved}" data-keep="${esc(m.id)}" aria-label="Stat block">${p.preview(app, s, g, m)}</aside></div>`;
}
