// The Loadouts page (a sheet page like Shop): My / Browse / Imported, the contents view with ownership,
// the three-dot menu, rename, export and import windows. Buying goes through the ordinary shop cart. ASCII only.
import { esc, ICONS, kRow, kGroup } from "../ui.js";
import { purseCard } from "./shopkit.js";
import { shopRows, shopCtx, shopRowMap } from "./shop.js";
import { walletCp, fmtPrice } from "../equipment.js";
import { ownership, gearOf, encodeLoadout, MAX_LOADOUTS } from "../loadouts.js";
import { loadoutsOf, isActive } from "./loadout.js";
import { SLOTS } from "../gear.js";

export const LD_TABS = [["mine", "My Loadouts"], ["browse", "Browse"], ["imported", "Imported"]];
const wide = app => ({ ...app, shopTrained: false });

// name -> price in copper (null when the shop does not sell it). Ignores the "trained only" shop filter.
export function priceFn(app) {
  const w = wide(app), map = shopRowMap(w), ctx = shopCtx(w);
  return name => { const r = map.get(name); return r && !r.kit ? Math.round(ctx.price(r) * 100) : null; };
}
// The shop's premade kits as loadouts (same format as saved ones).
export function kitLoadouts(app) {
  return shopRows(wide(app)).filter(r => r.kit).map(r => ({ id: "kit:" + r.kit, kit: true, from: "kit:" + r.kit, name: r.name, blurb: r.sub || "", names: {}, items: r.parts.map(p => ({ name: p.name, qty: p.qty })), src: "mine" }));
}
export function loadoutFor(app, c, m) {
  if (m.kit) return kitLoadouts(app).find(k => k.from === "kit:" + m.kit) || null;
  return loadoutsOf(c).find(x => x.id === m.id) || null;
}
const gp = cp => fmtPrice(cp / 100);
const tabCounts = (app, c) => ({ mine: loadoutsOf(c).filter(l => l.src !== "imported").length, browse: kitLoadouts(app).length, imported: loadoutsOf(c).filter(l => l.src === "imported").length });

function row(app, c, l, price, browse) {
  const o = ownership(c, l, price), on = !browse && isActive(c, l);
  const sub = o.total === 0 ? "Empty" : o.lackCp ? `${gp(o.lackCp)} to complete` : o.ownedCount === o.total ? "Complete" : "Not sold in the shop";
  const st = on ? `<span class="ld-on">${ICONS.check}<b>Worn</b></span>` : `<span class="ld-own ${o.ownedCount === o.total ? "ok" : ""}">${o.ownedCount}/${o.total} owned</span>`;
  return kRow({ icon: ICONS.loadout, tone: o.ownedCount === o.total && o.total ? "green" : "amber", title: l.name, cap: browse ? (l.blurb || "Premade") : (l.blurb || `${gearOf(l).length} items`), sub, status: st,
    mainAttrs: browse ? `data-a="loadoutOpen" data-kit="${esc(l.from.slice(4))}"` : `data-a="loadoutOpen" data-id="${esc(l.id)}"`,
    actions: browse ? "" : `<button class="iconbtn" data-a="loadoutMenu" data-id="${esc(l.id)}" aria-label="Options for ${esc(l.name)}">${ICONS.more}</button>` });
}

export function renderLoadoutsPage(app) {
  const c = app.char, tab = app.ldTab || "mine", n = tabCounts(app, c), price = priceFn(app);
  const cells = ["pp", "gp", "ep", "sp", "cp"].map(k => ({ k, v: +c.coins?.[k] || 0 }));
  const tabs = LD_TABS.map(([k, l]) => `<button data-a="ldTab" data-v="${k}" aria-pressed="${tab === k}"><span>${l}</span>${n[k] ? `<em>${n[k]}</em>` : ""}</button>`).join("");
  const mine = loadoutsOf(c).filter(l => (l.src === "imported") === (tab === "imported"));
  let list;
  if (tab === "browse") list = `<div class="k-list">${kitLoadouts(app).map(k => row(app, c, k, price, true)).join("")}</div>`;
  else if (mine.length) list = `<div class="k-list">${mine.map(l => row(app, c, l, price, false)).join("")}</div>`;
  else list = tab === "imported"
    ? `<div class="shop-empty">${ICONS.loadout}<span>No imported loadouts</span><button class="btn sm pri" data-a="loadoutImportOpen">Import</button></div>`
    : `<div class="shop-empty">${ICONS.loadout}<span>No saved loadouts</span><span class="btnrow"><button class="btn sm pri" data-a="ldTab" data-v="browse">Browse loadouts</button><button class="btn sm" data-a="loadoutSaveOpen">Save current gear</button></span></div>`;
  const acts = tab === "browse" ? "" : `<div class="ld-acts"><button class="btn sm pri" data-a="loadoutSaveOpen">${ICONS.plus}<span>Save current gear</span></button><button class="btn sm" data-a="loadoutImportOpen">Import</button></div>`;
  return `<div class="shop-page"><div class="shop-col">
      ${purseCard({ label: "Purse", big: walletCp(c.coins) > 0 ? fmtPrice(walletCp(c.coins) / 100) : "0 gp", cells })}
      <div class="shop-ctl"><div class="seg shop-views" role="group" aria-label="Loadouts">${tabs}</div>${acts}</div></div>
    <section class="shop-main" aria-label="Loadouts">${list}</section></div>`;
}

// ---- contents view: every item with its ownership, selective buying, then equip or save
export function renderLoadoutView(app, c, m) {
  const l = loadoutFor(app, c, m);
  if (!l) return { title: "Loadout", body: `<p class="muted">That loadout is gone.</p>`, foot: `<button class="btn" data-a="closeModal">Close</button>` };
  const o = ownership(c, l, priceFn(app)), buyable = new Set(o.buyable.map(r => r.name.toLowerCase()));
  const sel = m.pick || new Set(o.buyable.map(r => r.name.toLowerCase())), chosen = o.buyable.filter(r => sel.has(r.name.toLowerCase()));
  const cost = chosen.reduce((t, r) => t + r.cp, 0), slotName = k => k ? ((SLOTS.find(x => x.key === k) || {}).label || k) : "";
  const rows = o.rows.map(r => {
    const q = r.qty > 1 ? ` \u00d7${r.qty}` : "";
    if (r.ok) return kRow({ icon: ICONS.check, tone: "green", title: r.name + q, cap: slotName(r.slot), status: `<span class="own ok">OWNED</span>` });
    const part = r.have ? `OWN ${r.have} OF ${r.qty} \u00b7 ` : "NOT OWNED \u00b7 ";
    if (!r.sold) return kRow({ icon: ICONS.cart, tone: "red", off: true, title: r.name + q, cap: slotName(r.slot), status: `<span class="own no">NOT OWNED</span>`, sub: "Not sold in the shop" });
    const on = sel.has(r.name.toLowerCase());
    return kRow({ icon: ICONS.cart, tone: "red", cls: on ? "" : "ldskip", title: r.name + q, cap: slotName(r.slot), mainAttrs: `data-a="ldPick" data-name="${esc(r.name)}" aria-pressed="${on}"`,
      status: `<span class="own no">${part}<b class="gold">${gp(r.cp)}</b></span>` });
  }).join("");
  const allOn = chosen.length === o.buyable.length;
  const saved = !l.kit;
  const body = `<div class="quick" style="grid-template-columns:repeat(3,1fr);margin:0 0 6px"><div><b>${o.ownedCount}/${o.total}</b><span>Owned</span></div><div><b>${o.lackCp ? gp(o.lackCp) : "0 gp"}</b><span>Missing</span></div><div><b>${gp(walletCp(c.coins))}</b><span>Purse</span></div></div>
    ${l.blurb ? `<p class="sub2">${esc(l.blurb)}</p>` : ""}
    ${kGroup("Contents", o.total, { tone: "amber" })}<div class="k-list">${rows || `<p class="muted small">Empty.</p>`}</div>
    ${o.buyable.length > 1 ? `<div class="ld-edit"><button class="linkbtn" data-a="ldPickAll" data-on="${allOn ? "0" : "1"}">${allOn ? "Select none" : "Select all"}</button></div>` : ""}`;
  const buy = chosen.length ? `<button class="btn ${saved ? "" : "pri"}" data-a="ldBuy" ${l.kit ? `data-kit="${esc(l.from.slice(4))}"` : `data-id="${esc(l.id)}"`}>Buy remaining \u00b7 ${gp(cost)}</button>` : "";
  const foot = saved
    ? `<button class="btn" data-a="closeModal">Close</button>${buy}<button class="btn pri" data-a="loadoutEquipAsk" data-id="${esc(l.id)}">Equip</button>`
    : `<button class="btn" data-a="closeModal">Close</button><button class="btn" data-a="ldSaveKit" data-kit="${esc(l.from.slice(4))}">Save</button>${buy}`;
  return { title: l.name, body, foot };
}

// ---- the three-dot menu
export function renderLoadoutMenu(app, c, m) {
  const l = loadoutsOf(c).find(x => x.id === m.id);
  if (!l) return { title: "Loadout", body: `<p class="muted">That loadout is gone.</p>`, foot: `<button class="btn" data-a="closeModal">Close</button>` };
  const opt = (a, t, sub, ic) => `<button class="optcard" data-a="${a}" data-id="${esc(l.id)}"><span class="grow"><b>${t}</b>${sub ? `<span>${sub}</span>` : ""}</span></button>`;
  const body = `<div class="optlist" style="margin-top:0">
    ${opt("loadoutOpen", "View contents", "Ownership and cost")}
    ${opt("loadoutEquipAsk", "Equip", "Shows what changes first")}
    ${opt("loadoutRenameOpen", "Rename")}
    ${opt("loadoutUpdate", "Update from worn", "Replace its slots with what you wear now")}
    ${l.src === "imported" ? opt("loadoutKeep", "Move to My Loadouts") : ""}
    ${opt("loadoutExportOpen", "Export", "Code or file")}
    ${opt("loadoutDelAsk", "Delete")}</div>`;
  return { title: l.name, body, foot: `<button class="btn" data-a="closeModal">Close</button>` };
}
export function renderLoadoutRename(app, c, m) {
  const l = loadoutsOf(c).find(x => x.id === m.id);
  return { title: "Rename loadout", body: `<div class="field"><label for="f-ldren">Name</label><input id="f-ldren" class="f" maxlength="24" value="${esc(l ? l.name : "")}" autocomplete="off"></div>`,
    foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="loadoutRename" data-id="${esc(m.id)}">Save</button>` };
}
export function renderLoadoutExport(app, c, m) {
  const l = loadoutsOf(c).find(x => x.id === m.id);
  const code = l ? encodeLoadout(l) : "";
  return { title: `Export ${l ? l.name : ""}`, body: `<textarea id="ld-code" class="f" rows="5" readonly style="width:100%;font-family:monospace;font-size:.75rem">${esc(code)}</textarea>`,
    foot: `<button class="btn" data-a="loadoutExportSave" data-id="${esc(m.id)}">Save file</button><button class="btn pri" data-a="loadoutExportCopy">Copy code</button>` };
}
export function renderLoadoutImport(app, c, m) {
  return { title: "Import loadout", body: `<div class="field"><label for="ld-imp">Code or file</label><textarea id="ld-imp" class="f" rows="4" style="width:100%;font-family:monospace;font-size:.75rem" placeholder="CRL1.">${esc(m.text || "")}</textarea></div>
    <label class="btn block" style="text-align:center">Choose file<input type="file" accept=".json,application/json,text/plain" data-ld-file hidden></label>
    ${m.error ? `<p class="small lrwarn" role="alert">${esc(m.error)}</p>` : ""}`,
    foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="loadoutImportGo">Import</button>` };
}
export { MAX_LOADOUTS };
