// Studio pieces that the panels share: state, the shelf of cards, the slider, the CR track and the wording of a change.
// Text is Simplified Technical English. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as fg from "../foegen.js";
import * as ft from "../foetools.js";
import { mergeFoes, scaleTo, averageCr } from "../reshape.js";
import { CRS, crXp, cleanMon } from "../dmmode.js";
import { sameBody } from "../monver.js";
import { findDefault } from "../monfind.js";
import { restore } from "../studiostore.js";

// view = "" the landing list, "cat", "kind", "load" or "edit" (all but "" are full screen). find = the Load monster filters.
// visit = the monsters opened since Studio went full screen; Exit asks about those only.
// tool = the open left panel ("" = none). mode = edit | merge. pick = the selected part of the stat block ("hp", "ab:0",
// "actions:1"); the right panel shows it. shelf = the tab of the Open panel. base = the open monster as it was opened.
// sub = the last panel used in each left tab. hist = the changes made to each monster, kept until Studio is left.
// menu = the Save menu is open. crHome = the numbers before the last CR change, so CR can go back without drift. mx = the two monsters to
// merge. out = working copies: a saved monster is changed here and written back by Save. folder, sort, hq = the project list.
export const genDefault = () => ({ view: "", find: findDefault(), visit: [], cid: "", tool: "", crOpen: false, folder: "", sort: "recent", hq: "", mode: "edit", template: "", role: "warrior", cr: "1", count: 4, theme: "random", balance: true, armor: { ...fg.DEFAULT_ARMOR }, title: "", randomNames: false,
  out: [], sel: "", pick: "", shelf: "monsters", q: "", limit: 60, swap: false, undo: [], redo: [], trash: null, base: "", sub: {}, hist: {}, menu: false, crHome: null, vname: "", vtrash: null,
  mx: { a: "", b: "", cr: "", name: "", off: [] }, brush: "dr" });
export const studioState = s => s.ui.gen || (s.ui.gen = restore(genDefault()));
export const picked = s => { const g = studioState(s); return g.out.find(m => m.id === g.sel) || s.d.mons.find(m => m.id === g.sel) || null; };
// The editor with nothing to edit goes back to the landing list.
export const viewOf = s => { const g = studioState(s); if (g.view === "edit" && !picked(s) && g.tool !== "new") { g.view = ""; g.sel = ""; } return g.view; };
export const weaponsFor = app => fg.weaponList(app.library || {}, (app.campaign && app.campaign.homebrew && app.campaign.homebrew.weapons) || []);
export const speciesFor = (app, g) => {
  const list = fg.templates(app.library || {});
  if (!list.some(t => t.name === g.template)) g.template = (list.find(t => t.name === "Human") || list[0] || {}).name || "";
  return list;
};
export const savedOf = (s, id) => (s.d.mons || []).find(m => m.id === id) || null;
// A working copy with changes that Save has not written. An untouched copy of a book monster (peek) does not count.
export const unsaved = (s, m) => !!m && studioState(s).out.includes(m) && !m.peek && !(savedOf(s, m.id) && sameBody(savedOf(s, m.id), m));
export const unsavedList = s => studioState(s).out.filter(m => unsaved(s, m));
// Every project once: the new ones, then each saved one (its working copy when there is one).
export function projects(s) {
  const g = studioState(s), saved = s.d.mons || [], copy = new Map(g.out.map(m => [m.id, m]));
  return [...g.out.filter(m => !m.peek && !savedOf(s, m.id)), ...saved.map(m => copy.get(m.id) || m)];
}
export const folders = s => [...new Set(projects(s).map(m => m.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b));
const mine = s => [...projects(s).map(m => [m, unsaved(s, m) ? "Not saved" : "Saved"]), ...studioState(s).out.filter(m => m.peek && !savedOf(s, m.id)).map(m => [m, "Not saved"])];
const book = app => ((app.library && app.library.monsters) || []).map(m => [m, ""]);
export const pool = (app, s) => [...mine(s), ...book(app)].filter(([m]) => !m.noAbil);
export const byId = (app, s, id) => (id && (pool(app, s).find(([m]) => m.id === id) || [])[0]) || null;

// The selected action or trait: [section, index, entry].
export const SECTIONS = [["traits", "Traits", "Trait"], ["actions", "Actions", "Action"], ["bonus", "Bonus Actions", "Bonus Action"], ["reactions", "Reactions", "Reaction"], ["legendary", "Legendary Actions", "Legendary Action"]];
export function entryAt(m, pick) {
  const [sec, i] = String(pick || "").split(":"), e = m && SECTIONS.some(x => x[0] === sec) && (m[sec] || [])[Number(i)];
  return e ? [sec, Number(i), e] : null;
}

// ---- shelf
export const SHELVES = [["mine", "Saved", ICONS.star], ["monsters", "Monsters", ICONS.skull], ["weapons", "Weapons", ICONS.sword], ["armor", "Armor", ICONS.shield], ["traits", "Traits", ICONS.scroll]];
export const shelfTabs = g => (g.tool === "open" || g.tool === "merge" ? SHELVES.slice(0, 2) : []);
export const shelfOf = g => (["weapons", "armor", "traits"].includes(g.tool) ? g.tool : g.shelf === "mine" ? "mine" : "monsters");
const cardBtn = (kind, id, lead, name, sub, on, extra = "") => `<button class="sw-card${on ? " on" : ""}" data-a="swCard" data-kind="${kind}" data-id="${esc(id)}" data-drag="${kind}"${on ? ' aria-pressed="true"' : ""}><span class="sw-lead">${lead}</span><span class="sw-cn"><span class="sw-ct">${esc(name)}</span><span class="sub2">${sub}</span></span></button>${extra}`;
const monCard = (g, m, tag) => cardBtn("monster", m.id, `<b><i>CR</i>${esc(m.cr)}</b>`, m.name, `${tag ? tag + " \u00b7 " : ""}AC ${m.ac} \u00b7 HP ${m.hp}`, g.mode === "edit" ? g.sel === m.id : g.mx.a === m.id || g.mx.b === m.id,
  tag && g.mode === "edit" ? `<button class="iconbtn" data-a="swDelete" data-id="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">${ICONS.trash}</button>` : "");
const hits = (list, q, text) => (q ? list.filter(x => text(x).includes(q)) : list);

export function shelfCards(app, s) {
  const g = studioState(s), tab = shelfOf(g), q = g.q.trim().toLowerCase(), m = g.mode === "edit" ? picked(s) : null;
  let rows = [];
  if (tab === "mine" || tab === "monsters") {
    // Saved shows saved monsters only; new ones are on the project list. Merge never offers the monster it merges into.
    const cr = /^cr\s*(\S+)$/.exec(q), list = (tab === "mine" ? mine(s).filter(([x]) => savedOf(s, x.id)) : book(app)).filter(([x]) => !x.noAbil && !(g.tool === "merge" && x.id === g.sel));
    const found = cr ? list.filter(([x]) => String(x.cr) === cr[1]) : hits(list, q, ([x]) => `${x.name} ${x.type}`.toLowerCase());
    if (tab === "monsters") found.sort((a, b) => (q ? b[0].name.toLowerCase().startsWith(q) - a[0].name.toLowerCase().startsWith(q) : 0) || a[0].name.localeCompare(b[0].name));
    rows = found.map(([x, tag]) => monCard(g, x, tag));
  }
  else if (tab === "weapons") rows = hits(weaponsFor(app), q, w => `${w.name} ${w.type}`.toLowerCase()).map(w => cardBtn("weapon", w.name, w.ranged ? ICONS.bow : ICONS.sword, w.name, `${w.n}d${w.die} ${esc(w.type)}${w.two ? " \u00b7 Two-Handed" : ""}`, m && m.actions.some(a => a.n === w.name)));
  else if (tab === "armor") rows = hits(Object.entries(fg.ARMORS), q, a => a[0].toLowerCase()).map(([n, a]) => cardBtn("armor", n, ICONS.shield, n === "None" ? "No armor" : n, `AC ${a[0]}${a[1] ? " + Dex" + (a[1] < 9 ? ` (max ${a[1]})` : "") : ""}`, m && ft.wornArmor(m) === n && n !== "None"));
  else rows = fg.findTraits(app.library || {}, q, 400).map(t => cardBtn("trait", t.n, ICONS.scroll, t.n, `${esc(t.from)}</span><span class="sub2 sw-cd">${esc(t.d)}`, m && fg.SECTIONS.some(([sec]) => (m[sec] || []).some(e => e.n === t.n))));
  const more = rows.length > g.limit;
  return rows.slice(0, g.limit).map(r => `<li>${r}</li>`).join("") + (more ? `<li><button class="btn sm block" data-a="swMore">Show more</button></li>` : "") || `<li class="sub2 sw-none">${q ? "No results." : "None yet."}</li>`;
}
export const tabBar = g => { const tabs = shelfTabs(g), cur = shelfOf(g); return tabs.length ? `<div class="sw-tabs" role="group" aria-label="Shelf">${tabs.map(([id, label, icon]) => `<button data-a="swShelf" data-v="${id}" aria-pressed="${cur === id}">${icon}<span>${label}</span></button>`).join("")}</div>` : ""; };
export function shelf(app, s, tabs = true) {
  const g = studioState(s), tab = shelfOf(g), m = g.mode === "edit" ? picked(s) : null, sel = m && entryAt(m, g.pick);
  const swap = tab === "weapons" && sel && sel[0] === "actions" && ft.isAttack(sel[2]);
  return `${tabs ? tabBar(g) : ""}
    <input class="f sw-q" type="search" id="sw-q" value="${esc(g.q)}" placeholder="${tab === "mine" || tab === "monsters" ? "Name, type or CR 5" : "Search"}" aria-label="Search the shelf" autocomplete="off">
    ${swap ? `<div class="seg sw-swap" role="group" aria-label="Weapon"><button data-a="swSwap" data-v="" aria-pressed="${!g.swap}">Add</button><button data-a="swSwap" data-v="1" aria-pressed="${g.swap}">Replace ${esc(sel[2].n)}</button></div>` : ""}
    ${tab === "mine" && g.trash ? `<button class="btn sm" data-a="swUndelete">Undo delete</button>` : ""}
    <ul class="sw-list" data-keep="${tab}">${shelfCards(app, s)}</ul>`;
}

// ---- slider: drag it, click along it, use the arrow keys, or type the number.
export const slider = (key, label, value, min, max) => `<div class="sw-slide"><span class="lab">${label}</span><input type="range" min="${min}" max="${max}" step="1" value="${value}" data-sl="${key}" aria-label="${label}"><input class="f num" type="number" inputmode="numeric" data-dmf="g-n:${key}" value="${value}" aria-label="${label} number"></div>`;
export const chip = (a, v, label, on) => `<button class="chip chipbtn" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}">${label}</button>`;
export const field = (key, label, value, max = 80, aria = "") => `<label class="field">${label ? `<span class="lab">${label}</span>` : ""}<input class="f" maxlength="${max}" value="${esc(value)}" data-dmf="g-${key}"${aria ? ` aria-label="${aria}"` : ""} autocomplete="off"></label>`;

// ---- CR track. One column for each CR; its height is the HP of that CR. kind = make | edit | merge.
const PEAK = Math.sqrt(fg.TABLE[fg.TABLE.length - 1][2]), LABELS = ["0", "1", "5", "10", "15", "20", "25", "30"];
export function track(kind, cr, reads, marks = []) {
  const list = kind === "make" ? fg.GEN_CRS : CRS, at = list.indexOf(String(cr)), n = list.length;
  return `<section class="sw-track" aria-label="Challenge Rating"><div class="sw-reads"><span class="sw-cr">CR <b data-fl="cr">${esc(cr)}</b></span>${reads}</div>
    <div class="sw-cols${at < 0 ? " off" : ""}" data-track="${kind}" role="slider" tabindex="0" aria-label="CR" aria-valuemin="0" aria-valuemax="${n - 1}" aria-valuenow="${Math.max(0, at)}" aria-valuetext="CR ${esc(cr)}" style="--n:${n};--at:${Math.max(0, at)}">
      ${list.map((c, i) => `<i class="${i <= at ? "in" : ""}${LABELS.includes(c) ? " lb" : ""}" style="--h:${(Math.sqrt(fg.TABLE[i][2]) / PEAK).toFixed(3)}"><span>${c}</span></i>`).join("")}
      ${marks.map(([c, l, k]) => { const i = list.indexOf(String(c)); return i < 0 ? "" : `<em class="sw-mark ${k}" style="--m:${i}">${l}</em>`; }).join("")}<b class="sw-head" aria-hidden="true"></b></div></section>`;
}
// One number beside the track, with its difference from the start.
export const read = (label, now, was, fl = label) => (now == null ? "" : `<span class="sw-read"><span>${label}</span><b data-fl="${fl}">${Number(now).toLocaleString("en-US")}</b>${was != null && was !== now ? `<em class="${now > was ? "up" : "down"}">${now > was ? "+" : ""}${now - was}</em>` : ""}</span>`);
const firstHit = m => (m.actions || []).map(a => ft.readAttack(a.d)).find(a => a.dice) || {};
export function reads(m, was) {
  const a = firstHit(m), b = was ? firstHit(was) : {}, avg = x => (x.dice ? Math.floor(x.dice * (x.die + 1) / 2 + x.flat) : null);
  return read("XP", crXp(m.cr)) + read("HP", m.hp, was && was.hp) + read("AC", m.ac, was && was.ac) + read("Attack", a.hit, b.hit) + read("Hit", avg(a), avg(b));
}

// ---- merge: the result, before it is created.
export function mixed(app, s) {
  const { mx } = studioState(s), a = byId(app, s, mx.a), b = byId(app, s, mx.b); if (!a || !b) return null;
  const m = mergeFoes(a, b); if (mx.cr) scaleTo(m, mx.cr); if (mx.name) m.name = mx.name;
  const from = {}; SECTIONS.forEach(([sec]) => (m[sec] || []).forEach(e => { const x = (a[sec] || []).some(o => o.n === e.n), y = (b[sec] || []).some(o => o.n === e.n); from[`${sec}:${e.n}`] = x && y ? "ab" : x ? "a" : y ? "b" : e.n === "Multiattack" ? "" : "b"; }));
  const made = { ...m, ...Object.fromEntries(SECTIONS.map(([sec]) => [sec, (m[sec] || []).filter(e => !mx.off.includes(`${sec}:${e.n}`))])) };
  return { a, b, all: { ...m, id: "" }, made: cleanMon({ ...made, id: "d-mix" }), from, avg: averageCr(a.cr, b.cr) };
}

// ---- one change in words, for the history list: [what, label]. Two changes with the same "what" in a row are one step.
const ABIL = ["Str", "Dex", "Con", "Int", "Wis", "Cha"], FIELDS = [["name", "Name"], ["size", "Size"], ["type", "Type"], ["align", "Alignment"], ["speed", "Speed"], ["senses", "Senses"], ["langs", "Languages"]];
export function changeOf(a, b) {
  if (String(a.cr) !== String(b.cr)) return ["cr", `CR ${a.cr} to ${b.cr}`];
  const added = [], removed = [], edited = [], more = l => (l.length > 1 ? ` and ${l.length - 1} more` : "");
  SECTIONS.forEach(([sec]) => { const x = a[sec] || [], y = b[sec] || [];
    y.forEach(e => { const o = x.find(q => q.n === e.n); if (!o) added.push(e.n); else if (o.d !== e.d) edited.push(e.n); });
    x.forEach(e => { if (!y.some(q => q.n === e.n)) removed.push(e.n); }); });
  if (added.length === 1 && removed.length === 1) return ["swap:" + added[0], `${removed[0]} to ${added[0]}`];
  if (added.length) return ["add:" + added[0], `Added ${added[0]}${more(added)}`];
  if (removed.length) return ["rm:" + removed[0], `Removed ${removed[0]}${more(removed)}`];
  const i = ABIL.findIndex((_, n) => (a.abil || [])[n] !== (b.abil || [])[n]); if (i >= 0) return ["ab" + i, `${ABIL[i]} ${a.abil[i]} to ${b.abil[i]}`];
  if (a.ac !== b.ac) return ["ac", `AC ${a.ac} to ${b.ac}`];
  if (a.hp !== b.hp) return ["hp", `HP ${a.hp} to ${b.hp}`];
  const f = FIELDS.find(([k]) => String(a[k] || "") !== String(b[k] || "")); if (f) return [f[0], `${f[1]} changed`];
  if (["dr", "dv", "di", "ci"].some(k => String(a[k] || "") !== String(b[k] || ""))) return ["def", "Resistances changed"];
  if (edited.length) return ["ed:" + edited[0], `Edited ${edited[0]}${more(edited)}`];
  return ["other", "Changed"];
}
