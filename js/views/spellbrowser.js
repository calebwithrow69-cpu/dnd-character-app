// Spell browser (Add spells), Wanted shelf, filter + sort menu, prepare menu and spell loadouts.
import { esc, ICONS, tabBanner, searchBox, modalShell } from "../ui.js";
import { enabledSpells, findByName } from "../data.js";
import { parseList, slotRows } from "../rules.js";
import { listsFor, listPlan } from "../spelllists.js";
import { applyDeltas } from "../equipment.js";
import { tableCounts } from "../progression.js";
import { SCHOOLS, NUMERAL, ROLES, DAMAGE_TYPES, spellFacts, scaleRows, matCost } from "../spellinfo.js";
import { describeArea } from "../areagrid.js";
import { prepStatus } from "../prepsrule.js";
import { spellIcon } from "./spellicon.js";

const SHAPES = ["sphere", "cone", "line", "cube", "cylinder", "emanation"];
const SAVES = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
const TIMES = ["Action", "Bonus", "Reaction", "Other"];
const SORTS = [["level", "Level"], ["name", "Name"], ["school", "School"], ["range", "Range"]];
const cap = s => s[0].toUpperCase() + s.slice(1);

export const sbState = app => app.sb || (app.sb = { tab: "browse", school: [], role: [], shape: [], dmg: [], save: [], time: [], conc: false, ritual: false, hideAdded: false, sort: "level" });
export const sbCount = s => ["school", "role", "shape", "dmg", "save", "time"].reduce((n, k) => n + s[k].length, 0) + (s.conc ? 1 : 0) + (s.ritual ? 1 : 0) + (s.hideAdded ? 1 : 0) + (s.sort !== "level" ? 1 : 0);

const classOf = s => parseList(s.classes);
function matches(sp, s) {
  const f = spellFacts(sp);
  return (!s.school.length || s.school.includes(f.school)) && (!s.role.length || f.roles.some(r => s.role.includes(r)))
    && (!s.shape.length || s.shape.includes(f.shape)) && (!s.dmg.length || f.dmg.some(t => s.dmg.includes(t)))
    && (!s.save.length || s.save.includes(f.save)) && (!s.time.length || s.time.includes(f.time))
    && (!s.conc || f.conc) && (!s.ritual || f.ritual);
}
export function browseList(app) {
  const c = app.char, s = sbState(app), q = (app.pickerQuery || "").trim().toLowerCase();
  const mine = new Set(c.spellcasting.spells.map(x => x.name));
  let list = enabledSpells(app.library, app.campaign);
  if (s.tab === "wanted") { const w = new Set(c.spellWish || []); list = list.filter(x => w.has(x.name)); }
  else list = list.filter(x => app.pickerAllClasses || !classOf(x).length || classOf(x).includes(c.class));
  list = list.filter(x => (!q || x.name.toLowerCase().includes(q)) && (app.pickerLevel == null || x.level === app.pickerLevel) && matches(x, s) && !(s.hideAdded && mine.has(x.name)));
  const by = { name: (a, b) => a.name.localeCompare(b.name), level: (a, b) => a.level - b.level || a.name.localeCompare(b.name),
    school: (a, b) => (a.school || "").localeCompare(b.school || "") || a.level - b.level || a.name.localeCompare(b.name),
    range: (a, b) => spellFacts(a).range - spellFacts(b).range || a.name.localeCompare(b.name) };
  return list.sort(by[s.sort] || by.level);
}

function chips(spf, sp, lean) {
  const out = [];
  if (spf.area) out.push(`<i class="spchip area">${esc(cap(spf.shape))} ${spf.area.r || spf.area.size || spf.area.len} ft</i>`);
  if (!lean) spf.roles.slice(0, 2).forEach(r => out.push(`<i class="spchip">${esc(r)}</i>`));
  if (spf.conc) out.push(`<i class="spchip">Conc.</i>`);
  const mc = matCost(sp);
  if (mc) out.push(`<i class="spchip gold">${mc.gp.toLocaleString("en-US")}${mc.min ? "+" : ""} gp${mc.consumed ? " used" : ""}</i>`);
  return out.join("");
}
export const spellChips = sp => chips(spellFacts(sp), sp, true);
export const spellSubLine = s => [s.school, s.time, s.range].filter(Boolean).join(" \u00b7 ");

function row(app, s, mine, wished) {
  const f = spellFacts(s), has = mine.has(s.name), cmp = (app.spCmp || []).includes(s.name);
  return `<div class="inforow sprow">
    <div class="inforow-top">
      <button class="optcard${has ? " learned" : ""}" data-a="spgOpen" data-name="${esc(s.name)}">
        ${spellIcon(s)}<span class="grow"><b>${esc(s.name)}</b><span>${esc(spellSubLine(s))}</span><span class="spchips">${chips(f, s)}</span></span>
        ${has ? `<span class="lrn">${ICONS.check || "\u2713"}<b>Learned</b></span>` : ""}</button>
      <button class="iconbtn cmpbtn ${cmp ? "on" : ""}" data-a="spCmp" data-name="${esc(s.name)}" aria-pressed="${cmp}" aria-label="Compare: ${esc(s.name)}">${ICONS.sort}</button>
      <button class="iconbtn heart ${wished ? "on" : ""}" data-a="spWish" data-name="${esc(s.name)}" aria-pressed="${wished}" aria-label="Bookmark: ${esc(s.name)}">${ICONS.heart}</button>
    </div>
  </div>`;
}

export function scaleBlock(s) {
  const rows = scaleRows(s);
  if (!rows.length) return "";
  return `<div class="spscale"><b>${s.level ? "By slot level" : "By character level"}</b><div>${rows.map(([k, v]) => `<span><em>${esc(k)}</em>${esc(v)}</span>`).join("")}</div></div>`;
}

export function renderBrowseResults(app, detailFor) {
  const c = app.char, list = browseList(app), mine = new Set(c.spellcasting.spells.map(x => x.name)), wish = new Set(c.spellWish || []);
  if (!list.length) return `<p class="muted small" style="padding:12px 0">${sbState(app).tab === "wanted" ? "No bookmarks" : "No spells match"}</p>`;
  return `<div class="optlist" style="margin-top:4px">${list.slice(0, 60).map(s => row(app, s, mine, wish.has(s.name))).join("")}</div>`
    + (list.length > 60 ? `<p class="muted small" style="padding:10px 0">Showing 60 of ${list.length}</p>` : "");
}

export const maxSpellLevel = c => Math.max(0, ...slotRows(c.class, c.level).map(r => r.level));
export function listCards(app) {
  const c = app.char, known = c.spellcasting.spells.map(x => x.name), pool = enabledSpells(app.library, app.campaign), mx = maxSpellLevel(c);
  return `<div class="optlist">${listsFor(c.class).map(l => { const p = listPlan(l, known, pool, c.class, mx);
    return `<div class="inforow"><div class="inforow-top"><button class="optcard" data-a="spListOpen" data-id="${esc(l.id)}"><span class="grow"><b>${esc(l.name)}</b><span>${esc(l.blurb)}</span><span class="spchips"><i class="spchip">${p.add.length} to add</i><i class="spchip">${p.have.length} owned</i>${p.skip.length ? `<i class="spchip">${p.skip.length} skipped</i>` : ""}</span></span><span class="tag">View</span></button></div></div>`; }).join("")}</div>`;
}
export function renderListPreview(app, id) {
  const c = app.char, l = listsFor(c.class).find(x => x.id === id);
  if (!l) return modalShell("List", `<p>List gone</p>`, `<button class="btn pri" data-a="closeModal">Close</button>`);
  const p = listPlan(l, c.spellcasting.spells.map(x => x.name), enabledSpells(app.library, app.campaign), c.class, maxSpellLevel(c));
  const sec = (t, a, tone) => a.length ? `<h4 class="sbh">${t} (${a.length})</h4><div class="chips">${a.map(n => `<span class="tag ${tone}">${esc(n)}</span>`).join("")}</div>` : "";
  return modalShell(l.name, `<p class="sub2">${esc(l.blurb)}</p>${sec("Add", p.add, "amber")}${sec("Already yours", p.have, "")}
    ${p.skip.length ? `<h4 class="sbh">Skipped (${p.skip.length})</h4><div class="optlist">${p.skip.map(([n, w]) => `<p class="small muted" style="margin:2px 0">${esc(n)} \u00b7 ${esc(w)}</p>`).join("")}</div>` : ""}`,
    `<button class="btn" data-a="closeModal">Back</button><button class="btn pri" data-a="spListApply" data-id="${esc(l.id)}" ${p.add.length ? "" : "disabled"}>Add ${p.add.length}</button>`);
}

function tabsHtml(app, c, s, wn) {
  return `<div class="seg sbtabs" role="group" aria-label="Shelf">
      <button data-a="spTab" data-tab="browse" aria-pressed="${s.tab === "browse"}">Browse</button>
      <button data-a="spTab" data-tab="wanted" aria-pressed="${s.tab === "wanted"}">Bookmarks <em>${wn}</em></button>
      ${listsFor(c.class).length ? `<button data-a="spTab" data-tab="lists" aria-pressed="${s.tab === "lists"}">Lists <em>${listsFor(c.class).length}</em></button>` : ""}</div>`;
}

export function renderBrowserBody(app, detailFor) {
  const c = app.char, s = sbState(app), n = sbCount(s), wn = (c.spellWish || []).length;
  if (s.tab === "lists") return tabsHtml(app, c, s, wn) + `<div class="results">${listCards(app)}</div>`;
  return tabsHtml(app, c, s, wn) + `
    <div class="sbfind">${searchBox("picker", app.pickerQuery, s.tab === "wanted" ? "Search bookmarks" : `Search ${esc(c.class)} spells`)}
      <button class="btn sm ${n ? "pri" : ""}" data-a="spFilterOpen" aria-label="Filter and sort">${ICONS.sort}<span>Filter</span>${n ? `<b class="sbbadge">${n}</b>` : ""}</button></div>
    <div class="seg sblv" role="group" aria-label="Spell level"><button data-a="pickerLevel" data-lv="" aria-pressed="${app.pickerLevel == null}">All</button>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(l => `<button data-a="pickerLevel" data-lv="${l}" aria-pressed="${app.pickerLevel === l}" aria-label="${l ? "Level " + l : "Cantrips"}">${l ? NUMERAL[l] : "\u25cb"}</button>`).join("")}</div>
    <div class="results" id="results-picker">${renderBrowseResults(app, detailFor)}</div>`;
}

const chipGroup = (title, key, vals, cur, label = v => v) => `<h4 class="sbh">${title}</h4><div class="chips">${vals.map(v => `<button class="chipbtn" data-a="spSb" data-k="${key}" data-v="${esc(v)}" aria-pressed="${cur.includes(v)}">${esc(label(v))}</button>`).join("")}</div>`;
export function renderFilterModal(app) {
  const s = sbState(app), c = app.char;
  const body = `<h4 class="sbh">Show</h4><div class="chips">
      <button class="chipbtn" data-a="spFlag" data-v="hideAdded" aria-pressed="${!s.hideAdded}">Learned spells</button>
      <button class="chipbtn" data-a="pickerAllClasses" data-flip="1" aria-pressed="${!!app.pickerAllClasses}">Other class spells</button></div>
    <h4 class="sbh">Sort</h4><div class="seg" role="group" aria-label="Sort">${SORTS.map(([k, l]) => `<button data-a="spSort" data-v="${k}" aria-pressed="${s.sort === k}">${l}</button>`).join("")}</div>
    ${chipGroup("School", "school", SCHOOLS, s.school)}${chipGroup("Role", "role", ROLES, s.role)}${chipGroup("Area", "shape", SHAPES, s.shape, cap)}
    ${chipGroup("Damage", "dmg", DAMAGE_TYPES, s.dmg)}${chipGroup("Saving throw", "save", SAVES, s.save, v => v.slice(0, 3))}${chipGroup("Casting time", "time", TIMES, s.time)}
    <h4 class="sbh">Other</h4><div class="chips">
      <button class="chipbtn" data-a="spFlag" data-v="conc" aria-pressed="${s.conc}">Concentration</button>
      <button class="chipbtn" data-a="spFlag" data-v="ritual" aria-pressed="${s.ritual}">Ritual</button></div>`;
  return modalShell("Filter spells", body, `<button class="btn" data-a="spSbClear">Clear</button><button class="btn pri" data-a="closeModal">Show ${browseList(app).length}</button>`);
}

// ---------- Prepare menu ----------
export function prepLimit(app, c) {
  const cls = (app.library.classes || []).find(x => x.name === c.class), t = cls ? tableCounts(cls, c.level) : null;
  return t && t.prepared != null ? t.prepared : null;
}
export function knownRows(app, c) {
  const L = app.library, pool = enabledSpells(L, app.campaign);
  return c.spellcasting.spells.map(s => ({ ...s, ref: findByName(pool, s.name) || findByName(L.spells, s.name) })).filter(s => s.ref);
}
export function preparedNames(c) { return c.spellcasting.spells.filter(s => s.prepared && !s.always).map(s => s.name); }

const gone = (app, c, l) => { const k = new Set(c.spellcasting.spells.map(s => s.name)); return l.prep.filter(n => !k.has(n)).length; };
export function renderPrepModal(app) {
  const c = app.char, rows = knownRows(app, c).filter(s => s.ref.level > 0);
  const lim = prepLimit(app, c), n = rows.filter(s => s.prepared || s.always).length;
  const q = (app.spPQ || "").trim().toLowerCase(), lv = app.spPLv == null ? null : app.spPLv;
  const levels = [...new Set(rows.map(s => s.ref.level))].sort((a, b) => a - b);
  const shown = rows.filter(s => (lv == null || s.ref.level === lv) && (!q || s.name.toLowerCase().includes(q))).sort((a, b) => a.ref.level - b.ref.level || a.name.localeCompare(b.name));
  const loads = c.spellLoadouts || [];
  const nowP = preparedNames(c), ps = prepStatus(c.class, c.prepBase && c.prepBase.length ? c.prepBase : nowP, nowP);
  const rule = ps ? `<p class="sub2 prepnote ${ps.over ? "over" : ""}">${esc(ps.text)}${ps.limit === Infinity ? "" : ` \u00b7 ${ps.swaps}/${ps.limit} changed`}</p>` : "";
  const body = `${rule}<div class="prepstat ${lim != null && n > lim ? "over" : ""}"><b>${n}${lim != null ? ` / ${lim}` : ""}</b><span>Prepared</span>
      <button class="btn sm" data-a="spPrepAll">All</button><button class="btn sm" data-a="spPrepNone">None</button></div>
    ${searchBox("spprep", app.spPQ, "Search known spells")}
    <div class="seg sblv" role="group" aria-label="Spell level"><button data-a="spPLv" data-lv="" aria-pressed="${lv == null}">All</button>${levels.map(l => `<button data-a="spPLv" data-lv="${l}" aria-pressed="${lv === l}">${NUMERAL[l]}</button>`).join("")}</div>
    <div class="results" id="results-spprep">${prepList(shown)}</div>
    <h4 class="sbh">Prepared lists</h4>
    ${loads.length ? `<div class="optlist">${loads.map(l => `<div class="inforow"><div class="inforow-top"><button class="optcard" data-a="spLoadPreview" data-id="${esc(l.id)}"><span class="grow"><b>${esc(l.name)}</b><span>${l.prep.length} spells${gone(app, c, l) ? ` \u00b7 ${gone(app, c, l)} removed` : ""}</span></span><span class="tag">Apply</span></button>
        <button class="iconbtn" data-a="spLoadDelete" data-id="${esc(l.id)}" aria-label="Delete ${esc(l.name)}">${ICONS.close}</button></div></div>`).join("")}</div>` : `<p class="muted small">No prepared lists</p>`}
    <div class="sbsave"><input class="f" id="sp-lname" maxlength="30" placeholder="List name" autocomplete="off"><button class="btn sm" data-a="spLoadSave" ${loads.length >= 8 ? "disabled" : ""}>Save current</button></div>`;
  return modalShell("Prepare spells", body, `<button class="btn pri" data-a="closeModal">Done</button>`);
}
export function prepList(shown) {
  if (!shown.length) return `<p class="muted small" style="padding:10px 0">No spells</p>`;
  return `<div class="optlist">${shown.map(s => `<div class="inforow"><div class="inforow-top"><button class="optcard prepcard" data-a="${s.always ? "noop" : "spPrepToggle"}" data-name="${esc(s.name)}" aria-pressed="${!!(s.prepared || s.always)}" ${s.always ? "disabled" : ""}>
    ${spellIcon(s.ref)}<span class="grow"><b>${esc(s.name)}${s.always ? " \u2726" : ""}</b><span>${esc(spellSubLine(s.ref))}</span></span><span class="tag ${s.prepared || s.always ? "amber" : ""}">${s.always ? "Always" : s.prepared ? "Prepared" : "Off"}</span></button></div></div>`).join("")}</div>`;
}
export function prepResults(app) {
  const c = app.char, q = (app.spPQ || "").trim().toLowerCase(), lv = app.spPLv == null ? null : app.spPLv;
  return prepList(knownRows(app, c).filter(s => s.ref.level > 0 && (lv == null || s.ref.level === lv) && (!q || s.name.toLowerCase().includes(q))).sort((a, b) => a.ref.level - b.ref.level || a.name.localeCompare(b.name)));
}

export function renderLoadPreview(app, id) {
  const c = app.char, l = (c.spellLoadouts || []).find(x => x.id === id);
  if (!l) return modalShell("Prepared list", `<p>List gone</p>`, `<button class="btn pri" data-a="closeModal">Close</button>`);
  const pool = enabledSpells(app.library, app.campaign), known = new Set(c.spellcasting.spells.map(s => s.name));
  const lvl = n => { const sp = findByName(pool, n) || findByName(app.library.spells, n); return sp ? sp.level : 99; };
  const rows = [...new Set(l.prep)].map(n => ({ n, lv: lvl(n), ok: known.has(n) })).sort((a, b) => a.n.localeCompare(b.n));
  const okN = rows.filter(r => r.ok).length;
  const list = rows.length ? `<div class="pl-list">${rows.map(r => `<div class="pl-row ${r.ok ? "ok" : "no"}"><span class="pl-mark" aria-label="${r.ok ? "Can prepare" : "Not in your spells"}">${r.ok ? "\u2713" : "\u2715"}</span><b>${esc(r.n)}</b><span class="pl-lv">${r.lv === 99 ? "" : r.lv ? "Level " + r.lv : "Cantrip"}</span></div>`).join("")}</div>
    <p class="sub2 pl-key"><span class="pl-mark ok">\u2713</span> in your spells \u00b7 <span class="pl-mark no">\u2715</span> not in your spells, skipped</p>` : `<p class="muted small">Empty list</p>`;
  return modalShell(l.name, `<p class="sub2">${okN} of ${rows.length} can be prepared</p>${list}`,
    `<button class="btn" data-a="closeModal">Back</button><button class="btn pri" data-a="spLoadApply" data-id="${esc(l.id)}">Apply</button>`);
}

// ---------- Wizard: scribe spells into the spellbook ----------
export const SCRIBE_GP = 50, SCRIBE_HOURS = 2;
export function scrollSpell(it, pool) {
  const m = /^(?:Spell Scroll\s*[(:,\-\u2013]\s*|Scroll of\s+)(.+?)\)?$/i.exec(String((it && it.name) || "").trim());
  return m ? findByName(pool, m[1].trim()) || null : null;
}
const scribable = (c, sp, known, mx) => sp.level >= 1 && sp.level <= mx && !known.has(sp.name) && classOf(sp).includes("Wizard");
export const scribeCost = sp => ({ gp: SCRIBE_GP * sp.level, hours: SCRIBE_HOURS * sp.level });
export const canPay = (c, gp) => !!applyDeltas(c.coins || {}, { gp: -gp }) && Object.values(applyDeltas(c.coins || {}, { gp: -gp })).every(v => v >= 0);

export function renderScribe(app) {
  const c = app.char, pool = enabledSpells(app.library, app.campaign), known = new Set(c.spellcasting.spells.map(x => x.name)), mx = maxSpellLevel(c);
  const q = (app.scQ || "").trim().toLowerCase();
  const scrolls = (c.inventory || []).map(it => [it, scrollSpell(it, pool)]).filter(([, sp]) => sp && scribable(c, sp, known, mx));
  const row = (sp, scrollId) => { const k = scribeCost(sp); return `<div class="inforow"><div class="inforow-top"><button class="optcard" data-a="scribeAsk" data-name="${esc(sp.name)}" ${scrollId ? `data-scroll="${esc(scrollId)}"` : ""}>
    ${spellIcon(sp)}<span class="grow"><b>${esc(sp.name)}</b><span>${esc(spellSubLine(sp))}</span><span class="spchips"><i class="spchip">${k.gp} gp</i><i class="spchip">${k.hours} h</i></span></span><span class="tag amber">Scribe</span></button></div></div>`; };
  const book = pool.filter(sp => scribable(c, sp, known, mx) && (!q || sp.name.toLowerCase().includes(q))).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  return `<h4 class="sbh">From scrolls in your bag</h4>${scrolls.length ? `<div class="optlist">${scrolls.map(([it, sp]) => row(sp, it.id)).join("")}</div>` : `<p class="muted small">No named scrolls</p>`}
    <h4 class="sbh">From another spellbook</h4>${searchBox("scribe", app.scQ, "Search Wizard spells")}
    <div class="results" id="results-scribe">${scribeBook(book)}</div>`;
  function scribeBook(list) { return list.length ? `<div class="optlist">${list.slice(0, 40).map(sp => row(sp, "")).join("")}</div>` : `<p class="muted small" style="padding:10px 0">No spells</p>`; }
}
export function scribeResults(app) {
  const c = app.char, pool = enabledSpells(app.library, app.campaign), known = new Set(c.spellcasting.spells.map(x => x.name)), mx = maxSpellLevel(c), q = (app.scQ || "").trim().toLowerCase();
  const list = pool.filter(sp => scribable(c, sp, known, mx) && (!q || sp.name.toLowerCase().includes(q))).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  return list.length ? `<div class="optlist">${list.slice(0, 40).map(sp => { const k = scribeCost(sp); return `<div class="inforow"><div class="inforow-top"><button class="optcard" data-a="scribeAsk" data-name="${esc(sp.name)}">${spellIcon(sp)}<span class="grow"><b>${esc(sp.name)}</b><span>${esc(spellSubLine(sp))}</span><span class="spchips"><i class="spchip">${k.gp} gp</i><i class="spchip">${k.hours} h</i></span></span><span class="tag amber">Scribe</span></button></div></div>`; }).join("")}</div>` : `<p class="muted small" style="padding:10px 0">No spells</p>`;
}
export function renderScribeConfirm(app, m) {
  const c = app.char, sp = findByName(enabledSpells(app.library, app.campaign), m.name) || findByName(app.library.spells, m.name);
  if (!sp) return modalShell("Scribe", `<p>Spell gone</p>`, `<button class="btn pri" data-a="closeModal">Close</button>`);
  const k = scribeCost(sp), ok = canPay(c, k.gp), gp = (c.coins && c.coins.gp) || 0;
  return modalShell(`Scribe ${sp.name}`, `<div class="scribe">${spellIcon(sp, "big")}<dl class="kv"><dt>Level</dt><dd>${sp.level}</dd><dt>Time</dt><dd>${k.hours} hours</dd><dt>Cost</dt><dd>${k.gp} gp (you have ${gp})</dd>
      ${m.scroll ? `<dt>Scroll</dt><dd>Used up. This cannot be undone.</dd>` : `<dt>Source</dt><dd>Another spellbook</dd>`}</dl></div>${ok ? "" : `<p class="small" style="color:var(--red)">Not enough coins</p>`}`,
    `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="scribeGo" ${ok ? "" : "disabled"}>Scribe</button>`);
}

// ---------- Spell glossary page ----------
export function spellBanner(app, c) {
  return tabBanner("openGlossary", ICONS.spell, "Spell glossary");
}
export function renderSpellPage(app, detailFor) {
  if (app.spgView) return renderSpellDetail(app, app.spgView, detailFor);
  const cmp = app.spCmp || [];
  return `<div class="spg-page">${renderBrowserBody(app, detailFor)}
    ${cmp.length ? `<div class="cmpbar"><b>${cmp.length}</b><span>selected</span><button class="btn sm" data-a="spCmpClear">Clear</button><button class="btn sm pri" data-a="spCmpOpen" ${cmp.length < 2 ? "disabled" : ""}>Compare</button></div>` : ""}</div>`;
}
export function renderSpellDetail(app, name, detailFor) {
  const c = app.char, sp = findByName(enabledSpells(app.library, app.campaign), name) || findByName(app.library.spells, name);
  if (!sp) return `<div class="spg-page"><button class="btn sm" data-a="spgBack">Back</button><p class="muted">Spell not found</p></div>`;
  const f = spellFacts(sp), has = c.spellcasting.spells.some(x => x.name === sp.name), wished = (c.spellWish || []).includes(sp.name), cmp = (app.spCmp || []).includes(sp.name);
  const mc = matCost(sp), cls = classOf(sp).includes(c.class);
  return `<div class="spg-page spg-detail">
    <button class="btn sm ghost" data-a="spgBack">${ICONS.back || ""}<span>Glossary</span></button>
    <header class="spg-hd">${spellIcon(sp, "big")}<div><h2>${esc(sp.name)}</h2><p>${sp.level ? "Level " + sp.level : "Cantrip"} ${esc(sp.school || "")}${sp.ritual ? " \u00b7 ritual" : ""}</p><div class="spchips">${chips(f)}</div></div></header>
    <div class="spg-act">
      <button class="btn pri" data-a="spLearn" data-name="${esc(sp.name)}" ${has ? "disabled" : ""}>${has ? "Learned" : "Learn spell"}</button>
      <button class="btn ${wished ? "pri" : ""}" data-a="spWish" data-name="${esc(sp.name)}" aria-pressed="${wished}">${ICONS.heart}<span>${wished ? "Bookmarked" : "Bookmark"}</span></button>
      <button class="btn ${cmp ? "pri" : ""}" data-a="spCmp" data-name="${esc(sp.name)}" aria-pressed="${cmp}">${ICONS.sort}<span>Compare</span></button>
    </div>
    ${cls ? "" : `<p class="small muted">Not on the ${esc(c.class)} list</p>`}
    ${detailFor(app, "spell", sp.name).body}
    ${mc ? `<p class="small muted">Material cost: ${mc.gp.toLocaleString()}${mc.min ? "+" : ""} gp${mc.consumed ? ", used up when cast" : ", not used up"}</p>` : ""}
    ${scaleBlock(sp)}</div>`;
}
export function renderCompare(app) {
  const names = app.spCmp || [], pool = enabledSpells(app.library, app.campaign);
  const sps = names.map(n => findByName(pool, n) || findByName(app.library.spells, n)).filter(Boolean);
  const rows = [["Level", sp => sp.level ? sp.level : "Cantrip"], ["School", sp => sp.school], ["Casting time", sp => sp.time], ["Range", sp => sp.range], ["Duration", sp => (sp.conc && !/^concentration/i.test(sp.dur || "") ? "Concentration, " : "") + (sp.dur || "")],
    ["Area", sp => { const a = spellFacts(sp).area; return a ? describeArea(a) : "None"; }], ["Damage", sp => spellFacts(sp).dmg.join(", ") || "None"], ["Save", sp => spellFacts(sp).save || "None"],
    ["Role", sp => spellFacts(sp).roles.join(", ")], ["Components", sp => sp.comp], ["Ritual", sp => sp.ritual ? "Yes" : "No"]];
  return modalShell("Compare spells", `<div class="cmptab" style="--n:${sps.length}"><div class="cmphd"><span></span>${sps.map(sp => `<div>${spellIcon(sp, "small")}<b>${esc(sp.name)}</b></div>`).join("")}</div>
    ${rows.map(([k, fn]) => `<div class="cmprow"><em>${k}</em>${sps.map(sp => `<div>${esc(String(fn(sp) ?? ""))}</div>`).join("")}</div>`).join("")}</div>`, `<button class="btn pri" data-a="closeModal">Done</button>`, "cmpm");
}
