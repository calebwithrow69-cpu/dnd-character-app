// Studio screens before the editor. The landing list sits inside the DM frame with its side tabs. Create then goes full
// screen: pick a category, then Homebrew, Load monster or Generate. Load monster has its filters in a side panel; what the
// words mean is in js/monfind.js. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as p from "./studioparts.js";
import * as mf from "../monfind.js";
import { CRS } from "../dmmode.js";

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

// ---- full screen steps
const frame = (title, body, extra = "") => `<div class="st sw sw-lap sw-stage"><div class="sw-bar"><button class="btn sm ghost" data-a="swBack">${ICONS.back}Back</button><h1 class="sw-title">${title}</h1><span class="sw-barx">${extra}</span></div>${body}</div>`;
const choice = (a, v, icon, label, sub) => `<button class="sw-choice" data-a="${a}" data-v="${v}">${icon}<b>${label}</b><span>${sub}</span></button>`;
const later = (icon, label) => `<div class="sw-choice off">${icon}<b>${label}</b><span>Coming soon</span></div>`;
export const category = () => frame("Create", `<div class="sw-choose">${choice("swCat", "monster", ICONS.skull, "Monster", "Stat block")}${later(ICONS.ring, "Item")}${later(ICONS.spell, "Spell")}${later(ICONS.char, "NPC")}</div>`);
export const kind = app => frame("New monster", `<div class="sw-choose">${choice("swNewKind", "blank", ICONS.edit, "Homebrew", "Blank monster")}${choice("swNewKind", "load", ICONS.book, "Load monster", `${((app.library && app.library.monsters) || []).length} in the Bestiary, plus saved`)}${choice("swNewKind", "gen", ICONS.dice, "Generate", "Species and role")}</div>`);

// ---- load: every stat block with a full set of abilities
export const loadRows = (app, s) => [...p.projects(s).filter(m => p.savedOf(s, m.id)).map(m => ({ m, own: true })), ...((app.library && app.library.monsters) || []).map(m => ({ m, own: false }))].filter(r => !r.m.noAbil);
export function loadCards(app, s) {
  const g = p.studioState(s), found = mf.findMonsters(loadRows(app, s), g.find), label = new Map(mf.TRAITS);
  const cards = found.slice(0, g.find.limit).map(({ m, own }) => `<li><button class="sw-foe" data-a="swTake" data-id="${esc(m.id)}"><span class="sw-ct">${esc(m.name)}</span><span class="sub2">CR ${esc(m.cr)} \u00b7 ${esc(m.size)} ${esc(m.type)}</span><span class="sub2">AC ${m.ac} \u00b7 HP ${m.hp}${own ? " \u00b7 Saved" : ""}</span><span class="sw-tags">${[...mf.does(m)].slice(0, 4).map(k => `<i>${label.get(k)}</i>`).join("")}</span></button></li>`).join("");
  return { n: found.length, html: cards + (found.length > g.find.limit ? `<li><button class="btn sm block" data-a="swFindMore">Show more</button></li>` : "") || `<li class="sub2 sw-none">No results.</li>` };
}
export function load(app, s) {
  const g = p.studioState(s), f = g.find, rows = loadRows(app, s), { n, html } = loadCards(app, s);
  const opts = (list, value, any) => `<option value="">${any}</option>${list.map(v => `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(v)}</option>`).join("")}`;
  const select = (key, label, inner) => `<label class="field"><span class="lab">${label}</span><select class="f" data-dmf="g-find:${key}">${inner}</select></label>`;
  const active = f.q || f.does.length || f.min || f.max || f.size || f.type || f.src !== "all";
  const own = rows.some(r => r.own);
  return frame("Load monster", `<div class="sw-body"><aside class="sw-filters" data-keep="filters" aria-label="Filters">
      <input class="f" type="search" id="sw-fq" value="${esc(f.q)}" placeholder="Name, type or CR 5" aria-label="Search monsters" autocomplete="off">
      ${own ? `<div class="seg" role="group" aria-label="Source">${[["all", "All"], ["book", "Bestiary"], ["saved", "Saved"]].map(([k, l]) => `<button data-a="swFindSrc" data-v="${k}" aria-pressed="${f.src === k}">${l}</button>`).join("")}</div>` : ""}
      <h3 class="sw-sub">Does</h3><div class="sw-chips" role="group" aria-label="Does">${mf.TRAITS.map(([k, l]) => p.chip("swFindDoes", k, l, f.does.includes(k))).join("")}</div>
      <div class="grid2">${select("min", "CR from", opts(CRS, f.min, "Any"))}${select("max", "CR to", opts(CRS, f.max, "Any"))}</div>
      <div class="grid2">${select("size", "Size", opts(mf.SIZES, f.size, "Any"))}${select("type", "Type", opts(mf.typesIn(rows), f.type, "Any"))}</div>
      ${select("sort", "Sort by", mf.SORTS.map(([k, l]) => `<option value="${k}"${k === f.sort ? " selected" : ""}>${l}</option>`).join(""))}
      ${active ? `<button class="btn sm" data-a="swFindClear">Clear filters</button>` : ""}</aside>
    <section class="sw-results" data-keep="${esc(JSON.stringify([f.src, f.does, f.min, f.max, f.size, f.type, f.sort]))}" aria-label="Monsters"><ul class="sw-grid">${html}</ul></section></div>`, `<b class="sw-count">${n}</b> found`);
}
