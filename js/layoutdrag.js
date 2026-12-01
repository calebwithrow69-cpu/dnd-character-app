// Laptop layout editor behaviour: drag cards between and within the two columns, drop on Hidden to hide, arrow keys to move the focused card.
// Native drag events (mouse); the phone keeps the list editor. All changes go through the pure helpers in sheetlayout.js.
import { layoutOf, moveTo, setFull, hideBlock, nudge, fullOf } from "./sheetlayout.js";

export function layoutActions({ APP, render, savePrefs, toast }) {
  const save = (blocks, after) => {
    const l = layoutOf(APP.prefs);
    APP.prefs.sheetLayout = { preset: l.preset, blocks }; savePrefs(); render();
    if (after) focusCard(after);
  };
  return {
    leFull(el) { const l = layoutOf(APP.prefs), b = l.blocks.find(x => x.id === el.dataset.id); if (b) save(setFull(l.blocks, b.id, !fullOf(b)), b.id); },
    leHide(el) { const l = layoutOf(APP.prefs), n = hideBlock(l.blocks, el.dataset.id); if (!n) { toast("Keep one block shown"); return; } save(n); },
    leShow(el) {
      const l = layoutOf(APP.prefs), on = l.blocks.filter(b => b.on), last = on[on.length - 1];
      save(moveTo(l.blocks, el.dataset.id, last ? { after: last.id, full: false } : {}), el.dataset.id);
    }
  };
}

export function focusCard(id) { setTimeout(() => { const c = document.querySelector(`[data-le-card="${id}"]`); if (c) c.focus(); }, 30); }

export function bindLayoutEditor({ APP, render, savePrefs, toast }) {
  const clear = () => document.querySelectorAll(".le-before,.le-after,.le-over").forEach(x => x.classList.remove("le-before", "le-after", "le-over"));
  const dropAt = e => {
    const pal = e.target.closest && e.target.closest("[data-le-pal]");
    if (pal) return { hide: true, el: pal };
    const zone = e.target.closest && e.target.closest("[data-le-zone]");
    if (zone) return { opts: { after: zone.dataset.ref, ...(zone.dataset.col ? { col: zone.dataset.col, full: false } : {}) }, el: zone, cls: "le-over" };
    const card = e.target.closest && e.target.closest("[data-le-card]");
    if (!card || card.dataset.leCard === APP.ldrag) return null;
    const r = card.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2, half = !!card.dataset.col;
    return { opts: { [after ? "after" : "before"]: card.dataset.leCard, ...(half ? { col: card.dataset.col, full: false } : {}) }, el: card, cls: after ? "le-after" : "le-before" };
  };
  document.addEventListener("dragstart", e => {
    const c = e.target.closest && e.target.closest("[data-le-card]");
    if (!c) return;
    APP.ldrag = c.dataset.leCard; e.dataTransfer.setData("text/plain", APP.ldrag); e.dataTransfer.effectAllowed = "move";
    c.classList.add("le-drag");
  });
  document.addEventListener("dragover", e => {
    if (!APP.ldrag) return;
    const t = dropAt(e); clear();
    if (!t) return;
    e.preventDefault(); e.dataTransfer.dropEffect = "move"; t.el.classList.add(t.cls || "le-over");
  });
  document.addEventListener("drop", e => {
    if (!APP.ldrag) return;
    const id = APP.ldrag, t = dropAt(e); APP.ldrag = null; clear();
    if (!t) return;
    e.preventDefault();
    const l = layoutOf(APP.prefs);
    let blocks;
    if (t.hide) { blocks = hideBlock(l.blocks, id); if (!blocks) { toast("Keep one block shown"); return; } }
    else blocks = moveTo(l.blocks, id, t.opts);
    APP.prefs.sheetLayout = { preset: l.preset, blocks }; savePrefs(); render(); focusCard(id);
  });
  document.addEventListener("dragend", () => { if (APP.ldrag) { APP.ldrag = null; clear(); document.querySelectorAll(".le-drag").forEach(x => x.classList.remove("le-drag")); } });
  document.addEventListener("keydown", e => {
    const c = e.target.closest && e.target.closest("[data-le-card]");
    if (!c || e.target !== c || e.altKey || e.ctrlKey || e.metaKey) return;
    const key = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key];
    if (!key) return;
    e.preventDefault();
    const l = layoutOf(APP.prefs), id = c.dataset.leCard, next = nudge(l.blocks, id, key);
    APP.prefs.sheetLayout = { preset: l.preset, blocks: next }; savePrefs(); render(); focusCard(id);
  });
}
