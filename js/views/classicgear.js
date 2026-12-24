// Classic sheet, Gear tab: a plain list of what you carry (weight, quantity), an "Equipped" summary
// on top, coins below, and the selected item's details off to the side on a wide screen. No paper doll;
// that is the Advanced sheet's tool. Equipping still uses the same body slots underneath. ASCII only.
import { esc, ICONS, formatText } from "../ui.js";
import { allWeapons } from "../data.js";
import { refOf, chosen } from "./magicview.js";
import { needsSetup, setupGroups, isDrink } from "../magic.js";
import { hasPowers } from "../itemactions.js";
import { loadoutsOf } from "./loadout.js";
import { packBody, isPack, contentsOf } from "./packview.js";
import { isContainer, stashOf, usage } from "../containers.js";
import { SLOTS, itemById, fitsOk, slotOf, slotsOf, wearKind, attunedCount, itemCategory, isConsumable } from "../gear.js";
import { unitWeight, fmtLb, qtyOf, carried, weightBreakdown, isEstimate } from "../weights.js";
import { fmtMod, weaponNumbers } from "../rules.js";
import { shopBanner, coinsPanel, weightBar, sortedInventory, SORTS, CAT_GLYPH, acBody } from "./sheet.js";

const slotLabel = k => (SLOTS.find(s => s.key === k) || { label: k }).label;
const where = (c, id) => slotsOf(c, id).map(slotLabel).join(" + ");

function summary(app, c, d) {
  const ls = loadoutsOf(c);
  const slots = SLOTS.map(sl => { const it = itemById(c, c.equipment && c.equipment[sl.key]);
    return `<button class="cg-slot ${it ? "on" : ""}" data-a="slotTap" data-slot="${sl.key}" aria-label="${esc(sl.label)}: ${it ? esc(it.name) : "empty"}"><span>${esc(sl.label)}</span><b>${it ? esc(it.name) : "Empty"}</b></button>`; }).join("");
  return `<div class="panel cg-sum"><div class="panel-head"><h2>Equipped</h2><button class="btn sm" data-a="loadoutsMenu">Loadouts${ls.length ? ` \u00b7 ${ls.length}` : ""}</button></div>
    <div class="panel-body stack"><div class="cg-stats"><div><span>Armor class</span><b>${d.ac}</b></div><div><span>Attuned</span><b>${attunedCount(c)}/3</b></div><div><span>Items</span><b>${c.inventory.length}</b></div></div>
      ${weightBar(c)}${breakdown(c)}<div class="cg-slots">${slots}</div></div></div>`;
}

const FILTERS = [["all", "All"], ["eq", "Equipped"], ["cons", "Consumables"], ["att", "Attunement"], ["heavy", "10 lb +"]];

// Where the weight goes: one bar split by kind of item, the heaviest stacks, and a way to reach items with no weight.
function breakdown(c) {
  const b = weightBreakdown(c, itemCategory);
  if (!b.rows.length && !b.unknown.length) return "";
  const top = b.rows.slice(0, 5), pct = r => Math.max(1, Math.round(r.lb / b.total * 100)), shade = i => `color-mix(in srgb,var(--amber) ${100 - i * 17}%,var(--panel2))`;
  return `<details class="cg-wb"><summary>Weight breakdown</summary>
    ${b.rows.length ? `<div class="wb-bar" role="img" aria-label="${esc(top.map(r => `${r.key} ${fmtLb(r.lb)}`).join(", "))}">${top.map((r, i) => `<i style="flex:${r.lb};background:${shade(i)}"></i>`).join("")}</div>
    <div class="wb-rows">${top.map((r, i) => `<div><span class="dot" style="background:${shade(i)}"></span><span>${esc(r.key === "coins" ? "Coins" : r.key.charAt(0).toUpperCase() + r.key.slice(1))}</span><b>${fmtLb(r.lb)}</b><em>${pct(r)}%</em></div>`).join("")}</div>` : ""}
    ${b.heaviest.length ? `<div class="wb-heavy"><span class="lab">Heaviest</span>${b.heaviest.map(x => `<button class="wb-h" data-a="gearSel" data-id="${esc(x.it.id)}"><span>${esc(x.it.name)}${qtyOf(x.it) > 1 ? ` \u00d7${qtyOf(x.it)}` : ""}</span><b>${fmtLb(x.lb)}</b></button>`).join("")}</div>` : ""}
    ${b.unknown.length ? `<button class="chipbtn" data-a="bagFilter" data-k="noweight">${b.unknown.length} without weight</button>` : ""}</details>`;
}
// What a search finds inside a pack: the contents lines whose name matches.
const inside = (app, it, q) => q ? [...(contentsOf(app, it) || []), ...stashOf(it).map(s => ({ name: s.item.name }))].filter(x => x.name.toLowerCase().includes(q)) : [];
function visibleItems(app, c) {
  const q = (app.bagQ || "").trim().toLowerCase(), f = app.bagFilter || "all";
  return sortedInventory(app, c).filter(it => {
    if (q && !it.name.toLowerCase().includes(q) && !inside(app, it, q).length) return false;
    if (f === "eq") return !!slotOf(c, it.id);
    if (f === "cons") return isConsumable(it);
    if (f === "att") return !!it.attune;
    if (f === "heavy") return (unitWeight(it) ?? 0) * qtyOf(it) >= 10;
    if (f === "noweight") return unitWeight(it) == null;
    return true;
  });
}

function listPanel(app, c) {
  const items = visibleItems(app, c), grouped = (app.bagSort || "type") === "type";
  let lastCat = null;
  const rows = items.map(it => {
    const k = slotOf(c, it.id), cat = itemCategory(it), u = unitWeight(it), q = qtyOf(it), pk = isPack(app, it), hits = inside(app, it, (app.bagQ || "").trim().toLowerCase());
    const open = pk && ((app.pkFold || {})[it.id] || hits.length > 0);
    let head = "";
    if (grouped && cat !== lastCat) { lastCat = cat; const same = items.filter(x => itemCategory(x) === cat), wt = same.reduce((t, x) => t + (unitWeight(x) ?? 0) * (x.qty == null ? 1 : x.qty), 0); head = `<div class="cg-grp"><span>${esc(cat)} \u00b7 ${same.length}</span><span>${fmtLb(wt)}</span></div>`; }
    return head + `<button class="bl-row cg-row ${k ? "equipped" : ""} ${app.gearSel === it.id ? "selected" : ""} ${it.qty ? "" : "empty"} cat-${cat}" data-a="gearSel" data-id="${esc(it.id)}">
      <span class="bag-ic">${ICONS[CAT_GLYPH[cat] || "flask"]}</span>
      <span class="bl-nm"><b>${esc(it.name)}</b>${k ? `<span class="tag amber">Equipped</span>` : ""}${it.attuned ? `<span class="tag blue">Attuned</span>` : ""}${needsSetup(it, allWeapons(app.library, app.campaign)) ? `<span class="tag red">Choose ${esc(setupGroups(it, allWeapons(app.library, app.campaign))[0].label.toLowerCase())}</span>` : ""}${isContainer(it) ? `<span class="tag">${stashOf(it).reduce((t, x) => t + qtyOf(x.item), 0)} inside</span>` : ""}${pk ? `<span class="tag fold" role="button" tabindex="0" data-a="pkFold" data-id="${esc(it.id)}" aria-expanded="${!!open}" aria-label="${esc(it.name)} contents">${(contentsOf(app, it) || []).length} items ${open ? "\u25b4" : "\u25be"}</span>` : ""}${hits.length ? `<span class="tag blue">${esc(hits.map(x => x.name).join(", "))} inside</span>` : ""}</span>
      <span class="q">${q !== 1 ? "\u00d7" + q : ""}</span>
      <span class="w" ${isEstimate(it) ? 'title="Estimate"' : ""}>${u == null ? "\u2013" : (isEstimate(it) ? "~" : "") + fmtLb(u * q)}${u != null && q !== 1 ? `<small>${fmtLb(u)} each</small>` : ""}</span>
    </button>${open ? `<div class="cg-pk">${packBody(app, c, it)}</div>` : ""}${isContainer(it) && hits.length ? `<button class="cg-pk st-hit" data-a="stashOpen" data-id="${esc(it.id)}">Inside: ${esc(hits.slice(0, 4).map(h => h.name).join(", "))}</button>` : ""}`;
  }).join("");
  return `<div class="panel cg-list"><div class="panel-head"><h2>Items <span class="sub2">${c.inventory.length}</span></h2>
    <span class="btnrow"><select class="f sortsel" data-a="bagSort" aria-label="Sort items">${SORTS.map(([v, l]) => `<option value="${v}" ${(app.bagSort || "type") === v ? "selected" : ""}>Sort: ${l}</option>`).join("")}</select>
      <button class="btn sm" data-a="openPicker" data-picker="items">Add</button></span></div>
    <div class="panel-body"><input class="f" id="bag-q" type="search" placeholder="Search items" value="${esc(app.bagQ || "")}" autocomplete="off" aria-label="Search items">
      <div class="cg-filters">${[...FILTERS, ...(carried(c).unknown || (app.bagFilter === "noweight") ? [["noweight", "No weight"]] : [])].map(([k, l]) => `<button class="chipbtn" data-a="bagFilter" data-k="${k}" aria-pressed="${(app.bagFilter || "all") === k}">${l}</button>`).join("")}</div>
      ${items.length ? `<div class="bag-list cg-rows"><div class="bl-head" aria-hidden="true"><span></span><span>Item</span><span class="q">Qty</span><span class="w">Weight</span></div>${rows}</div>` : `<p class="muted small" style="padding:12px 0">${c.inventory.length ? "No items match." : "You are not carrying anything yet."}</p>`}</div></div>`;
}

// Detail pane lines for a container: what is inside and how full each compartment is.
function stashGlance(it) {
  const u = usage(it); if (!u) return "";
  return `<div class="st-glance"><span class="lab">Inside</span>${u.comps.map(cp => `<div><span>${esc(cp.label)}</span><b>${cp.unit === "n" ? Math.round(cp.used) + (cp.cap == null ? "" : " / " + cp.cap) : fmtLb(cp.used) + (cp.cap == null ? "" : " / " + cp.cap + " lb")}</b></div>`).join("")}<small>Contents do not add to your carried weight.</small></div>`;
}

// The read-only part of an item's detail (type/weight/qty, attack line, rules text, notes, contents). Shared by the
// laptop detail pane and the phone item window.
export function detailInfo(app, c, it) {
  const cat = itemCategory(it), u = unitWeight(it), q = qtyOf(it);
  const ref = refOf(app, it);
  const w = it.weapon, n = w ? weaponNumbers(w, c) : null;
  return `<div class="cvals three"><div class="cval"><span>Type</span><b>${esc(cat.charAt(0).toUpperCase() + cat.slice(1))}</b></div><div class="cval"><span>Weight</span><b ${isEstimate(it) ? 'title="Estimate"' : ""}>${u == null ? "\u2013" : (isEstimate(it) ? "~" : "") + fmtLb(u * q)}</b></div><div class="cval"><span>Quantity</span><b class="qstep"><button class="iconbtn" data-a="qtyStep" data-n="-1" data-id="${esc(it.id)}" aria-label="One fewer" ${q <= 0 ? "disabled" : ""}>\u2212</button>${q}<button class="iconbtn" data-a="qtyStep" data-n="1" data-id="${esc(it.id)}" aria-label="One more">+</button></b></div></div>
      ${w ? `<p class="small"><b>${fmtMod(n.toHit)}</b> to hit \u00b7 <b>${esc(n.dice)}${n.dmgMod ? (n.dmgMod > 0 ? "+" : "") + n.dmgMod : ""}</b> ${esc(w.dtype || "")}${w.props ? ` \u00b7 ${esc(w.props)}` : ""}</p>` : ""}
      ${ref && ref.text ? `<div class="cg-text">${formatText(ref.text)}</div>` : (it.notes ? "" : `<p class="muted small">No description on file.</p>`)}
      ${it.notes ? `<p class="small"><b>Notes.</b> ${esc(it.notes)}</p>` : ""}
      ${isPack(app, it) ? packBody(app, c, it) : ""}
      ${isContainer(it) ? stashGlance(it) : ""}`;
}

function detailPanel(app, c) {
  const it = app.gearSel ? itemById(c, app.gearSel) : null;
  if (!it) return `<aside class="panel cg-detail"><div class="panel-body"><p class="muted small">Select an item to read about it and use it here.</p></div></aside>`;
  const kind = wearKind(it), k = slotOf(c, it.id), cat = itemCategory(it), u = unitWeight(it), q = qtyOf(it);
  const ref = refOf(app, it);
  const fitSlot = SLOTS.map(s => s.key).find(s => !c.equipment[s] && fitsOk(it, s, c)) || SLOTS.map(s => s.key).find(s => fitsOk(it, s, c));
  const consumable = isConsumable(it);
  const w = it.weapon, n = w ? weaponNumbers(w, c) : null;
  const btn = (a, label, cls = "") => `<button class="btn sm ${cls}" data-a="${a}" data-id="${esc(it.id)}">${label}</button>`;
  return `<aside class="panel cg-detail"><div class="panel-head"><h2>${esc(it.name)}</h2>${k ? `<span class="tag amber">${esc(where(c, it.id))}</span>` : ""}</div>
    <div class="panel-body stack">
      <div class="btnrow">
        ${k ? btn("unequip", "Take off") : kind && fitSlot ? `<button class="btn sm pri" data-a="equipHere" data-id="${esc(it.id)}" data-slot="${esc(fitSlot)}">Equip</button>` : ""}
        ${needsSetup(it, allWeapons(app.library, app.campaign)) ? btn("itemSetup", "Choose " + esc(setupGroups(it, allWeapons(app.library, app.campaign)).map(g => g.label.toLowerCase()).join(" and ")), "pri") : ""}
        ${hasPowers(it) ? btn("itemUse", isDrink(it) ? "Use" : "Powers", "pri") : ""}
        ${isContainer(it) ? btn("stashOpen", "Open", "pri") : ""}
        ${it.attune ? btn("ctxAttune", it.attuned ? "End attunement" : "Attune") : ""}
        ${consumable && !hasPowers(it) ? btn("useItem", "Use one") : ""}
        ${w ? `<button class="btn sm pri" data-a="attackRoll" data-id="${esc(it.id)}">Attack</button>` : ""}
        ${u == null || isEstimate(it) ? btn("openItemEdit", "Set weight") : ""}${btn("openItemEdit", "Edit details")}${btn("removeItem", "Remove", "danger")}
      </div>
      ${detailInfo(app, c, it)}
</div></aside>`;
}

export function classicGear(app, c, d) {
  return `<div class="cgear">
    ${shopBanner(c)}
    <div class="cg-main"><div class="cg-left">${detailPanel(app, c)}${summary(app, c, d)}${coinsPanel(c)}
    <details class="panel cg-ac"><summary class="panel-head"><h2>Armor class ${d.ac}</h2></summary><div class="panel-body stack">${acBody(c, d)}</div></details></div>
    <div class="cg-right">${listPanel(app, c)}</div></div>
  </div>`;
}
