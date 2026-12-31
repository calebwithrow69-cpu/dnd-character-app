// Studio screens before the editor. The landing list sits inside the DM frame with its side tabs. Create then goes full
// screen: one screen with the three ways to start a monster, a picture of each, and your monsters at the side. Load monster
// has its filters in a side panel and a look at the stat block on the right; what the words mean is in js/monfind.js.
// Both use the frame in studioframe.js. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as p from "./studioparts.js";
import * as mf from "../monfind.js";
import { CRS } from "../dmmode.js";
import { shell, counts } from "./studioframe.js";
import { blocks } from "../monexport.js";
import * as fg from "../foegen.js";

const when = at => (at ? new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "");
const LAND_SORTS = [["recent", "Recent"], ["name", "Name"], ["cr", "CR"]];

// ---- landing: the creations of this campaign
export function creationCards(s) {
  const g = p.studioState(s), q = g.hq.trim().toLowerCase();
  const by = { recent: (a, b) => (b.savedAt || 9e15) - (a.savedAt || 9e15), name: (a, b) => a.name.localeCompare(b.name), cr: (a, b) => mf.crNum(a.cr) - mf.crNum(b.cr) || a.name.localeCompare(b.name) };
  return p.projects(s).filter(m => (!g.folder || m.folder === g.folder) && (!q || `${m.name} ${m.type}`.toLowerCase().includes(q))).sort(by[g.sort] || by.recent)
    .map(m => `<li class="sw-made"><span class="sw-ct">${esc(m.name)}</span><span class="sub2">CR ${esc(m.cr)} \u00b7 ${esc(m.size)} ${esc(m.type)}</span><span class="sub2">${[p.unsaved(s, m) ? "Not saved" : when(m.savedAt) || "Saved", esc(m.folder || "")].filter(Boolean).join(" \u00b7 ")}</span>
      <span class="sw-madeacts"><button class="btn sm" data-a="swOpen" data-id="${esc(m.id)}" aria-label="Edit ${esc(m.name)}">Edit</button><button class="iconbtn" data-a="swDelete" data-id="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">${ICONS.trash}</button></span></li>`).join("")
    || `<li class="sub2 sw-none">No results.</li>`;
}
export function landing(s) {
  const g = p.studioState(s), all = p.projects(s), names = p.folders(s);
  if (g.folder && !names.includes(g.folder)) g.folder = "";
  const undo = g.trash ? `<button class="btn sm" data-a="swUndelete">Undo delete</button>` : "";
  if (!all.length) return `<div class="st sw sw-land"><div class="dmph"><h2>Studio</h2></div>
    <div class="sw-first"><p>No creations yet</p><button class="btn pri sw-create" data-a="swCreate">${ICONS.plus}Create</button>${undo}</div></div>`;
  return `<div class="st sw sw-land"><div class="dmph"><h2>Studio</h2><button class="btn pri sw-create" data-a="swCreate">${ICONS.plus}Create</button></div>
    <div class="sw-row"><input class="f" type="search" id="sw-hq" value="${esc(g.hq)}" placeholder="Search" aria-label="Search creations" autocomplete="off">
      <div class="seg" role="group" aria-label="Sort">${LAND_SORTS.map(([k, l]) => `<button data-a="swSort" data-v="${k}" aria-pressed="${g.sort === k}">${l}</button>`).join("")}</div></div>
    ${names.length ? `<div class="sw-chips" role="group" aria-label="Folder">${p.chip("swFolder", "", "All", !g.folder)}${names.map(n => p.chip("swFolder", n, esc(n), g.folder === n)).join("")}</div>` : ""}
    ${undo}<ul class="sw-mades">${creationCards(s)}</ul></div>`;
}

// ---- full screen: the frame parts Create and Load share
const CATS = [["monster", "Monster", "skull"], ["item", "Item", "ring"], ["spell", "Spell", "spell"], ["npc", "NPC", "char"]];
const catRail = CATS.map(([k, l, i]) => (k === "monster" ? `<button class="sw-railbtn" aria-pressed="true">${ICONS[i]}<span>${l}</span></button>`
  : `<button class="sw-railbtn" disabled title="Coming soon">${ICONS[i]}<span>${l}</span><small>Coming soon</small></button>`)).join("");
const bookOf = app => ((app.library && app.library.monsters) || []).filter(m => !m.noAbil);
export const totals = (app, s) => counts([["Bestiary", bookOf(app).length], ["Saved", (s.d.mons || []).length], ["Not saved", p.unsavedList(s).length], ["Abilities", fg.traitLibrary(app.library).length]]);

// ---- Create: the three ways to start. Each card shows what you get.
const card = (v, icon, label, sub, preview) => `<button class="sw-start" data-a="swNewKind" data-v="${v}"><span class="sw-starthead">${ICONS[icon]}<span><b>${label}</b><small>${sub}</small></span></span><span class="sw-prev" aria-hidden="true">${preview}</span></button>`;
const blankPreview = () => `<span class="sw-pname">Blank monster</span><em>Medium Monstrosity</em><span class="sw-prow">AC 10</span><span class="sw-prow">HP 3</span><span class="sw-pabs">${["Str", "Dex", "Con", "Int", "Wis", "Cha"].map(a => `<span><b>${a}</b>10</span>`).join("")}</span>`;
function bookPreview(app) {
  const list = bookOf(app).slice().sort((a, b) => mf.crNum(a.cr) - mf.crNum(b.cr) || a.name.localeCompare(b.name));
  return [0.08, 0.3, 0.55, 0.75, 0.93].map(x => list[Math.floor(x * list.length)]).filter(Boolean)
    .map(m => `<span class="sw-pline"><span>${esc(m.name)}</span><i>CR ${esc(m.cr)}</i></span>`).join("");
}
function genPreview(app, g) {
  p.speciesFor(app, g);
  const role = (fg.ROLES[g.role] || {}).label || g.role, total = Object.values(g.armor).reduce((n, v) => n + (v || 0), 0);
  const armor = Object.entries(g.armor).filter(([, v]) => v).map(([a, v]) => `<span class="sw-pbar"><span>${esc(a)}</span><i style="--v:${total ? v / total : 0}"></i></span>`).join("");
  return `<span class="sw-pname">${g.count} \u00d7 ${esc(g.template)}</span><em>${esc(role)}, CR ${esc(g.cr)}</em>${armor}`;
}
export function create(app, s) {
  const g = p.studioState(s), saved = (s.d.mons || []).length, n = p.projects(s).length;
  const bench = `<div class="sw-starts">${card("blank", "edit", "Homebrew", "Blank monster", blankPreview())}${card("load", "book", "Load monster", `${bookOf(app).length} in the Bestiary${saved ? `, ${saved} saved` : ""}`, bookPreview(app))}${card("gen", "dice", "Generate", "Species, role and CR", genPreview(app, g))}</div>
    <button class="btn sm sw-openfile" data-a="swOpenFile">Open monster file</button>`;
  const side = `<div class="sw-ih"><h2>Your monsters</h2>${g.trash ? `<button class="btn sm" data-a="swUndelete">Undo delete</button>` : ""}</div>
    ${n ? `<input class="f" type="search" id="sw-hq" value="${esc(g.hq)}" placeholder="Search" aria-label="Search your monsters" autocomplete="off"><ul class="sw-mades">${creationCards(s)}</ul>` : `<p class="sub2">No monsters yet.</p>`}`;
  return shell({ stage: true, exit: ["swBack", "Exit"], title: "New monster", rail: catRail, bench: { html: bench, cls: "sw-home", label: "Ways to start" }, insp: { html: side, cls: "sw-recent", keep: "recent", label: "Your monsters" }, foot: totals(app, s) });
}

// ---- load: every stat block with a full set of abilities
export const loadRows = (app, s) => [...p.projects(s).filter(m => p.savedOf(s, m.id)).map(m => ({ m, own: true })), ...((app.library && app.library.monsters) || []).map(m => ({ m, own: false }))].filter(r => !r.m.noAbil);
export function loadCards(app, s) {
  const g = p.studioState(s), found = mf.findMonsters(loadRows(app, s), g.find), label = new Map(mf.TRAITS);
  const cards = found.slice(0, g.find.limit).map(({ m, own }) => `<li><button class="sw-foe" data-a="swTake" data-id="${esc(m.id)}"><span class="sw-ct">${esc(m.name)}</span><span class="sub2">CR ${esc(m.cr)} \u00b7 ${esc(m.size)} ${esc(m.type)}</span><span class="sub2">AC ${m.ac} \u00b7 HP ${m.hp}${own ? " \u00b7 Saved" : ""}</span><span class="sw-tags">${[...mf.does(m)].slice(0, 4).map(k => `<i>${label.get(k)}</i>`).join("")}</span></button></li>`).join("");
  return { n: found.length, html: cards + (found.length > g.find.limit ? `<li><button class="btn sm block" data-a="swFindMore">Show more</button></li>` : "") || `<li class="sub2 sw-none">No results.</li>` };
}
// The stat block as plain lines, to look at before taking it.
export function look(m) {
  if (!m) return "";
  return `<article class="sw-look">${blocks(m).map(b => b.type === "title" ? `<h2>${esc(b.text)}</h2>` : b.type === "rule" ? "<hr>" : b.type === "head" ? `<h3>${esc(b.text)}</h3>`
    : b.type === "abil" ? `<div class="sw-pabs">${b.cells.map(([n, score, mod]) => `<span><b>${n}</b>${score} (${mod})</span>`).join("")}</div>`
    : `<p>${b.runs.map(([text, style = ""]) => (style.includes("bold") ? `<b>${esc(text)}</b>` : esc(text))).join("")}</p>`).join("")}</article>`;
}
export const lookAt = (app, s) => {
  const g = p.studioState(s), found = mf.findMonsters(loadRows(app, s), g.find);
  return look((found.find(r => r.m.id === g.peek) || found[0] || {}).m);
};
export function load(app, s) {
  const g = p.studioState(s), f = g.find, rows = loadRows(app, s), { n, html } = loadCards(app, s);
  const opts = (list, value, any) => `<option value="">${any}</option>${list.map(v => `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(v)}</option>`).join("")}`;
  const select = (key, label, inner) => `<label class="field"><span class="lab">${label}</span><select class="f" data-dmf="g-find:${key}">${inner}</select></label>`;
  const active = f.q || f.does.length || f.min || f.max || f.size || f.type || f.src !== "all";
  const own = rows.some(r => r.own);
  const filters = `<input class="f" type="search" id="sw-fq" value="${esc(f.q)}" placeholder="Name, type or CR 5" aria-label="Search monsters" autocomplete="off">
      ${own ? `<div class="seg" role="group" aria-label="Source">${[["all", "All"], ["book", "Bestiary"], ["saved", "Saved"]].map(([k, l]) => `<button data-a="swFindSrc" data-v="${k}" aria-pressed="${f.src === k}">${l}</button>`).join("")}</div>` : ""}
      <h3 class="sw-sub">Does</h3><div class="sw-chips" role="group" aria-label="Does">${mf.TRAITS.map(([k, l]) => p.chip("swFindDoes", k, l, f.does.includes(k))).join("")}</div>
      <div class="grid2">${select("min", "CR from", opts(CRS, f.min, "Any"))}${select("max", "CR to", opts(CRS, f.max, "Any"))}</div>
      <div class="grid2">${select("size", "Size", opts(mf.SIZES, f.size, "Any"))}${select("type", "Type", opts(mf.typesIn(rows), f.type, "Any"))}</div>
      ${select("sort", "Sort by", mf.SORTS.map(([k, l]) => `<option value="${k}"${k === f.sort ? " selected" : ""}>${l}</option>`).join(""))}
      ${active ? `<button class="btn sm" data-a="swFindClear">Clear filters</button>` : ""}`;
  return shell({ stage: true, exit: ["swBack", "Back"], title: "Load monster", state: `<span class="sw-barx"><b class="sw-count">${n}</b> found</span>`, acts: `<button class="btn sm" data-a="swOpenFile">Open monster file</button>`,
    rail: catRail, shelf: { html: filters, cls: "sw-filters", keep: "filters" }, bench: { html: `<ul class="sw-grid">${html}</ul>`, cls: "sw-results", keep: JSON.stringify([f.src, f.does, f.min, f.max, f.size, f.type, f.sort]), label: "Monsters" },
    insp: { html: lookAt(app, s), cls: "sw-peek", keep: g.peek, label: "Stat block" }, foot: totals(app, s) });
}
