// Studio work in progress, kept on this device so a reload loses nothing. One entry per campaign, apart from the
// campaign save, so an unsaved monster never gets into play. Writes wait a moment and are flushed when the page closes.
// The tab also remembers that Studio was open (sessionStorage): a reload goes back there, a new visit does not. ASCII only.
import { cleanMon, activeId } from "./dmmode.js";

const KEY = "dnd-studio-work-v1", OPEN = "dnd-studio-open";
const keyFor = cid => `${KEY}#${cid}`;
const session = () => { try { return typeof sessionStorage !== "undefined" ? sessionStorage : null; } catch (e) { return null; } };

// Put kept work into a fresh Studio state.
export function restore(g) {
  try {
    g.cid = activeId();
    const o = JSON.parse(localStorage.getItem(keyFor(g.cid))); if (!o || o.v !== 1) return g;
    g.out = (o.out || []).map(cleanMon).filter(Boolean);
    g.hist = o.hist || {};
    if (session()?.getItem(OPEN) !== g.cid) return g;
    const has = id => g.out.some(m => m.id === id);
    ["view", "sel", "tool", "base", "mode", "mx", "find", "visit", "undo", "redo"].forEach(k => { if (o[k] !== undefined) g[k] = o[k]; });
    if (g.sel && !has(g.sel)) g.sel = "";
  } catch (e) { /* a damaged entry is ignored */ }
  return g;
}

let waiting = null, timer = 0;
function write() {
  const g = waiting; waiting = null; clearTimeout(timer); if (!g || !g.cid) return true;
  try {
    // A book monster that was only looked at is not kept, unless it is the one open.
    const out = g.out.filter(m => !m.peek || m.id === g.sel), ids = new Set(out.map(m => m.id));
    const hist = Object.fromEntries(Object.entries(g.hist).filter(([id]) => ids.has(id)));
    if (!out.length && !g.view) localStorage.removeItem(keyFor(g.cid));
    else localStorage.setItem(keyFor(g.cid), JSON.stringify({ v: 1, out, hist, view: g.view, sel: g.sel, tool: g.tool, base: g.base, mode: g.mode, mx: g.mx, find: g.find, visit: g.visit, undo: g.undo.slice(-20), redo: g.redo.slice(-20) }));
    const s = session(); if (s) { if (g.view) s.setItem(OPEN, g.cid); else s.removeItem(OPEN); }
    return true;
  } catch (e) { return false; }
}
export function stash(g, failed) { waiting = g; clearTimeout(timer); timer = setTimeout(() => { if (!write() && failed) failed(); }, 250); }
export const flush = () => write();
export function dropWork(cid) { if (waiting && waiting.cid === cid) waiting = null; try { localStorage.removeItem(keyFor(cid)); } catch (e) { /* ignore */ } }
// True when this tab was in Studio before the reload.
export function resumeStudio() { try { return session()?.getItem(OPEN) === activeId(); } catch (e) { return false; } }

if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
}
