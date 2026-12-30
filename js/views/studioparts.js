// Studio pieces that the two layouts share (js/views/studiolaptop.js, js/views/studiophone.js): state, the maker form,
// the enemy lists, the editor, versions and the live stat block. Text is Simplified Technical English. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as fg from "../foegen.js";
import { body, sameBody, markLines, hasRoom, MAX_VERS } from "../monver.js";
import { statBlock } from "./statblock.js";

// base = the open enemy as it was opened, prev = before the last change, enter = which part moves on the next draw.
export const genDefault = () => ({ template: "", role: "warrior", cr: "1", count: 4, theme: "random", balance: true, armor: { ...fg.DEFAULT_ARMOR }, out: [], title: "", randomNames: false, sel: "", q: "", undo: [], redo: [], trash: null, base: "", prev: "", enter: "", tab: "edit", vname: "", vtrash: null, newVer: "" });
export const studioState = s => s.ui.gen || (s.ui.gen = genDefault());
export const picked = s => { const g = studioState(s); return g.out.find(m => m.id === g.sel) || s.d.mons.find(m => m.id === g.sel) || null; };
export const weaponsFor = app => fg.weaponList(app.library || {}, (app.campaign && app.campaign.homebrew && app.campaign.homebrew.weapons) || []);
const opt = (v, l, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? " selected" : ""}>${esc(l)}</option>`;
const sel = (key, label, opts, cur) => `<label class="field"><span class="lab">${label}</span><select class="f" data-dmf="g-${key}">${opts.map(o => opt(o[0], o[1], cur)).join("")}</select></label>`;
export const oddsText = a => Object.keys(fg.ARMORS).filter(k => a[k] > 0).map(k => `${k} ${a[k]}`).join(" \u00b7 ") || "None";
const toggle = (a, label, on) => `<button class="chip chipbtn" data-a="${a}" aria-pressed="${on}">${label}</button>`;

export function maker(app, g) {
  const list = fg.templates(app.library || {});
  if (!list.some(t => t.name === g.template)) g.template = (list.find(t => t.name === "Human") || list[0] || {}).name || "";
  return `<section class="panel"><div class="panel-head"><h2>Make enemies</h2></div><div class="panel-body stack">
    <div class="grid2">${sel("template", "Species", list.map(t => [t.name, t.name]), g.template)}${sel("role", "Role", Object.entries(fg.ROLES).map(([k, r]) => [k, r.label]), g.role)}</div>
    <div class="grid2">${sel("cr", "CR", fg.GEN_CRS.map(c => [c, c]), g.cr)}${sel("count", "Quantity", Array.from({ length: 12 }, (_, i) => [i + 1, i + 1]), g.count)}</div>
    ${g.role === "caster" ? sel("theme", "Spell type", fg.THEMES, g.theme) : ""}
    <label class="field"><span class="lab">Name</span><input class="f" maxlength="50" value="${esc(g.title)}" data-dmf="g-title" autocomplete="off"></label>
    <details class="gen-armor"${g.armorOpen ? " open" : ""}><summary data-a="dmGenArmor"><span>Armor chance</span><span class="sub2" id="gen-odds">${esc(oddsText(g.armor))}</span></summary><div class="gen-weights">${Object.keys(fg.ARMORS).map(a => `<label class="field"><span class="lab">${a}</span><input class="f num" type="number" inputmode="numeric" min="0" max="100" value="${g.armor[a] || ""}" placeholder="0" data-dmf="g-a:${a}"></label>`).join("")}</div></details>
    <div class="bst-row">${toggle("dmGenNames", "Use random names", g.randomNames)}${toggle("dmGenBalance", "Balance HP to CR", g.balance)}</div>
    <button class="btn pri block" data-a="dmGenRun"${list.length ? "" : " disabled"}>Make</button></div></section>`;
}

const meta = m => `CR ${esc(m.cr)} \u00b7 AC ${m.ac} \u00b7 HP ${m.hp}${m.acNote ? " \u00b7 " + esc(m.acNote) : ""}`;
const row = (g, m, saved, change, i) => `<div class="rowline dmmrow bst-item${g.sel === m.id ? " on" : ""}${g.enter === "made" && !saved ? " st-add" : ""}" style="--i:${i}">
  <button class="nm dmcname" data-a="dmStOpen" data-id="${esc(m.id)}"><span>${esc(m.name)}</span><span class="sub2">${meta(m)}</span></button>
  <span class="bst-acts">${change ? `<button class="btn sm" data-a="dmStOpen" data-id="${esc(m.id)}" aria-label="Change ${esc(m.name)}">Change</button>` : ""}${saved ? `<button class="iconbtn" data-a="dmStDelete" data-id="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">${ICONS.trash}</button>` : ""}</span></div>`;
// `change` = show a Change button on each row (the laptop rail is narrow, so there the name opens the enemy).
export function lists(s, g, change) {
  const saved = s.d.mons || [];
  return `${g.out.length ? `<section class="panel"><div class="panel-head"><h2>New enemies</h2><button class="btn sm pri" data-a="dmGenSave">Save all</button></div><div class="panel-body flush">${g.out.map((m, i) => row(g, m, false, change, i)).join("")}</div></section>` : ""}
    ${saved.length || g.trash ? `<section class="panel"><div class="panel-head"><h2>Saved enemies</h2>${g.trash ? `<button class="btn sm" data-a="dmStRestore">Undo delete</button>` : ""}</div><div class="panel-body flush">${saved.map((m, i) => row(g, m, true, change, i)).join("")}</div></section>` : ""}`;
}

export const traitRows = (app, q) => fg.findTraits(app.library || {}, q).map(t => `<div class="rowline st-lib"><div class="nm"><span>${esc(t.n)}</span><span class="sub2">${esc(t.from)}</span><span class="sub2 st-text">${esc(t.d)}</span></div><button class="btn sm" data-a="dmStTrait" data-v="${esc(t.n)}" aria-label="Add ${esc(t.n)}">Add</button></div>`).join("") || `<p class="sub2 bst-none">No traits found.</p>`;

export const undoRedo = g => `${g.undo.length ? `<button class="btn sm" data-a="dmStUndo">Undo</button>` : ""}${g.redo.length ? `<button class="btn sm" data-a="dmStRedo">Redo</button>` : ""}`;
export const fileActs = (g, m) => `<button class="btn sm" data-a="dmStCopy">Copy</button>${g.out.includes(m) ? `<button class="btn sm pri" data-a="dmStSave">Save</button>` : ""}`;
export const backBtn = `<button class="btn sm ghost" data-a="dmStClose">${ICONS.back}Go back</button>`;

const before = g => (g.prev ? JSON.parse(g.prev) : null);
const had = (list, name) => (list || []).some(e => e.n === name);
const stepper = (key, label, value, step) => `<div class="field"><span class="lab">${label}</span><div class="st-num">
  <button class="iconbtn" data-a="dmStStep" data-v="${key}:-${step}" aria-label="${label} down">\u2212</button><input class="f num" type="number" inputmode="numeric" data-dmf="g-${key}" value="${value}" aria-label="${label}"><button class="iconbtn" data-a="dmStStep" data-v="${key}:${step}" aria-label="${label} up">+</button></div></div>`;

const when = at => (at ? new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
function versions(g, m) {
  const list = m.vers || [];
  const rows = list.map(v => `<div class="rowline st-ver${g.newVer === v.id ? " st-add" : ""}"><div class="nm"><span>${esc(v.name)}</span><span class="sub2">${esc(when(v.at))} \u00b7 AC ${v.m.ac} \u00b7 HP ${v.m.hp}</span></div>
    <span class="bst-acts">${sameBody(m, v.m) ? `<span class="st-now">Current</span>` : `<button class="btn sm" data-a="dmVerLoad" data-id="${esc(v.id)}" aria-label="Load ${esc(v.name)}">Load</button>`}<button class="iconbtn" data-a="dmVerDelete" data-id="${esc(v.id)}" aria-label="Delete ${esc(v.name)}">${ICONS.trash}</button></span></div>`).join("");
  const space = hasRoom(m);
  return `<div class="st-headline"><h3 class="st-h">Versions</h3>${g.vtrash && g.vtrash.mid === m.id ? `<button class="btn sm" data-a="dmVerRestore">Undo delete</button>` : ""}</div>
    ${space ? `<div class="st-line"><input class="f" maxlength="40" value="${esc(g.vname)}" placeholder="Version name" aria-label="Version name" data-dmf="g-vname" autocomplete="off"><button class="btn" data-a="dmVerSave">Save version</button></div>` : `<p class="sub2">${MAX_VERS} versions. Delete one first.</p>`}
    ${rows}`;
}

export function editor(app, s, g, m) {
  const list = weaponsFor(app), was = before(g);
  const choose = (at, cur) => `<select class="f" data-dmf="g-w:${at}" aria-label="${at < 0 ? "Add a weapon" : "Weapon"}">${at < 0 ? `<option value="">Add a weapon</option>` : ""}${list.map(w => opt(w.name, w.name, cur)).join("")}</select>`;
  const weapons = m.actions.map((a, i) => (fg.isWeapon(a, list) ? `<div class="st-line${was && !had(was.actions, a.n) ? " st-add" : ""}">${choose(i, a.n)}<button class="iconbtn" data-a="dmStUnweapon" data-v="${i}" aria-label="Remove ${esc(a.n)}">${ICONS.trash}</button></div>` : "")).join("");
  const traits = fg.SECTIONS.flatMap(([sec, label]) => (m[sec] || []).map((e, i) => `<div class="st-line${was && !had(was[sec], e.n) ? " st-add" : ""}"><span class="nm">${esc(e.n)}<span class="sub2">${label}</span></span><button class="iconbtn" data-a="dmStRemove" data-v="${sec}:${i}" aria-label="Remove ${esc(e.n)}">${ICONS.trash}</button></div>`)).join("");
  return `<section class="panel"><div class="panel-body stack">
      <label class="field"><span class="lab">Name</span><input class="f" maxlength="60" value="${esc(m.name)}" data-dmf="g-name" autocomplete="off"></label>
      <div class="grid2 st-nums">${stepper("ac", "AC", m.ac, 1)}${stepper("hp", "HP", m.hp, 5)}</div>
      <h3 class="st-h">Weapons</h3>${weapons}<div class="st-line">${choose(-1, "")}</div>
      ${fg.shieldClash(m, list) ? `<p class="bst-warn" role="status">A two-handed weapon cannot be used with a Shield.</p>` : ""}
      <h3 class="st-h">Traits</h3>${traits || `<p class="sub2">No traits.</p>`}
      <label class="field"><span class="lab">Find a trait</span><input class="f" type="search" id="st-q" value="${esc(g.q)}" autocomplete="off"></label>
      <div class="st-results" id="st-results">${traitRows(app, g.q)}</div>
      ${versions(g, m)}
    </div></section>`;
}

// The stat block as players would read it, with changed lines marked.
export function preview(app, s, g, m) {
  const block = x => statBlock(app, s, x, null), of = str => (str ? block({ ...JSON.parse(str), id: m.id }) : "");
  return `<div class="st-live">${markLines(block(m), of(g.base), of(g.prev))}</div>`;
}
// The numbers that move most, for the phone header. A number that just changed pops.
export function facts(g, m) {
  const count = x => [["CR", x.cr], ["AC", x.ac], ["HP", x.hp], ["Attacks", (x.actions || []).filter(a => /Attack Roll/.test(a.d)).length], ["Traits", fg.SECTIONS.reduce((n, [sec]) => n + (x[sec] || []).length, 0)]];
  const was = before(g), old = was ? count(was) : null;
  return count(body(m)).map(([k, v], i) => `<span class="st-fact${old && old[i][1] !== v ? " st-pop" : ""}">${k} <b>${esc(v)}</b></span>`).join("");
}
