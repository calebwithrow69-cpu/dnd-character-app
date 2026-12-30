// Studio on a phone and on a narrow tablet: one column. With an enemy open, a header stays on screen with its key
// numbers and a switch between Edit and Preview. ASCII only.
import { esc } from "../ui.js";
import * as p from "./studioparts.js";

export function phoneStudio(app, s, g, m) {
  if (!m) return `<div class="bst st st-ph"><div class="bst-main${g.enter === "close" ? " st-fade" : ""}">${p.maker(app, g)}${p.lists(s, g, true)}</div></div>`;
  const tab = v => `<button data-a="dmStTab" data-v="${v}" aria-pressed="${g.tab === v}">${v === "edit" ? "Edit" : "Preview"}</button>`;
  const moved = g.enter === "open" ? " st-slide" : g.enter === "tab" ? " st-fade" : "";
  return `<div class="bst st st-ph st-open">
    <div class="st-tools" role="toolbar" aria-label="Enemy">${p.backBtn}<span class="st-gap"></span>${p.fileActs(g, m)}</div>
    <div class="st-head">
      <button class="st-strip" data-a="dmStTab" data-v="preview" aria-label="Show preview"><span class="st-name">${esc(m.name)}</span><span class="st-facts">${p.facts(g, m)}</span></button>
      <div class="st-switch"><div class="seg" role="group" aria-label="View">${tab("edit")}${tab("preview")}</div>${p.undoRedo(g)}</div>
    </div>
    <div class="st-page${moved}">${g.tab === "preview" ? p.preview(app, s, g, m) : p.editor(app, s, g, m)}</div></div>`;
}
