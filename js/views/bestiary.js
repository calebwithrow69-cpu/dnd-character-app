// DM mode Bestiary tab: filters, creature list, encounter bar, stat block pane (laptop), pins, tags and notes. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as dm from "../dmmode.js";
import * as bs from "../bestiary.js";
import { bestiary, monsterIndex } from "./dmmode.js";
import { statBlock } from "./statblock.js";

const fmt = n => Number(n).toLocaleString("en-US");
export const wide = () => typeof window !== "undefined" && window.innerWidth >= 1100;
export const bestUi = () => ({ crMin: "", crMax: "", mtype: "", size: "", src: "all", tag: "", traits: [], sort: "cr", desc: false, view: "all", deep: false, filters: false, bsel: "", draw: [], diff: "moderate" });
export const found = (app, s) => bs.filterBestiary(bestiary(app), s.ui, s.d.marks);
const opt = (v, l, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? " selected" : ""}>${esc(l)}</option>`;
const sel = (key, label, opts, cur) => `<label class="field"><span class="lab">${label}</span><select class="f" data-dmf="b-${key}">${opts.map(o => opt(o[0], o[1], cur)).join("")}</select></label>`;
const chip = (a, v, label, on) => `<button class="chip chipbtn" data-a="${a}" data-v="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;

function encounterBar(app, s) {
  const d = s.d, ui = s.ui, picks = d.enc.picks.map(p => ({ p, c: dm.pickCreature(d, p) })).filter(x => x.c);
  const levels = dm.encounterLevels(d), xp = dm.encounterXp(d), r = dm.rate(levels, xp);
  const warn = bs.cautions(levels, picks.map(x => ({ qty: x.p.qty, cr: x.c.cr })));
  const live = d.combat && !d.combat.over;
  return `<section class="panel bst-enc"><div class="panel-head"><h2>Encounter</h2><span class="chip dmrate ${r.tier}">${xp ? esc(r.label) + " \u00b7 " + fmt(xp) + " XP" : "Empty"}</span></div><div class="panel-body stack">
    ${picks.length ? `<div class="bst-picks">${picks.map(({ p, c }) => { const at = `data-id="${esc(p.cid)}"${p.boss ? ` data-boss="1"` : ""}`;
      return `<span class="bst-pick"><span>${p.boss ? "Boss: " : ""}${esc(c.name)}</span><button class="iconbtn" data-a="dmPickQty" ${at} data-v="-1" aria-label="Fewer ${esc(c.name)}">${ICONS.minus}</button><b>${p.qty}</b><button class="iconbtn" data-a="dmPickQty" ${at} data-v="1" aria-label="More ${esc(c.name)}">${ICONS.plus}</button></span>`; }).join("")}</div>` : ""}
    ${warn.length ? `<p class="bst-warn" role="status">${warn.map(esc).join(" \u00b7 ")}</p>` : ""}
    <div class="bst-row">
      <span class="seg" role="group" aria-label="Difficulty">${dm.DIFFS.map(([v, l]) => `<button data-a="dmBDiff" data-v="${v}" aria-pressed="${ui.diff === v}">${l}</button>`).join("")}</span>
      <button class="btn sm" data-a="dmBBuild">Random group</button>
      ${picks.length ? `<button class="btn sm ghost" data-a="dmEncClear">Clear</button>${live ? `<button class="btn sm pri" data-a="dmEncToCombat">Add all to fight</button>` : `<button class="btn sm pri" data-a="dmTab" data-v="combat">Fight setup</button>`}` : ""}
    </div>
    ${picks.length ? `<div class="dmsave"><label class="field"><span class="lab">Name</span><input class="f" id="dm-encname" maxlength="60" placeholder="Cave ambush" data-enter="dmEncSave"></label><button class="btn sm" data-a="dmEncSave">Save</button></div>` : ""}
    ${d.encs.length ? `<label class="field"><span class="lab">Saved encounters</span><select class="f" data-dmf="b-load"><option value="">Load...</option>${d.encs.map(e => opt(e.id, e.name + " (" + e.picks.reduce((n, p) => n + p.qty, 0) + ")", "")).join("")}</select></label>` : ""}
  </div></section>`;
}

function filters(app, s, all) {
  const ui = s.ui, crs = [["", "Any"]].concat(dm.CRS.map(c => [c, c]));
  const books = [...new Set(all.map(m => m.book))].sort();
  const tags = [...new Set([].concat(...Object.values(s.d.marks).map(m => m.tags)))].sort();
  const n = [ui.crMin, ui.crMax, ui.mtype, ui.size, ui.tag, ui.src !== "all"].filter(Boolean).length + ui.traits.length;
  return `<div class="panel"><div class="panel-body stack">
    <div class="search">${ICONS.search}<input class="f" type="search" id="dm-q" value="${esc(ui.q)}" placeholder="Search creatures" autocomplete="off" aria-label="Search creatures"></div>
    <div class="bst-row">
      <span class="seg" role="group" aria-label="List">${[["all", "All"], ["pins", "Pinned"]].map(([v, l]) => `<button data-a="dmBView" data-v="${v}" aria-pressed="${ui.view === v}">${l}</button>`).join("")}</span>
      <button class="btn sm" data-a="dmBFilters" aria-expanded="${ui.filters}">Filters${n ? " (" + n + ")" : ""}</button>
      ${chip("dmBDeep", "", "Search abilities", ui.deep)}
      ${n || ui.q ? `<button class="btn sm ghost" data-a="dmBReset">Reset</button>` : ""}
    </div>
    ${ui.filters ? `<div class="bst-grid">
      ${sel("crMin", "CR from", crs, ui.crMin)}${sel("crMax", "CR to", crs, ui.crMax)}
      ${sel("mtype", "Type", [["", "Any"]].concat(dm.monsterTypes(all).map(t => [t, t])), ui.mtype)}
      ${sel("size", "Size", [["", "Any"]].concat(bs.SIZES.map(t => [t, t])), ui.size)}
      ${sel("src", "Book", [["all", "Any"]].concat(books.map(t => [t, t])), ui.src)}
      ${sel("tag", "Tag", [["", "Any"]].concat(tags.map(t => [t, t])), ui.tag)}
    </div><div class="dmchips" role="group" aria-label="Traits">${bs.TRAITS.map(([v, l]) => chip("dmBTrait", v, l, ui.traits.includes(v))).join("")}</div>` : ""}
  </div></div>`;
}

const meta = m => `CR ${esc(m.cr || "?")}${m.type ? " \u00b7 " + esc(m.size ? m.size + " " : "") + esc(m.type) : ""} \u00b7 ${fmt(m.xp)} XP \u00b7 AC ${m.ac} \u00b7 HP ${m.hp}`;
function row(s, m, top, live) {
  const mk = s.d.marks[m.id], id = esc(m.id);
  return `<div class="rowline dmmrow bst-item${s.ui.bsel === m.id && wide() ? " on" : ""}">
    <button class="iconbtn bst-pin" data-a="dmBPin" data-id="${id}" aria-pressed="${!!(mk && mk.pin)}" aria-label="Pin ${esc(m.name)}">${mk && mk.pin ? "\u2605" : "\u2606"}</button>
    <button class="nm dmcname" data-a="dmBOpen" data-id="${id}"><span>${esc(m.name)}${m.book === "Mine" ? `<i class="tag">Mine</i>` : ""}${bs.crNum(m.cr) > top ? `<i class="tag boss">High CR</i>` : ""}</span>
      <span class="sub2">${meta(m)}</span>${mk && (mk.tags.length || mk.note) ? `<span class="sub2 bst-mine">${esc(mk.tags.join(", "))}${mk.tags.length && mk.note ? " \u00b7 " : ""}${esc(mk.note)}</span>` : ""}</button>
    <span class="bst-acts">${live ? `<button class="btn sm" data-a="dmBFight" data-id="${id}" aria-label="Add ${esc(m.name)} to fight">Fight</button>` : ""}<button class="btn sm pri" data-a="dmPickAddId" data-id="${id}" aria-label="Add ${esc(m.name)} to encounter">Add</button></span></div>`;
}

// Pin, habitats, own tags and a note for one creature. Used by the pane and the stat block window.
export function markBox(s, id) {
  const mk = s.d.marks[id] || { tags: [], note: "" };
  const tags = [...new Set(bs.HABITATS.concat(mk.tags))];
  return `<details class="bst-marks"${mk.tags.length || mk.note ? " open" : ""}><summary>Tags and notes</summary><div class="stack">
    <div class="dmchips">${tags.map(t => `<button class="chip chipbtn" data-a="dmBTag" data-id="${esc(id)}" data-v="${esc(t)}" aria-pressed="${mk.tags.includes(t)}">${esc(t)}</button>`).join("")}</div>
    <div class="dmsave"><label class="field"><span class="lab">New tag</span><input class="f" id="dm-newtag" maxlength="24" autocomplete="off" data-enter="dmBTagNew"></label><button class="btn sm" data-a="dmBTagNew" data-id="${esc(id)}">Add tag</button></div>
    <label class="field"><span class="lab">Session note</span><textarea class="f" rows="2" maxlength="600" data-dmf="b-note" data-id="${esc(id)}">${esc(mk.note)}</textarea></label></div></details>`;
}

function pane(app, s, list) {
  const m = list.find(x => x.id === s.ui.bsel) || bestiary(app).find(x => x.id === s.ui.bsel);
  if (!m) return `<aside class="bst-pane"><div class="empty"><h3>No creature open</h3></div></aside>`;
  const id = esc(m.id), pin = s.d.marks[m.id] && s.d.marks[m.id].pin, live = s.d.combat && !s.d.combat.over;
  return `<aside class="bst-pane" aria-label="${esc(m.name)}"><div class="bst-row">
      <button class="btn sm pri" data-a="dmPickAddId" data-id="${id}">Add to encounter</button>${live ? `<button class="btn sm" data-a="dmBFight" data-id="${id}">Add to fight</button>` : ""}
      <button class="btn sm" data-a="dmBPin" data-id="${id}" aria-pressed="${!!pin}">${pin ? "Pinned" : "Pin"}</button>
      <button class="btn sm ghost" data-a="dmMonOpen" data-id="${id}">Open window</button></div>
    ${markBox(s, m.id)}
    ${m.block ? statBlock(app, s, m.block, null) : `<p class="sub2">${meta(m)}</p>`}</aside>`;
}

export function renderBestiary(app, s) {
  const ui = s.ui, all = bestiary(app), list = bs.filterBestiary(all, ui, s.d.marks), shown = list.slice(0, ui.limit);
  const top = bs.avgLevel(dm.encounterLevels(s.d)), live = !!(s.d.combat && !s.d.combat.over);
  const lib = ((app.library && app.library.monsters) || []).length;
  const draw = ui.draw.map(id => all.find(m => m.id === id)).filter(Boolean);
  const empty = !lib && !all.length ? "The bestiary comes with the rules." : ui.view === "pins" ? "Nothing pinned." : "No matches.";
  return `<div class="bst"><div class="bst-main">
    ${encounterBar(app, s)}
    ${filters(app, s, all)}
    ${draw.length ? `<div class="panel"><div class="panel-head"><h2>Ideas</h2><span class="bst-row"><button class="btn sm" data-a="dmBDraw">Reroll</button><button class="btn sm ghost" data-a="dmBDrawClear">Close</button></span></div><div class="panel-body flush">${draw.map(m => row(s, m, top, live)).join("")}</div></div>` : ""}
    <div class="panel"><div class="panel-head bst-head"><h2>${list.length} ${list.length === 1 ? "creature" : "creatures"}</h2><span class="bst-row">
      <select class="f bst-sort" data-dmf="b-sort" aria-label="Sort by">${bs.SORTS.map(o => opt(o[0], o[1], ui.sort)).join("")}</select>
      <button class="btn sm" data-a="dmBDir" aria-label="${ui.desc ? "Descending" : "Ascending"}">${ui.desc ? "\u2193" : "\u2191"}</button>
      <button class="btn sm" data-a="dmBDraw"${list.length ? "" : " disabled"}>Draw 3</button><button class="btn sm" data-a="dmCreatureNew">New</button></span></div>
      <div class="panel-body flush">${shown.length ? shown.map(m => row(s, m, top, live)).join("") : `<p class="sub2 bst-none">${empty}</p>`}</div></div>
    ${list.length > shown.length ? `<button class="btn block" data-a="dmMore">Show more (${list.length - shown.length})</button>` : ""}
  </div>${wide() ? pane(app, s, list) : ""}</div>`;
}
