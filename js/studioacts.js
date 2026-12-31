// DM Studio actions and tools. dmactions.js merges the actions in. The pointer tools: drag a card or an entry, drag a number
// on the stat block, move a slider or a fader, drag the CR track. Each has a tap or key that does the same. A drag shows
// its result while it moves and is one Undo step. Touch uses taps for cards and entries, so a page can still scroll.
// Studio redraws by changing only what is different (morph), so parts can move from the old state to the new.
// A saved monster is changed in a working copy (g.out, same id); Save writes it back. Exit asks when something is not saved.
// History holds the last 10 changes of each monster until Exit; a slider drag is one change. Work in progress is kept
// across a reload (js/studiostore.js).
// ASCII only.
import * as dm from "./dmmode.js";
import * as fg from "./foegen.js";
import * as ft from "./foetools.js";
import * as rs from "./reshape.js";
import * as ver from "./monver.js";
import * as sf from "./studiofields.js";
import { bestiary, dmUiDefault } from "./views/dmmode.js";
import { renderStudio, fullScreen, WIDE } from "./views/studio.js";
import { studioState, picked, weaponsFor, byId, entryAt, mixed, savedOf, unsaved, unsavedList, changeOf, viewOf, abilityText } from "./views/studioparts.js";
import { TABS, tabOf } from "./views/studiolaptop.js";
import { creationCards, loadCards, lookAt } from "./views/studionew.js";
import { findDefault, fuseNames } from "./monfind.js";
import { stash, flush } from "./studiostore.js";
import { loading, endLoading } from "./studioload.js";
import { savePng, savePdf, saveFile, readFile, printMon, textOf } from "./monexport.js";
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

export function studioActions({ APP, S, render, toast, closeModal, openModal }) {
  const G = () => studioState(S()), body = m => JSON.stringify(ver.body(m));
  const on = () => APP.screen === "dmmode" && APP.dmm && APP.dmm.ui.tab === "studio" && !APP.modal;
  // A change stays in the working copy until Save.
  const keepSaved = m => { if (G().out.includes(m)) { m.changed = true; delete m.peek; } else if (savedOf(S(), m.id)) store(dm.putMons([m])); };
  const copyOf = m => JSON.parse(JSON.stringify(m));
  // Take the new monster list from a write, or say why there is none.
  const store = list => { if (list) S().d.mons = list; else toast("Not saved. Export a backup"); return !!list; };
  // Versions and the folder are organisation, not stat block changes: a saved monster gets them at once.
  const sync = (m, key) => { const x = savedOf(S(), m.id); if (!x || x === m) return; if (m[key] === undefined) delete x[key]; else x[key] = copyOf(m[key]); store(dm.putMons([x])); };

  // ---- drawing
  // flash = parts whose text changed light up once.
  const keepWork = () => stash(G(), () => toast("Draft not kept. Save now"));
  const paint = (flash = true) => {
    keepWork();
    const root = on() && document.querySelector(".st.sw"); if (!root) { render(); return; }
    const t = document.createElement("template"); t.innerHTML = renderStudio(APP, S()); const next = t.content.firstElementChild;
    const screen = e => ["sw-lap", "sw-land", "sw-stage"].map(c => e.classList.contains(c)).join();
    if (screen(next) !== screen(root)) { render(); window.scrollTo(0, 0); return; }
    const texts = () => new Map([...root.querySelectorAll("[data-fl]")].map(e => [e.dataset.fl, e.textContent]));
    const before = flash ? texts() : null, keeps = [...root.querySelectorAll("[data-keep]")].map(e => [e, e.dataset.keep]);
    morph(root, next);
    keeps.forEach(([e, k]) => { if (e.dataset.keep !== k) e.scrollTop = 0; });
    if (!flash || reducedMotion() || !before.size) return;
    root.querySelectorAll("[data-fl]").forEach(e => { if (before.get(e.dataset.fl) !== e.textContent && e.animate) e.animate([{ backgroundColor: "color-mix(in srgb, var(--gold) 45%, transparent)" }, { backgroundColor: "transparent" }], { duration: 700, easing: "ease-out" }); });
  };
  // ---- history: what the monster was after each change. It lives in memory only.
  const seed = (m, text) => G().hist[m.id] || (G().hist[m.id] = [{ at: Date.now(), key: "open", label: "Opened", body: text }]);
  // The same thing changed again within 4 seconds (arrow keys on a slider) stays one step.
  const record = (m, before, name) => {
    const list = seed(m, before), now = body(m), last = list[list.length - 1], at = Date.now(); if (last.body === now) return;
    const join = !name && list.length > 1 && at - last.at < 4000 && last.body === before && changeOf(JSON.parse(before), JSON.parse(now))[0] === last.key;
    if (join) list.pop();
    const from = join ? list[list.length - 1].body : before; if (from === now) return;
    const [key, label] = changeOf(JSON.parse(from), JSON.parse(now)); list.push({ at, key: name ? "named" : key, label: name || label, body: now }); while (list.length > 10) list.shift();
  };
  // ---- one change = one Undo step
  const commit = (m, before, name) => {
    if (body(m) === before) return false; const g = G();
    g.undo.push(before); if (g.undo.length > 60) g.undo.shift(); g.redo = []; record(m, before, name); keepSaved(m); return true;
  };
  const change = (f, flash = true, name = "") => {
    const m = picked(S()); if (!m) return;
    const before = body(m); if (f(m) === false) { paint(false); return; }
    commit(m, before, name); paint(flash);
  };
  const travel = (from, to) => {
    const g = G(), m = picked(S()); if (!m || !g[from].length) return;
    g[to].push(body(m)); ver.putBody(m, JSON.parse(g[from].pop())); gone(m); keepSaved(m); paint();
  };
  // The open entry can disappear when the monster goes back to an older state.
  const gone = m => { const g = G(); if (g.pick.includes(":") && !g.pick.startsWith("ab") && !entryAt(m, g.pick)) g.pick = ""; };
  // Working copies with nothing to lose go away when another monster is opened.
  const prune = id => { const s = S(), g = G(); g.out = g.out.filter(m => m.id === id || (!m.peek && (unsaved(s, m) || !savedOf(s, m.id)))); };
  const open = id => {
    const g = G(), saved = savedOf(S(), id); if (saved && !g.out.some(m => m.id === id)) g.out.push(copyOf(saved));
    prune(id);
    Object.assign(g, { view: "edit", mode: "edit", sel: id, pick: "", undo: [], redo: [], crHome: null, swap: false, vname: "", vtrash: null, menu: false });
    if (!g.visit.includes(id)) g.visit.push(id);
    if (["new", "open", "merge"].includes(g.tool)) g.tool = "";
    g.showText = false;
    const m = picked(S()); g.base = m ? body(m) : ""; if (m) seed(m, g.base); S().ui.lastCrit = false; paint(false); window.scrollTo(0, 0);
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
    const made = list.map(m => { delete m.peek; delete m.changed; m.savedAt = Date.now(); return dm.cleanMon(copyOf(m)); });
    if (!store(dm.putMons(made))) return 0;
    list.forEach((m, i) => ver.putBody(m, ver.body(made[i])));
    return list.length;
  };
  // What Exit asks about: the monsters opened or made since Studio went full screen.
  const touched = () => unsavedList(S()).filter(m => G().visit.includes(m.id));
  const leave = () => {
    const g = G(); g.out = g.out.filter(m => !g.visit.includes(m.id) && !m.peek);
    g.visit.forEach(id => delete g.hist[id]);
    Object.assign(g, { view: g.from === "home" ? "kind" : "", sel: "", pick: "", tool: "", mode: "edit", menu: false, visit: [], undo: [], redo: [] });
    if (APP.modal) closeModal(); keepWork(); flush(); render(); window.scrollTo(0, 0);
  };
  // Go to another screen of Studio.
  const go = view => { G().view = view; keepWork(); render(); window.scrollTo(0, 0); };
  const library = () => (APP.library && APP.library.monsters) || [];
  const openScreen = title => loading(title, [["Reading stat block"], ["Indexing abilities", fg.traitLibrary(APP.library).length], ["Loading weapons", weaponsFor(APP).length], ["Opening editor"]]);
  const studioScreen = () => loading("Studio", [["Reading stat blocks", library().filter(m => !m.noAbil).length], ["Indexing abilities", fg.traitLibrary(APP.library).length], ["Opening your monsters", S().d.mons.length], ["Setting up workbench"]]);
  // A monster file from this or another device, opened as a new unsaved monster.
  const openFile = () => {
    const input = document.createElement("input"); input.type = "file"; input.accept = ".json,application/json";
    input.onchange = async () => {
      const file = input.files && input.files[0]; if (!file || !on()) return;
      if (file.size > 2e6) { toast("File is too large"); return; }
      const mon = readFile(await file.text()); if (!mon) { toast("Not a monster file"); return; }
      G().tool = ""; const made = addDraft(mon); if (mon.vers) made.vers = mon.vers; if (mon.folder) made.folder = String(mon.folder).slice(0, 24); keepWork(); assemble();
    };
    input.click();
  };
  // The stat block builds itself, part by part.
  const assemble = () => { if (reducedMotion()) return; document.querySelectorAll(".sw-page>*").forEach((c, i) => c.animate && c.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 80 + i * 45, easing: "ease-out", fill: "backwards" })); };
  // The blended name comes together: letters of each monster fly in from their own side.
  const fuse = () => { if (reducedMotion()) return; document.querySelectorAll(".sw-fuse span").forEach((c, i) => {
    const from = c.dataset.side === "a" ? -220 : c.dataset.side === "b" ? 220 : 0;
    if (c.animate) c.animate([{ opacity: 0, transform: `translateX(${from}px) scale(1.8)` }, { opacity: 1, transform: "none" }], { duration: 520, delay: i * 45, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }); }); };
  const BLANK = () => ({ name: "Blank monster", size: "Medium", type: "Monstrosity", align: "Unaligned", cr: "0", xp: 10, pb: 2, ac: 10, hp: 3, hpRoll: "", speed: "30 ft.", abil: [10, 10, 10, 10, 10, 10], saves: {}, skills: {}, senses: "", langs: "", traits: [], actions: [], bonus: [], reactions: [], legendary: [] });

  // ---- values that a slider, a number on the page or a key can move
  const entryNow = m => (entryAt(m, G().pick) || [])[2];
  const get = (m, k) => {
    if (k === "count") return G().count;
    if (k === "ac" || k === "hp") return m[k];
    if (k.startsWith("ab:")) return m.abil[+k.slice(3)];
    if (k.startsWith("spd:")) return sf.speedOf(m.speed, k.slice(4));
    if (k.startsWith("sense:")) return sf.senseOf(m.senses, k.slice(6));
    if (k === "tele") return sf.teleOf(m.langs);
    if (k === "init") return sf.initOf(m);
    if (k === "hd") return sf.hitDiceOf(m).n;
    if (k === "reach") return (sf.reachOf((entryNow(m) || {}).d) || {}).ft;
    return ft.readAttack((entryNow(m) || {}).d)[k];
  };
  const LIMITS = { hit: [-5, 30], dc: [1, 35], dice: [1, 40], die: [2, 1000], flat: [-5, 40], reach: [0, 1000] };
  const put = (m, k, v) => {
    v = Math.round(v); if (!Number.isFinite(v)) return false;
    if (k === "ac" || k === "hp") return fg.setNumber(m, k, v);
    if (k.startsWith("ab:")) return rs.setAbility(m, +k.slice(3), v);
    if (k.startsWith("spd:")) { m.speed = sf.writeSpeed(m.speed, k.slice(4), clamp(v, 0, 1000)); return; }
    if (k.startsWith("sense:")) { m.senses = sf.writeSense(m.senses, k.slice(6), clamp(v, 0, 1000)); return; }
    if (k === "tele") { m.langs = sf.writeTele(m.langs, clamp(v, 0, 5280)); return; }
    if (k === "init") { m.init = clamp(v, -10, 40); return; }
    if (k === "hd") { sf.setHitDice(m, v); return; }
    const at = entryAt(m, G().pick); if (!at || !LIMITS[k]) return false;
    const n = clamp(v, ...LIMITS[k]);
    m[at[0]] = m[at[0]].map((e, i) => (i === at[1] ? { ...e, d: k === "reach" ? sf.writeReach(e.d, n) : ft.writeAttack(e.d, { [k]: n }) } : e));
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
      if (g.mx.a === id) { toast("Select a different monster"); return; }
      Object.assign(g.mx, { b: id, cr: "", off: [] }); blend(); paint(); fuse(); return;
    }
    if (kind === "weapon") {
      const w = weaponsFor(APP).find(x => x.name === id), sel = entryAt(picked(s), g.pick); if (!w) return;
      const swap = at.swap != null ? at.swap : g.swap && sel && sel[0] === "actions" && ft.isAttack(sel[2]) ? sel[1] : -1;
      change(m => { if (swap < 0 && m.actions.some(a => a.n === w.name)) { toast("This monster has that weapon"); return false; } fg.setWeapon(m, swap, w); const i = m.actions.findIndex(a => a.n === w.name); g.pick = `actions:${i}`; g.swap = false; }); return;
    }
    if (kind === "armor") { change(m => ft.wearArmor(m, id)); return; }
    const t = fg.traitLibrary(APP.library).find(x => x.n === id); if (!t) return;
    change(m => { if (!fg.addTrait(m, { ...t, d: abilityText(APP, m, t) })) { toast("This monster has that ability"); return false; } g.pick = `${t.sec}:${m[t.sec].length - 1}`; });
  };
  const remove = pick => change(m => {
    const at = entryAt(m, pick); if (!at) return false;
    if (at[0] === "actions" && fg.isWeapon(at[2], weaponsFor(APP))) fg.setWeapon(m, at[1], null); else m[at[0]] = m[at[0]].filter((_, i) => i !== at[1]);
    G().pick = "";
  });
  const editEntry = f => change(m => { const at = entryAt(m, G().pick); if (!at) return false; m[at[0]] = m[at[0]].map((e, i) => (i === at[1] ? { ...e, ...f(e, m) } : e)); });

  // Show one panel. Merge starts with the open monster and keeps its name.
  const blend = () => { const g = G(), a = byId(APP, S(), g.mx.a), b = byId(APP, S(), g.mx.b); g.mx.name = a && b ? (fuseNames(a.name, b.name)[0] || { name: a.name }).name : ""; };
  const show = next => {
    const g = G(); Object.assign(g, { tool: next, mode: next === "merge" ? "merge" : "edit", q: "", tq: "", limit: 60, menu: false });
    if (next === "merge") { const m = picked(S()); g.mx = { a: g.sel, b: "", cr: "", name: "", off: [] }; g.pick = ""; }
    paint(false);
  };
  const exportAs = async make => { const m = picked(S()); G().menu = false; paint(false); if (!m) return; try { await make(m); } catch (e) { console.error(e); toast("Export failed. Try again"); } };

  const actions = {
    // A tab opens the panel last used in it, and closes on a second press.
    swTool(el) {
      const g = G(), v = el.dataset.v, tab = TABS.find(t => t[0] === v);
      if (tab && g.sel) { g.absec = ""; show(tabOf(g.tool) === tab ? "" : v === "tools" ? "tools" : g.sub[v] || tab[3][0][0]); }
    },
    swSub(el) { const tab = tabOf(el.dataset.v); if (!tab || !G().sel) return; G().sub[tab[0]] = el.dataset.v; show(el.dataset.v); },
    // A tile in Tools, or a button that leads to a tool. CR is changed in the right panel.
    swGo(el) {
      const g = G(), v = el.dataset.v; if (!v || !g.sel) return;
      if (v === "cr") { g.pick = "cr"; paint(false); return; }
      g.absec = ""; g.purpose = ""; show(v);
    },
    // "+" on the stat block: the abilities for that part, with "Write your own" above them.
    swAddTo(el) { if (!G().sel) return; Object.assign(G(), { absec: el.dataset.v, purpose: "" }); show("traits"); },
    swPurpose(el) { const g = G(); g.purpose = g.purpose === el.dataset.v ? "" : el.dataset.v; g.limit = 60; paint(false); },
    swBump(el) { const m = picked(S()), k = el.dataset.k; if (!m) return; const now = get(m, k); if (now == null) return; change(x => put(x, k, Number(now) + Number(el.dataset.d))); },
    swSkill(el) { change(m => sf.setSkill(m, el.dataset.v, Number(el.dataset.n))); },
    swSave2(el) { change(m => sf.toggleSave(m, el.dataset.v)); },
    swCond(el) { change(m => { const v = el.dataset.v, list = m.ci || [], i = list.findIndex(x => x.toLowerCase() === v.toLowerCase()); m.ci = i >= 0 ? list.filter((_, n) => n !== i) : [...list, v]; }); },
    swLang(el) { change(m => { m.langs = sf.toggleLang(m.langs, el.dataset.v); }); },
    swTag(el) { change(m => { const v = el.dataset.v, list = m.tags || [], next = list.includes(v) ? list.filter(x => x !== v) : [...list, v].slice(0, 12); if (next.length) m.tags = next; else delete m.tags; }); },
    swText() { G().showText = true; paint(false); },
    swShelf(el) { Object.assign(G(), { shelf: el.dataset.v, q: "", limit: 60 }); paint(false); },
    swMore() { G().limit += 60; paint(false); },
    swUnpick() { G().pick = ""; paint(false); },
    swFolder(el) { G().folder = el.dataset.v; paint(false); },
    swSort(el) { G().sort = el.dataset.v; paint(false); },
    // Create: full screen, one screen with the ways to start.
    swCreate() { Object.assign(G(), { visit: [], from: "" }); go("kind"); studioScreen(); },
    // Studio from the main menu, with no campaign.
    studioHome() {
      APP.dmm = { d: dm.load(), ui: { ...dmUiDefault(), tab: "studio" } }; APP.screen = "dmmode";
      Object.assign(G(), { from: "home", visit: [], menu: false }); go("kind"); if (fullScreen(S())) studioScreen();
    },
    swBack() {
      const g = G(); if (g.view === "load") { go("kind"); return; }
      const home = g.from === "home"; g.from = ""; go("");
      if (home) { flush(); APP.screen = "home"; APP.char = null; render(); window.scrollTo(0, 0); }
    },
    swOpenFile() { openFile(); },
    swNewKind(el) {
      const g = G(), v = el.dataset.v;
      if (v === "load") { g.find = findDefault(); go("load"); const q = document.getElementById("sw-fq"); if (q) q.focus(); return; }
      if (v === "gen") { Object.assign(g, { view: "edit", sel: "", pick: "", tool: "new", mode: "edit" }); go("edit"); return; }
      g.tool = "tools"; addDraft(BLANK()); assemble();
    },
    // Start a new monster from one in the list. Your own gets "copy" after its name.
    swTake(el) {
      const id = el.dataset.id, m = byId(APP, S(), id); if (!m) return;
      const own = !library().includes(m); G().tool = "";
      addDraft(own ? { ...ver.body(m), name: `${m.name.slice(0, 55)} copy` } : m); assemble();
    },
    swFindSrc(el) { Object.assign(G().find, { src: el.dataset.v, limit: 60 }); paint(false); },
    swFindDoes(el) { const f = G().find, k = el.dataset.v; f.does = f.does.includes(k) ? f.does.filter(x => x !== k) : [...f.does, k]; f.limit = 60; paint(false); },
    swFindClear() { const g = G(); g.find = { ...findDefault(), sort: g.find.sort }; paint(false); },
    swFindMore() { G().find.limit += 60; paint(false); },
    // Leave the editor. Ask first when a change is not saved.
    swExit() { if (touched().length) openModal({ type: "swLeave" }); else leave(); },
    swSaveExit() { if (keep(touched())) { leave(); toast("Saved"); } },
    swDiscard() { leave(); },
    swCard(el) { useCard(el.dataset.kind, el.dataset.id); },
    swPick(el) { const g = G(), v = el.dataset.v; g.pick = g.pick === v ? "" : v; g.swap = false; g.showText = false; paint(false);
      // A typed part is ready to type into.
      if (g.pick === "name") { const f = document.querySelector(".sw-insp input.f"); if (f) { f.focus(); f.select(); } } },
    swUndo() { travel("undo", "redo"); },
    swRedo() { travel("redo", "undo"); },
    swStep(el) {
      const g = G(), m = picked(S()), e = m && (g.hist[m.id] || [])[+el.dataset.i]; if (!e) return; const now = body(m); if (e.body === now) return;
      g.undo.push(now); g.redo = []; ver.putBody(m, JSON.parse(e.body)); gone(m); keepSaved(m); paint();
    },
    // the menus in the top bar
    swMenu(el) { const g = G(), v = el.dataset.v; g.menu = g.menu === v ? false : v; paint(false); },
    swPng() { exportAs(savePng); }, swPdf() { exportAs(savePdf); }, swFile() { exportAs(saveFile); }, swPrint() { exportAs(printMon); },
    swCopyText() { exportAs(async m => { await navigator.clipboard.writeText(textOf(m)); toast("Stat block copied"); }); },
    swOpen(el) { const landing = !G().view, m = byId(APP, S(), el.dataset.id); if (!m) return; if (landing) Object.assign(G(), { visit: [], tool: "", from: "" }); openAny(m.id); if (landing) openScreen(m.name); },
    swSave() { G().menu = false; const m = picked(S()); if (m && G().out.includes(m) && (unsaved(S(), m) || m.peek) && keep([m])) { paint(false); toast("Monster saved"); } },
    swSaveAll() { const s = S(), list = G().out.filter(m => !m.peek && !savedOf(s, m.id)), n = list.length && keep(list); if (n) { paint(false); toast(`${n} ${n === 1 ? "enemy" : "enemies"} saved`); } },
    // Save as copy: what is on screen becomes a new saved monster. The one it came from stays as it was last saved.
    swSaveCopy() {
      const g = G(), m = picked(S()); g.menu = false; if (!m || !savedOf(S(), m.id)) return;
      if (S().d.mons.length >= dm.MAX_MONS) { toast(`The limit is ${dm.MAX_MONS} saved enemies`); return; }
      const made = dm.cleanMon({ ...ver.body(m), id: draftId("u"), name: `${m.name.slice(0, 55)} copy`, savedAt: Date.now(), ...(m.folder ? { folder: m.folder } : {}) });
      if (!store(dm.putMons([made]))) return;
      g.out = g.out.filter(x => x.id !== m.id); open(made.id); toast("Saved as copy");
    },
    swDelete(el) {
      const g = G(), d = S().d, id = el.dataset.id, i = d.mons.findIndex(m => m.id === id), draft = g.out.find(m => m.id === id); if (i < 0 && !draft) return;
      const gone = i >= 0 ? d.mons[i] : draft; if (i >= 0 && !store(dm.dropMon(id))) return; g.trash = { m: gone, i, draft: i < 0 }; g.out = g.out.filter(m => m.id !== id);
      if (g.sel === id) Object.assign(g, { sel: "", pick: "" }); g.visit = g.visit.filter(x => x !== id); ["a", "b"].forEach(k => { if (g.mx[k] === id) g.mx[k] = ""; }); keepWork(); paint(false);
    },
    swUndelete() { const g = G(), t = g.trash; if (!t) return; if (t.draft) g.out.push(t.m); else if (!store(dm.insertMon(t.m, t.i))) return; g.trash = null; keepWork(); paint(false); },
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
    swAdd(el) { const g = G(), sec = el.dataset.v; g.showText = false; change(m => { m[sec] = [...(m[sec] || []), { n: "New entry", d: "" }]; g.pick = `${sec}:${m[sec].length - 1}`; }); const f = document.querySelector('[data-dmf="g-en"]'); if (f) { f.focus(); f.select(); } },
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
      const made = fg.makeFoes(APP.library, { ...g, template }, g.count).map(m => ({ ...m, id: draftId() }));
      g.out = g.out.filter(m => m.changed || savedOf(S(), m.id) || m.id === g.sel).concat(made);
      made.forEach(m => { m.changed = true; g.visit.push(m.id); });
      if (made.length === 1) { g.tool = ""; open(made[0].id); assemble(); return; }
      paint(false); const el = document.querySelector(".sw-foes"); if (!el) return; el.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
      if (!reducedMotion()) [...el.children].forEach((c, i) => c.animate && c.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: i * 45, easing: "ease-out", fill: "backwards" }));
    },
    // merge
    swSlot() { document.getElementById("sw-q")?.focus(); },
    swMixClear(el) { Object.assign(G().mx, { [el.dataset.v]: "", cr: "", off: [], name: "" }); paint(false); },
    swMixSwap() { const x = G().mx; [x.a, x.b] = [x.b, x.a]; x.off = []; blend(); paint(); fuse(); },
    swMixName(el) { G().mx.name = el.dataset.v; paint(false); fuse(); },
    swMixOff(el) { if (!el.dataset.v || G().tool !== "merge") return; const x = G().mx, k = el.dataset.v; x.off = x.off.includes(k) ? x.off.filter(y => y !== k) : [...x.off, k]; paint(false); },
    // The result replaces the open monster, so Undo and History can take it back.
    swMixKeep() {
      const g = G(), x = mixed(APP, S()); if (!x || !picked(S())) return; Object.assign(g, { tool: "", mode: "edit", mx: { a: "", b: "", cr: "", name: "", off: [] } });
      change(m => { ver.putBody(m, { ...ver.body(x.made), name: x.made.name }); }, true, `Merged in ${x.b.name}`); toast(`Merged at CR ${x.made.cr}`);
    },
    // From the Bestiary. A saved monster opens itself; a book one opens as a copy.
    dmStFrom(el) {
      const s = S(), id = el.dataset.id, row = bestiary(APP).find(x => x.id === id), mon = row ? row.block : byId(APP, s, id); if (!mon || mon.noAbil) return;
      if (APP.modal) closeModal(); s.ui.tab = "studio"; Object.assign(G(), { tool: "", from: "" });
      if (!matchMedia(WIDE).matches) { render(); window.scrollTo(0, 0); return; }
      G().visit = [];
      if (isMine(mon)) open(mon.id); else addDraft(row && !id.startsWith("m:") ? { ...mon, name: row.name, hp: row.hp, ac: row.ac } : mon);
      render(); window.scrollTo(0, 0); openScreen(mon.name);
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
      else if (k === "mixcr") { g.mx.cr = el.value; paint(false); }
      else if (k === "crset") setCr(el.value);
      else if (k.startsWith("find:")) { Object.assign(g.find, { [k.slice(5)]: el.value, limit: 60 }); paint(false); }
      else if (k === "en") { if (v) editEntry(() => ({ n: v.slice(0, 80) })); else paint(false); }
      else if (k === "ed") editEntry(() => ({ d: v.slice(0, 4000) }));
      else if (k === "uses") change(m => { const at = entryAt(m, g.pick); if (!at) return false; m[at[0]] = m[at[0]].map((e, i) => { if (i !== at[1]) return e; const next = { ...e }; if (v) next.u = v; else delete next.u; return next; }); });
      else if (k === "dtype") editEntry(e => ({ d: ft.writeAttack(e.d, { type: v }) }));
      else if (k === "sec") change(m => { const at = entryAt(m, g.pick); if (!at || at[0] === v) return false; m[at[0]] = m[at[0]].filter((_, i) => i !== at[1]); m[v] = [...(m[v] || []), at[2]]; g.pick = `${v}:${m[v].length - 1}`; });
      else if (k === "size") change(m => { m.size = v; });
      else if (k === "armor") change(m => ft.wearArmor(m, v));
      else if (k === "initmode") change(m => sf.setInitMode(m, v));
      else if (k === "desc") change(m => { if (v) m.desc = v.slice(0, 2000); else delete m.desc; });
      else if (k === "newtag") { el.value = ""; if (v) change(m => { m.tags = [...new Set([...(m.tags || []), v.slice(0, 20)])].slice(0, 12); }); }
      else if (k === "name") change(m => { if (!v) return false; const was = m.name; m.name = v.slice(0, 60); sf.renameSelf(m, was); });
      else if (["type", "align", "langs"].includes(k)) change(m => { if (!v && k === "type") return false; m[k] = v.slice(0, 200); });
    }
  };

  // ------------------------------------------------------------------ sliders
  let sliding = null;
  const slid = (el, done) => {
    if (!on()) return; const key = el.dataset.sl, v = Number(el.value);
    if (!sliding || sliding.key !== key) {
      const m = picked(S()), from = key === "cr" && m ? crFrom(m) : null;
      const l = liveJob((x, n) => (key === "cr" ? crTo(x, from, dm.CRS[n]) : put(x, key, n))); if (!l) return; sliding = { key, l, from };
    }
    if (!done) { sliding.l.show(v); return; }
    const { l, from } = sliding; sliding = null; const m = l.end(true, v); if (from) G().crHome = { from, after: body(m) };
  };

  // ------------------------------------------------------------------ pointer tools
  let job = null, skipClick = false;
  const endJob = ok => { const j = job; if (!j) return; job = null; cancelAnimationFrame(j.raf); document.documentElement.classList.remove("sw-busy"); j.end(ok); if (j.moved) { skipClick = true; setTimeout(() => { skipClick = false; }, 0); } };
  // Show value f(m) of the open monster while a tool moves. It always starts again from the numbers at the start of the drag.
  const liveJob = apply => { const m = picked(S()), before = m && body(m); return m && {
    show(v) { ver.putBody(m, JSON.parse(before)); apply(m, v); paint(false); },
    end(ok, v) { ver.putBody(m, JSON.parse(before)); if (ok && v != null) apply(m, v); if (ok) commit(m, before); paint(false); return m; } }; };
  const slide = (e, el, key) => {
    const m = picked(S()), from = get(m, key), l = liveJob((x, v) => put(x, key, v));
    if (!l || from == null) return null;
    const px = key === "hp" ? Math.min(3, 120 / Math.max(20, from)) : key === "ac" || key.startsWith("ab:") ? 9 : 12; let v = null;
    return { start: 3, move(dx, dy, ev) { v = Math.round(from + dx / px * (ev.shiftKey ? 0.2 : 1)); l.show(v); }, end: ok => l.end(ok, v) };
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
    const kind = el.dataset.drag, id = el.dataset.id, entry = el.dataset.entry; 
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
    const k = el.dataset.scrub; if (end) return;
    change(m => put(m, k, get(m, k) + d));
  };

  if (typeof document !== "undefined" && !window.__swInit) {
    window.__swInit = true;
    matchMedia(WIDE).addEventListener("change", () => { if (on()) { endJob(false); endLoading(); render(); } });
    document.addEventListener("pointerdown", e => {
      if (job || e.button || !on() || !e.target.closest) return;
      const el = e.target.closest("[data-scrub],[data-track],[data-fader],[data-drag]"); if (!el || !el.closest(".st.sw")) return;
      const d = el.dataset; if (e.pointerType === "touch" && (d.scrub != null || d.drag != null)) return;
      const j = d.track != null ? trackJob(e, el) : d.fader != null ? faderJob(e, el) : d.drag != null ? cardJob(e, el) : slide(e, el, d.scrub); if (!j) return;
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
    document.addEventListener("input", e => { if (e.target && e.target.dataset && e.target.dataset.sl) slid(e.target, false); });
    document.addEventListener("change", e => { if (e.target && e.target.dataset && e.target.dataset.sl) slid(e.target, true); });
    // A press anywhere else closes the menu.
    document.addEventListener("pointerdown", e => { if (on() && G().menu && !(e.target.closest && e.target.closest(".sw-drop"))) { G().menu = false; paint(false); } }, true);
    // The stat block beside the Load list follows the pointer or the keyboard focus.
    const lookUnder = e => {
      const card = e.target && e.target.closest && e.target.closest(".sw-results .sw-foe"); if (!card || !on() || G().peek === card.dataset.id) return;
      G().peek = card.dataset.id; const side = document.querySelector(".sw-peek"); if (side) { side.innerHTML = lookAt(APP, S()); side.scrollTop = 0; side.dataset.keep = G().peek; }
    };
    document.addEventListener("pointerover", lookUnder); document.addEventListener("focusin", lookUnder);
    document.addEventListener("input", e => { if (!e.target || e.target.id !== "sw-hq" || !on()) return; G().hq = e.target.value; const l = document.querySelector(".sw-mades"); if (l) l.innerHTML = creationCards(S()); });
    document.addEventListener("input", e => { if (!e.target || e.target.id !== "sw-fq" || !on()) return; Object.assign(G().find, { q: e.target.value, limit: 60 }); paint(false); const l = document.querySelector(".sw-results"); if (l) l.scrollTop = 0; });
    document.addEventListener("input", e => { if (!e.target || e.target.id !== "sw-tq" || !on()) return; G().tq = e.target.value; paint(false); });
    document.addEventListener("input", e => { if (!e.target || e.target.id !== "sw-q" || !on()) return; const g = G(); g.q = e.target.value; g.limit = 60; paint(false); const l = document.querySelector(".sw-list"); if (l) l.scrollTop = l.scrollLeft = 0; });
    document.addEventListener("keydown", e => {
      if (!on() || e.altKey) return; const k = e.key, low = String(k).toLowerCase(), t = e.target, mod = e.ctrlKey || e.metaKey, g = G(), go = f => { e.preventDefault(); f(); };
      if (g.view !== "edit") { if (k === "Escape" && g.view) go(() => actions.swBack()); return; }
      if (job) { if (k === "Escape") go(() => endJob(false)); return; }
      if (mod && low === "s") { go(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); actions.swSave(); }); return; }
      if (t.closest("input:not([type=range]),textarea,select,[contenteditable]")) return;
      if (t.matches("input[type=range]") && !mod && k !== "Escape") return;
      if (mod) { if (g.sel && g.mode === "edit" && (low === "z" || low === "y")) go(() => (low === "y" || e.shiftKey ? actions.swRedo() : actions.swUndo())); return; }
      const tool = t.closest("[data-track],[data-scrub],[data-fader]"), step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[k];
      if (tool && step) go(() => keyStep(tool, step)); else if (tool && (k === "Home" || k === "End")) go(() => keyStep(tool, k === "End" ? 1 : -1, true));
      else if (k === "/") go(() => (document.getElementById("sw-q") || document.getElementById("sw-tq"))?.focus());
      else if (k === "Escape" && (g.menu || g.pick || (g.tool && g.sel))) go(() => { if (g.menu) g.menu = false; else if (g.pick) g.pick = ""; else { g.tool = ""; g.mode = "edit"; } paint(false); });
      else if ((k === "Delete" || k === "Backspace") && g.mode === "edit" && entryAt(picked(S()), g.pick)) go(() => remove(g.pick));
    });
  }
  return actions;
}
