// DM Studio actions and tools. dmactions.js merges the actions in. The pointer tools: drag a card or an entry, drag a number
// on the stat block, turn a dial, move a fader, drag the CR track. Each has a tap or key that does the same. A drag shows
// its result while it moves and is one Undo step. Touch uses taps for cards and entries, so a page can still scroll.
// Studio redraws by changing only what is different (morph), so parts can move from the old state to the new.
// A saved monster is changed in a working copy (g.out, same id); Save writes it back. Exit asks when something is not saved.
// ASCII only.
import * as dm from "./dmmode.js";
import * as fg from "./foegen.js";
import * as ft from "./foetools.js";
import * as rs from "./reshape.js";
import * as ver from "./monver.js";
import { bestiary } from "./views/dmmode.js";
import { renderStudio, WIDE } from "./views/studio.js";
import { studioState, picked, weaponsFor, byId, entryAt, mixed, savedOf, unsaved, unsavedList } from "./views/studioparts.js";
import { TOOLS, projectCards } from "./views/studiolaptop.js";
import { reducedMotion } from "./motion.js";

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const draftId = (k = "d") => k + "-" + Math.random().toString(36).slice(2, 10);

// Make `a` the same as `b`. Elements stay, so focus, scroll and transitions stay.
export function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  [...a.attributes].forEach(x => { if (!b.hasAttribute(x.name)) a.removeAttribute(x.name); });
  [...b.attributes].forEach(x => { if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); });
  if (a.nodeName === "svg") { if (a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; return; }
  if (a.nodeName === "TEXTAREA") { if (a.value !== b.value) a.value = b.value; return; }
  const was = [...a.childNodes], now = [...b.childNodes];
  now.forEach((n, i) => { if (was[i]) morph(was[i], n); else a.appendChild(n); });
  was.slice(now.length).forEach(n => n.remove());
  if ((a.nodeName === "INPUT" || a.nodeName === "SELECT") && a.value !== b.value) a.value = b.value;
}

export function studioActions({ APP, S, render, persist, toast, closeModal, openModal }) {
  const G = () => studioState(S()), body = m => JSON.stringify(ver.body(m));
  const on = () => APP.screen === "dmmode" && APP.dmm && APP.dmm.ui.tab === "studio" && !APP.modal;
  // A change stays in the working copy until Save.
  const keepSaved = m => { if (G().out.includes(m)) { m.changed = true; delete m.peek; } else persist(); };
  const copyOf = m => JSON.parse(JSON.stringify(m));
  // Versions and the folder are organisation, not stat block changes: a saved monster gets them at once.
  const sync = (m, key) => { const x = savedOf(S(), m.id); if (!x || x === m) return; if (m[key] === undefined) delete x[key]; else x[key] = copyOf(m[key]); persist(); };

  // ---- drawing
  // flash = parts whose text changed light up once.
  const paint = (flash = true) => {
    const root = on() && document.querySelector(".st.sw"); if (!root) { render(); return; }
    const t = document.createElement("template"); t.innerHTML = renderStudio(APP, S()); const next = t.content.firstElementChild;
    if (next.classList.contains("sw-lap") !== root.classList.contains("sw-lap")) { render(); return; }
    const texts = () => new Map([...root.querySelectorAll("[data-fl]")].map(e => [e.dataset.fl, e.textContent]));
    const before = flash ? texts() : null, keeps = [...root.querySelectorAll("[data-keep]")].map(e => [e, e.dataset.keep]);
    morph(root, next);
    keeps.forEach(([e, k]) => { if (e.dataset.keep !== k) e.scrollTop = 0; });
    if (!flash || reducedMotion() || !before.size) return;
    root.querySelectorAll("[data-fl]").forEach(e => { if (before.get(e.dataset.fl) !== e.textContent && e.animate) e.animate([{ backgroundColor: "color-mix(in srgb, var(--gold) 45%, transparent)" }, { backgroundColor: "transparent" }], { duration: 700, easing: "ease-out" }); });
  };
  // ---- one change = one Undo step
  const commit = (m, before) => {
    if (body(m) === before) return false; const g = G();
    g.undo.push(before); if (g.undo.length > 60) g.undo.shift(); g.redo = []; keepSaved(m); return true;
  };
  const change = (f, flash = true) => {
    const m = picked(S()); if (!m) return; G().ab = false;
    const before = body(m); if (f(m) === false) { paint(false); return; }
    commit(m, before); paint(flash);
  };
  const travel = (from, to) => {
    const g = G(), m = picked(S()); if (!m || !g[from].length) return;
    g[to].push(body(m)); ver.putBody(m, JSON.parse(g[from].pop())); if (g.pick.includes(":") && !g.pick.startsWith("ab") && !entryAt(m, g.pick)) g.pick = "";
    g.ab = false; keepSaved(m); paint();
  };
  // Working copies with nothing to lose go away when another monster is opened.
  const prune = id => { const s = S(), g = G(); g.out = g.out.filter(m => m.id === id || (!m.peek && (unsaved(s, m) || !savedOf(s, m.id)))); };
  const open = id => {
    const g = G(), saved = savedOf(S(), id); if (saved && !g.out.some(m => m.id === id)) g.out.push(copyOf(saved));
    prune(id);
    Object.assign(g, { mode: "edit", sel: id, pick: "", undo: [], redo: [], crHome: null, ab: false, swap: false, vname: "", vtrash: null });
    if (g.tool === "merge") g.tool = "";
    const m = picked(S()); g.base = m ? body(m) : ""; S().ui.lastCrit = false; paint(false); window.scrollTo(0, 0);
  };
  // A new monster made from another stat block. It counts as changed, so Make does not replace it.
  // peek = a copy of a book monster that was only looked at.
  const addDraft = (mon, peek = false) => { const made = { ...dm.cleanMon({ ...ver.body(mon), id: draftId() }), ...(peek ? { peek: true } : { changed: true }) }; G().out.push(made); open(made.id); return made; };
  const isMine = m => G().out.includes(m) || S().d.mons.includes(m);
  const openAny = id => { const m = byId(APP, S(), id); if (!m) return; if (isMine(m)) open(m.id); else addDraft(m, true); };
  // Write working copies into the saved list. The id stays, so the open one stays open.
  const keep = list => {
    const s = S(), more = list.filter(m => !savedOf(s, m.id)).length;
    if (s.d.mons.length + more > dm.MAX_MONS) { toast(`The limit is ${dm.MAX_MONS} saved enemies`); return 0; }
    list.forEach(m => {
      delete m.peek; delete m.changed; m.savedAt = Date.now();
      const x = dm.cleanMon(copyOf(m)), i = s.d.mons.findIndex(y => y.id === m.id);
      if (i >= 0) s.d.mons[i] = x; else s.d.mons.push(x);
      ver.putBody(m, ver.body(x));
    });
    persist(); return list.length;
  };
  const leave = () => { const g = G(), s = S(); Object.assign(g, { sel: "", pick: "", tool: "", mode: "edit" }); g.out = []; s.ui.tab = "combat"; if (APP.modal) closeModal(); render(); window.scrollTo(0, 0); };

  // ---- values that a dial, a number on the page or a key can move
  const get = (m, k) => (k === "count" ? G().count : k === "ac" || k === "hp" ? m[k] : k.startsWith("ab:") ? m.abil[+k.slice(3)] : ft.readAttack((entryAt(m, G().pick) || [])[2]?.d)[k]);
  const put = (m, k, v) => {
    if (k === "ac" || k === "hp") return fg.setNumber(m, k, v);
    if (k.startsWith("ab:")) return rs.setAbility(m, +k.slice(3), v);
    const at = entryAt(m, G().pick); if (!at) return false;
    const lim = { hit: [-5, 30], dc: [1, 35], dice: [1, 40], flat: [-5, 40] }[k] || [0, 99];
    m[at[0]] = m[at[0]].map((e, i) => (i === at[1] ? { ...e, d: ft.writeAttack(e.d, { [k]: clamp(Math.round(v), ...lim) }) } : e));
  };
  const setCount = v => { G().count = clamp(Math.round(v) || 1, 1, 12); };
  // Consecutive CR changes start from the same numbers, so going back to a CR gives the same monster.
  const crFrom = m => { const h = G().crHome, now = body(m); return h && h.after === now ? h.from : now; };
  const crTo = (m, from, cr) => { const b = JSON.parse(from); if (String(b.cr) !== String(cr) && rs.scaleTo(b, cr) === false) return false; ver.putBody(m, b); };
  const setCr = cr => { let from; change(m => { from = crFrom(m); if (crTo(m, from, cr) === false) return false; }); const m = picked(S()); if (m && from) G().crHome = { from, after: body(m) }; };
  const crList = () => dm.CRS;
  const crNow = kind => (kind === "edit" ? (picked(S()) || {}).cr : (mixed(APP, S()) || { all: {} }).all.cr);
  const crSet = (kind, cr) => { if (kind === "edit") setCr(cr); else { G().mx.cr = cr; paint(false); } };

  // ---- cards: what a tap or a drop does
  const useCard = (kind, id, at = {}) => {
    const s = S(), g = G();
    if (kind === "species") { g.template = id; paint(); return; }
    if (kind === "monster") {
      if (g.tool !== "merge") { openAny(id); return; }
      const to = at.slot || (!g.mx.a ? "a" : "b"), other = to === "a" ? "b" : "a";
      if (g.mx[other] === id) { toast("Select a different monster"); return; }
      Object.assign(g.mx, { [to]: id, cr: "", off: [], name: "" }); paint(); return;
    }
    if (kind === "weapon") {
      const w = weaponsFor(APP).find(x => x.name === id), sel = entryAt(picked(s), g.pick); if (!w) return;
      const swap = at.swap != null ? at.swap : g.swap && sel && sel[0] === "actions" && ft.isAttack(sel[2]) ? sel[1] : -1;
      change(m => { if (swap < 0 && m.actions.some(a => a.n === w.name)) { toast("This monster has that weapon"); return false; } fg.setWeapon(m, swap, w); const i = m.actions.findIndex(a => a.n === w.name); g.pick = `actions:${i}`; g.swap = false; }); return;
    }
    if (kind === "armor") { change(m => ft.wearArmor(m, id)); return; }
    const t = fg.traitLibrary(APP.library).find(x => x.n === id); if (!t) return;
    change(m => { if (!fg.addTrait(m, t)) { toast("This monster has that trait"); return false; } g.pick = `${t.sec}:${m[t.sec].length - 1}`; });
  };
  const remove = pick => change(m => {
    const at = entryAt(m, pick); if (!at) return false;
    if (at[0] === "actions" && fg.isWeapon(at[2], weaponsFor(APP))) fg.setWeapon(m, at[1], null); else m[at[0]] = m[at[0]].filter((_, i) => i !== at[1]);
    G().pick = "";
  });
  const editEntry = f => change(m => { const at = entryAt(m, G().pick); if (!at) return false; m[at[0]] = m[at[0]].map((e, i) => (i === at[1] ? { ...e, ...f(e, m) } : e)); });

  const actions = {
    // A rail button opens its panel, and closes it on a second press.
    swTool(el) {
      const g = G(), v = el.dataset.v, next = g.tool === v ? "" : v; if (!TOOLS.some(t => t[0] === v)) return;
      Object.assign(g, { tool: next, mode: next === "merge" ? "merge" : "edit", q: "", limit: 60 });
      if (next === "merge") { if (!g.mx.a && g.sel) g.mx.a = g.sel; g.pick = ""; }
      paint(false);
    },
    swShelf(el) { Object.assign(G(), { shelf: el.dataset.v, q: "", limit: 60 }); paint(false); },
    swMore() { G().limit += 60; paint(false); },
    swDetails() { const g = G(); g.pick = g.pick === "name" ? "" : "name"; g.ab = false; paint(false); },
    swUnpick() { G().pick = ""; paint(false); },
    swScale() { G().crOpen = !G().crOpen; paint(false); },
    swHome() { const g = G(); Object.assign(g, { sel: "", pick: "", tool: "", mode: "edit" }); prune(""); paint(false); },
    swFolder(el) { G().folder = el.dataset.v; paint(false); },
    swSort(el) { G().sort = el.dataset.v; paint(false); },
    // Leave Studio. Ask first when a change is not saved.
    swExit() { if (unsavedList(S()).length) openModal({ type: "swLeave" }); else leave(); },
    swSaveExit() { if (keep(unsavedList(S()))) { leave(); toast("Saved"); } },
    swDiscard() { leave(); },
    swCard(el) { useCard(el.dataset.kind, el.dataset.id); },
    swPick(el) { const g = G(), v = el.dataset.v; if (g.ab) return; g.pick = g.pick === v ? "" : v; g.swap = false; paint(false); },
    swUndo() { travel("undo", "redo"); },
    swRedo() { travel("redo", "undo"); },
    swCompare() { const g = G(); g.ab = !g.ab; paint(false); },
    swOpen(el) { openAny(el.dataset.id); },
    swSave() { const m = picked(S()); if (m && G().out.includes(m) && (unsaved(S(), m) || m.peek) && keep([m])) { paint(false); toast("Monster saved"); } },
    swSaveAll() { const s = S(), list = G().out.filter(m => !m.peek && !savedOf(s, m.id)), n = list.length && keep(list); if (n) { paint(false); toast(`${n} ${n === 1 ? "enemy" : "enemies"} saved`); } },
    swCopy() { const m = picked(S()); if (!m) return; addDraft({ ...ver.body(m), name: `${m.name.slice(0, 55)} copy` }); toast("Copy opened"); },
    swDelete(el) {
      const g = G(), d = S().d, id = el.dataset.id, i = d.mons.findIndex(m => m.id === id), draft = g.out.find(m => m.id === id); if (i < 0 && !draft) return;
      g.trash = { m: i >= 0 ? d.mons.splice(i, 1)[0] : draft, i, draft: i < 0 }; g.out = g.out.filter(m => m.id !== id);
      if (g.sel === id) Object.assign(g, { sel: "", pick: "" }); ["a", "b"].forEach(k => { if (g.mx[k] === id) g.mx[k] = ""; }); persist(); paint(false);
    },
    swUndelete() { const g = G(), t = g.trash; if (!t) return; if (t.draft) g.out.push(t.m); else S().d.mons.splice(t.i, 0, t.m); g.trash = null; persist(); paint(false); },
    // one part of the stat block
    swSize(el) { change(m => { m.size = el.dataset.v; }); },
    swDie(el) { editEntry(e => ({ d: ft.writeAttack(e.d, { die: +el.dataset.v }) })); },
    swType(el) { editEntry(e => ({ d: ft.writeAttack(e.d, { type: el.dataset.v }) })); },
    swAttack() { editEntry((e, m) => ({ d: `${ft.plainAttack(m)}${e.d ? " " + e.d : ""}` })); },
    swShield() { change(m => ft.toggleShield(m)); },
    swBrush(el) { G().brush = el.dataset.v; paint(false); },
    swPaint(el) { change(m => ft.paintDamage(m, el.dataset.v, G().brush)); },
    swSwap(el) { G().swap = !!el.dataset.v; paint(false); },
    swMove(el) { const g = G(), at = entryAt(picked(S()), g.pick); if (!at) return; const n = at[1] + (+el.dataset.v > 0 ? 2 : -1); if (n < 0) return; change(m => { g.pick = ft.moveEntry(m, g.pick, `${at[0]}:${n}`) || g.pick; }); },
    swRemove() { remove(G().pick); },
    swAdd(el) { const g = G(), sec = el.dataset.v; change(m => { m[sec] = [...(m[sec] || []), { n: "New entry", d: "" }]; g.pick = `${sec}:${m[sec].length - 1}`; }); const f = document.querySelector('[data-dmf="g-en"]'); if (f) { f.focus(); f.select(); } },
    // versions: a version needs a saved monster, so the monster is saved first
    swVerSave() { const g = G(), m = picked(S()); if (!m) return; if ((unsaved(S(), m) || m.peek) && !keep([m])) return; if (!ver.addVersion(m, g.vname)) return; g.vname = ""; sync(m, "vers"); paint(false); toast("Version saved"); },
    swVerLoad(el) { change(m => (ver.loadVersion(m, el.dataset.id) ? undefined : false)); const m = picked(S()); if (m) sync(m, "vers"); },
    swVerDelete(el) { const g = G(), m = picked(S()), t = m && ver.removeVersion(m, el.dataset.id); if (!t) return; g.vtrash = { mid: m.id, t }; sync(m, "vers"); paint(false); },
    swVerRestore() { const g = G(), m = picked(S()); if (!m || !g.vtrash || g.vtrash.mid !== m.id) return; if (!ver.restoreVersion(m, g.vtrash.t)) { toast("Delete a version first"); return; } g.vtrash = null; sync(m, "vers"); paint(false); },
    // make
    swRole(el) { G().role = el.dataset.v; paint(false); },
    swTheme(el) { G().theme = el.dataset.v; paint(false); },
    swNames() { const g = G(); g.randomNames = !g.randomNames; paint(false); },
    swBalance() { const g = G(); g.balance = !g.balance; paint(false); },
    // A new batch replaces the enemies that were not changed. Changed ones stay.
    swMake() {
      const g = G(), template = fg.templates(APP.library).find(t => t.name === g.template);
      g.out = g.out.filter(m => m.changed || savedOf(S(), m.id) || m.id === g.sel).concat(fg.makeFoes(APP.library, { ...g, template }, g.count).map(m => ({ ...m, id: draftId() })));
      paint(false); const el = document.querySelector(".sw-foes"); if (!el) return; el.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
      if (!reducedMotion()) [...el.children].forEach((c, i) => c.animate && c.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: i * 45, easing: "ease-out", fill: "backwards" }));
    },
    // merge
    swSlot() { document.getElementById("sw-q")?.focus(); },
    swMixClear(el) { Object.assign(G().mx, { [el.dataset.v]: "", cr: "", off: [], name: "" }); paint(false); },
    swMixSwap() { const x = G().mx; [x.a, x.b] = [x.b, x.a]; x.name = ""; x.off = []; paint(); },
    swMixOff(el) { if (!el.dataset.v || G().tool !== "merge") return; const x = G().mx, k = el.dataset.v; x.off = x.off.includes(k) ? x.off.filter(y => y !== k) : [...x.off, k]; paint(false); },
    swMixKeep() { const x = mixed(APP, S()); if (!x) return; G().mx = { a: "", b: "", cr: "", name: "", off: [] }; G().tool = ""; const made = addDraft(x.made); toast(`Merged at CR ${made.cr}`); },
    // From the Bestiary. A saved monster opens itself; a book one opens as a copy.
    dmStFrom(el) {
      const s = S(), id = el.dataset.id, row = bestiary(APP).find(x => x.id === id), mon = row ? row.block : byId(APP, s, id); if (!mon || mon.noAbil) return;
      if (APP.modal) closeModal(); s.ui.tab = "studio"; G().tool = "";
      if (!matchMedia(WIDE).matches) { render(); window.scrollTo(0, 0); return; }
      if (isMine(mon)) open(mon.id); else addDraft(row && !id.startsWith("m:") ? { ...mon, name: row.name, hp: row.hp, ac: row.ac } : mon);
      render(); window.scrollTo(0, 0);
    },
    // typed fields
    swField(el) {
      const g = G(), k = el.dataset.dmf.slice(2), v = String(el.value || "").trim();
      if (k.startsWith("n:")) { const key = k.slice(2), n = Number(v); if (v === "" || !Number.isFinite(n)) { paint(false); return; } if (key === "count") { setCount(n); paint(false); } else change(m => put(m, key, n)); }
      else if (k === "title" || k === "vname") { g[k] = v; paint(false); }
      else if (k === "template") { g.template = el.value; paint(false); }
      else if (k === "gcr") { g.cr = el.value; paint(false); }
      else if (k === "folder") { const m = picked(S()); if (!m) return; if (v) m.folder = v.slice(0, 24); else delete m.folder; sync(m, "folder"); paint(false); }
      else if (k === "mixname") { g.mx.name = v.slice(0, 60); paint(false); }
      else if (k === "en") { if (v) editEntry(() => ({ n: v.slice(0, 80) })); else paint(false); }
      else if (k === "ed") editEntry(() => ({ d: v.slice(0, 4000) }));
      else if (["name", "type", "align", "speed", "senses", "langs"].includes(k)) change(m => { if (!v && (k === "name" || k === "type")) return false; m[k] = v.slice(0, k === "name" ? 60 : 200); });
    }
  };

  // ------------------------------------------------------------------ pointer tools
  let job = null, skipClick = false;
  const endJob = ok => { const j = job; if (!j) return; job = null; cancelAnimationFrame(j.raf); document.documentElement.classList.remove("sw-busy"); j.end(ok); if (j.moved) { skipClick = true; setTimeout(() => { skipClick = false; }, 0); } };
  // Show value f(m) of the open monster while a tool moves. It always starts again from the numbers at the start of the drag.
  const liveJob = apply => { const m = picked(S()), before = m && body(m); return m && {
    show(v) { ver.putBody(m, JSON.parse(before)); apply(m, v); paint(false); },
    end(ok, v) { ver.putBody(m, JSON.parse(before)); if (ok && v != null) apply(m, v); if (ok) commit(m, before); paint(false); return m; } }; };
  const slide = (e, el, key) => {
    const count = key === "count", m = count ? null : picked(S()), from = get(m, key), l = count ? { show(v) { setCount(v); paint(false); }, end(ok, v) { setCount(ok && v != null ? v : from); paint(false); } } : liveJob((x, v) => put(x, key, v));
    if (!l || from == null) return null; G().ab = false;
    const px = key === "hp" ? Math.min(3, 120 / Math.max(20, from)) : key === "ac" || key.startsWith("ab:") ? 9 : 12, dial = el.dataset.dial != null; let v = null;
    return { start: 3, move(dx, dy, ev) { v = Math.round(from + (dial ? dx - dy : dx) / px * (ev.shiftKey ? 0.2 : 1)); l.show(v); }, end: ok => l.end(ok, v) };
  };
  const at01 = (el, ev) => { const r = el.getBoundingClientRect(); return r.height > r.width ? clamp(1 - (ev.clientY - r.top) / r.height, 0, 1) : clamp((ev.clientX - r.left) / r.width, 0, 0.9999); };
  const trackJob = (e, el) => {
    const kind = el.dataset.track, list = crList(kind), m = kind === "edit" ? picked(S()) : null, start = crNow(kind); if (!list.includes(String(start))) return null;
    const from = m && crFrom(m), l = m && liveJob((x, cr) => crTo(x, from, cr)); let cr = null;
    return { start: 0, move(dx, dy, ev) { const next = list[Math.floor(at01(el, ev) * list.length)]; if (next === cr) return; cr = next; if (m) l.show(cr); else crSet(kind, cr); },
      end(ok) { if (m) { l.end(ok, cr); if (ok && cr != null) G().crHome = { from, after: body(m) }; } else if (!ok) crSet(kind, start); } };
  };
  const faderJob = (e, el) => { const a = el.dataset.fader, was = G().armor[a] || 0, set = v => { G().armor[a] = v; paint(false); }; return { start: 0, move(dx, dy, ev) { set(Math.round(at01(el, ev) * 20) * 5); }, end(ok) { if (!ok) set(was); } }; };

  // Drag a card or an entry. The place under the pointer shows what a drop does.
  const cardJob = (e, el) => {
    const kind = el.dataset.drag, id = el.dataset.id, entry = el.dataset.entry; if (kind === "entry" && G().ab) return null;
    let ghost = null, target = null, bar = null, box = null;
    const clear = () => { target = null; if (bar) bar.remove(); bar = null; document.querySelectorAll(".sw-over").forEach(x => x.classList.remove("sw-over")); };
    const place = ev => {
      clear(); const under = document.elementFromPoint(ev.clientX, ev.clientY), zone = under && under.closest(`[data-drop~="${kind}"]`);
      if (kind === "entry") {
        const over = under && under.closest("[data-entry]"), root = under && under.closest(".sw-bench");
        ghost.classList.toggle("gone", !root);
        if (!root) { target = { gone: true }; return; }
        if (!over) return; const r = over.getBoundingClientRect(), after = ev.clientY > r.top + r.height / 2, [sec, i] = over.dataset.entry.split(":");
        bar = document.createElement("div"); bar.className = "sw-ins"; bar.style.cssText = `left:${r.left}px;width:${r.width}px;top:${(after ? r.bottom : r.top) - 2}px`; document.body.appendChild(bar);
        target = { to: `${sec}:${+i + (after ? 1 : 0)}` }; return;
      }
      if (!zone) return; const weapon = kind === "weapon" && under.closest("[data-entry]"), [sec, i] = weapon ? weapon.dataset.entry.split(":") : [];
      const m = picked(S()), swap = weapon && sec === "actions" && ft.isAttack(m.actions[+i]) ? +i : null;
      (swap != null ? weapon : zone).classList.add("sw-over"); target = { slot: zone.dataset.slot, swap: swap != null ? swap : kind === "weapon" ? -1 : null };
    };
    return { start: 6,
      begin() { const r = el.getBoundingClientRect(); box = [e.clientX - r.left, e.clientY - r.top]; ghost = el.cloneNode(true); ghost.removeAttribute("data-a"); ghost.className += " sw-ghost"; ghost.style.width = r.width + "px"; document.body.appendChild(ghost); document.documentElement.dataset.swdrag = kind; el.classList.add("sw-lift"); },
      move(dx, dy, ev) {
        ghost.style.transform = `translate(${ev.clientX - box[0]}px,${ev.clientY - box[1]}px)`; place(ev);
        const b = document.querySelector(".sw-bench"), r = b && b.getBoundingClientRect(); if (r && ev.clientX > r.left && ev.clientX < r.right) { if (ev.clientY < r.top + 36) b.scrollTop -= 10; else if (ev.clientY > r.bottom - 36) b.scrollTop += 10; }
      },
      end(ok) {
        const t = target; clear(); if (ghost) ghost.remove(); el.classList.remove("sw-lift"); delete document.documentElement.dataset.swdrag; if (!ok || !t || !ghost) return;
        if (kind !== "entry") useCard(kind, id, t);
        else if (t.gone) remove(entry); else if (t.to) change(m => { const to = ft.moveEntry(m, entry, t.to); if (!to) return false; G().pick = to; });
      } };
  };

  const keyStep = (el, d, end) => {
    if (el.dataset.track) { const list = crList(el.dataset.track), i = list.indexOf(String(crNow(el.dataset.track))); if (i < 0) return; crSet(el.dataset.track, list[end ? (d > 0 ? list.length - 1 : 0) : clamp(i + d, 0, list.length - 1)]); return; }
    if (el.dataset.fader) { const a = el.dataset.fader, g = G(); g.armor[a] = end ? (d > 0 ? 100 : 0) : clamp((g.armor[a] || 0) + d * 5, 0, 100); paint(false); return; }
    const k = el.dataset.dial != null ? el.dataset.dial : el.dataset.scrub; if (end) return;
    if (k === "count") { setCount(G().count + d); paint(false); } else change(m => put(m, k, get(m, k) + d));
  };

  if (typeof document !== "undefined" && !window.__swInit) {
    window.__swInit = true;
    matchMedia(WIDE).addEventListener("change", () => { if (on()) { endJob(false); render(); } });
    // Closing the tab with unsaved changes: only the browser's own warning can stop it.
    window.addEventListener("beforeunload", e => { if (APP.screen === "dmmode" && APP.dmm && APP.dmm.ui.gen && unsavedList(APP.dmm).length) { e.preventDefault(); e.returnValue = ""; } });
    document.addEventListener("pointerdown", e => {
      if (job || e.button || !on() || !e.target.closest) return;
      const el = e.target.closest("[data-dial],[data-scrub],[data-track],[data-fader],[data-drag]"); if (!el || !el.closest(".st.sw")) return;
      const d = el.dataset; if (e.pointerType === "touch" && (d.scrub != null || d.drag != null)) return;
      const j = d.track != null ? trackJob(e, el) : d.fader != null ? faderJob(e, el) : d.drag != null ? cardJob(e, el) : slide(e, el, d.dial != null ? d.dial : d.scrub); if (!j) return;
      job = { ...j, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, raf: 0 };
      if (!j.start) { job.moved = true; document.documentElement.classList.add("sw-busy"); j.move(0, 0, e); }
    });
    document.addEventListener("pointermove", e => {
      if (!job || e.pointerId !== job.id) return; const dx = e.clientX - job.x, dy = e.clientY - job.y;
      if (!job.moved) { if (Math.hypot(dx, dy) < job.start) return; job.moved = true; document.documentElement.classList.add("sw-busy"); if (job.begin) job.begin(); getSelection()?.removeAllRanges(); }
      const j = job; j.last = [dx, dy, e]; if (!j.raf) j.raf = requestAnimationFrame(() => { j.raf = 0; if (job === j) j.move(...j.last); });
    });
    document.addEventListener("pointerup", e => { if (!job || e.pointerId !== job.id) return; if (job.moved && job.last) job.move(...job.last); endJob(job.moved); });
    document.addEventListener("pointercancel", e => { if (job && e.pointerId === job.id) endJob(false); });
    window.addEventListener("blur", () => endJob(false));
    // The click that follows a drag is not a tap.
    window.addEventListener("click", e => { if (!skipClick) return; skipClick = false; e.stopPropagation(); e.preventDefault(); }, true);
    document.addEventListener("input", e => { if (!e.target || e.target.id !== "sw-hq" || !on()) return; G().hq = e.target.value; const l = document.querySelector(".sw-grid"); if (l) l.innerHTML = projectCards(S()); });
    document.addEventListener("input", e => { if (!e.target || e.target.id !== "sw-q" || !on()) return; const g = G(); g.q = e.target.value; g.limit = 60; paint(false); const l = document.querySelector(".sw-list"); if (l) l.scrollTop = l.scrollLeft = 0; });
    document.addEventListener("keydown", e => {
      if (!on() || e.altKey) return; const k = e.key, low = String(k).toLowerCase(), t = e.target, mod = e.ctrlKey || e.metaKey, g = G(), go = f => { e.preventDefault(); f(); };
      if (job) { if (k === "Escape") go(() => endJob(false)); return; }
      if (mod && low === "s") { go(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); actions.swSave(); }); return; }
      if (t.closest("input,textarea,select,[contenteditable]")) return;
      if (mod) { if (g.sel && g.mode === "edit" && (low === "z" || low === "y")) go(() => (low === "y" || e.shiftKey ? actions.swRedo() : actions.swUndo())); return; }
      const tool = t.closest("[data-track],[data-dial],[data-scrub],[data-fader]"), step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[k];
      if (tool && step) go(() => keyStep(tool, step)); else if (tool && (k === "Home" || k === "End")) go(() => keyStep(tool, k === "End" ? 1 : -1, true));
      else if (k === "/") go(() => document.getElementById("sw-q")?.focus());
      else if (k === "Escape" && (g.pick || g.tool)) go(() => { if (g.pick) g.pick = ""; else { g.tool = ""; g.mode = "edit"; } paint(false); });
      else if ((k === "Delete" || k === "Backspace") && g.mode === "edit" && entryAt(picked(S()), g.pick)) go(() => remove(g.pick));
      else if (low === "c" && g.mode === "edit" && g.sel) go(() => actions.swCompare());
    });
  }
  return actions;
}
