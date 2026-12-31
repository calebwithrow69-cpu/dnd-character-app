// Studio work in progress, kept on this device so a reload loses nothing. One entry for every campaign, apart from the
// monster list and the campaign saves, so an unsaved monster never gets into play. Writes wait a moment and are flushed when the page closes.
// The tab also remembers that Studio was open (sessionStorage): a reload goes back there, a new visit does not. ASCII only.
import { cleanMon, readIndex } from "./dmmode.js";

const KEY = "dnd-studio-work-v1", OPEN = "dnd-studio-open";
const read = key => { try { const o = JSON.parse(localStorage.getItem(key)); return o && o.v === 1 ? o : null; } catch (e) { return null; } };
// Before 0.5.4 each campaign kept its own unsaved work under KEY#<campaign>. Gather it, then drop those entries.
function gather() {
  const old = readIndex().list.map(c => [`${KEY}#${c.id}`, read(`${KEY}#${c.id}`)]).filter(x => x[1]); if (!old.length) return null;
  const all = { v: 1, out: [], hist: {} };
  old.forEach(([, o]) => { (o.out || []).forEach(m => { if (m && !all.out.some(x => x.id === m.id)) all.out.push(m); }); Object.assign(all.hist, o.hist || {}); });
  localStorage.setItem(KEY, JSON.stringify(all)); old.forEach(([k]) => localStorage.removeItem(k));
  return all;
}
const session = () => { try { return typeof sessionStorage !== "undefined" ? sessionStorage : null; } catch (e) { return null; } };

// Put kept work into a fresh Studio state.
export function restore(g) {
  try {
    const o = read(KEY) || gather(); if (!o) return g;
    g.out = (o.out || []).map(cleanMon).filter(Boolean);
    g.hist = o.hist || {};
    if (!session()?.getItem(OPEN)) return g;
    const has = id => g.out.some(m => m.id === id);
    ["view", "from", "sel", "tool", "base", "mode", "mx", "find", "visit", "undo", "redo"].forEach(k => { if (o[k] !== undefined) g[k] = o[k]; });
    if (g.sel && !has(g.sel)) g.sel = "";
  } catch (e) { /* a damaged entry is ignored */ }
  return g;
}

let waiting = null, timer = 0;
function write() {
  const g = waiting; waiting = null; clearTimeout(timer); if (!g) return true;
  try {
    // A book monster that was only looked at is not kept, unless it is the one open.
    const out = g.out.filter(m => !m.peek || m.id === g.sel), ids = new Set(out.map(m => m.id));
    const hist = Object.fromEntries(Object.entries(g.hist).filter(([id]) => ids.has(id)));
    if (!out.length && !g.view) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ v: 1, out, hist, view: g.view, from: g.from, sel: g.sel, tool: g.tool, base: g.base, mode: g.mode, mx: g.mx, find: g.find, visit: g.visit, undo: g.undo.slice(-20), redo: g.redo.slice(-20) }));
    const s = session(); if (s) { if (g.view) s.setItem(OPEN, "1"); else s.removeItem(OPEN); }
    return true;
  } catch (e) { return false; }
}
export function stash(g, failed) { waiting = g; clearTimeout(timer); timer = setTimeout(() => { if (!write() && failed) failed(); }, 250); }
export const flush = () => write();
// True when this tab was in Studio before the reload.
export function resumeStudio() { try { return !!session()?.getItem(OPEN); } catch (e) { return false; } }

if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
}
