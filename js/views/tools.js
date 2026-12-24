// Classic sheet Tools: a grid of small apps. Each tile opens a tool (a modal) or runs a sheet action. ASCII only.
import { esc, modalShell, sheetRow, sheetShell, sheetFold } from "../ui.js";
import { smRail } from "./summons.js";
import { rollsTab } from "./stats.js";
import { condNotes } from "../conditions.js";
import { live } from "../duration.js";

const P = {
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.1"/><circle cx="15.5" cy="15.5" r="1.1"/><circle cx="12" cy="12" r="1.1"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8.5 12h1M12 12h1M15.5 12h.5M8.5 16h1M12 16h1M15.5 16h.5"/>',
  cond: '<path d="M6 21V4M6 5h11l-2 4 2 4H6"/>',
  hp: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  init: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  short: '<path d="M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9M17 3c0 5-5 5-5 9s5 4 5 9"/>',
  long: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>',
  insp: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.4 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
  level: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  spell: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z"/>',
  rules: '<path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M8 4v13"/>',
  shop: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  pdf: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  d20: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 3v18M4 7.5l8 4.5 8-4.5"/>',
  death: '<path d="M12 3a7 7 0 00-4 12.7V19h8v-3.3A7 7 0 0012 3z"/><path d="M9.5 11h.01M14.5 11h.01M10 19v2M14 19v2"/>',
  edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  stats: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 005 5l-.2.2L10 21a2.1 2.1 0 01-3-3l9.5-9.5.2-.2a4 4 0 01-2-2z" transform="translate(0 -1)"/><circle cx="7.8" cy="18.2" r=".6"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  backup: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7M8 20v-6h8v6"/>'
};
const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;
export const dieIco = ico("dice");
export const toolIco = ico;

// The Quick button on the sheet bar shows the tools in prefs.quick (up to QUICK_MAX), picked from TOOLS.
export const QUICK_MAX = 5;
export const QUICK_DEFAULT = ["dice", "cond", "calc", "rest", "hp"];
export function quickIds(prefs) {
  const ok = new Set(TOOLS.map(t => t[0])), raw = prefs && Array.isArray(prefs.quick) ? prefs.quick : [];
  const ids = raw.map(x => MERGED[x] || x).filter((x, i, arr) => ok.has(x) && arr.indexOf(x) === i).slice(0, QUICK_MAX);
  return ids.length ? ids : QUICK_DEFAULT;
}
// Phone: an arc above the button (slot positions are pixel offsets from its centre; fewer tools use the middle slots).
const HUB_XY = [[-122, -78], [-74, -144], [0, -166], [74, -144], [122, -78]];
const HUB_SLOTS = { 1: [2], 2: [1, 3], 3: [1, 2, 3], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };
const HUB_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M13.2 2.5 5 13.2h5.6l-1 8.3 8.4-11.1h-5.7z"/></svg>';
const MORE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>';
const HUB_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
// One live line under each quick tool in the phone Tools sheet: what the tool will act on right now.
export function toolState(c, id) {
  if (!c) return "";
  const hp = c.hp || { cur: 0, max: 0, temp: 0 }, h = c.hitDice || { total: 0, spent: 0 };
  switch (id) {
    case "dice": return "d20, damage dice, initiative";
    case "cond": { const n = (c.conditions || []).length + (c.exhaustion > 0 ? 1 : 0) + live(c.active).length; return n ? `${n} active` : "None active"; }
    case "calc": return "Quick math";
    case "hp": return `${hp.cur}/${hp.max}${hp.temp ? ` +${hp.temp} temp` : ""}`;
    case "rest": return `Hit dice ${Math.max(0, (h.total || 0) - (h.spent || 0))}/${h.total || 0}`;
    case "insp": return c.inspiration ? "You have it" : "Not held";
    case "level": return `Level ${c.level}`;
    default: return "";
  }
}
// More sheet in a character: top three tools with live state, then folded Plan and Manage, then Settings. Same shape as the Home More and the per-character sheet.
export function renderCharMore(app) {
  const c = app.char; if (!c) return "";
  const tools = quickIds(app.prefs).map(id => TOOLS.find(t => t[0] === id)).filter(Boolean).slice(0, 3);
  const tool = ([id, label, icon]) => sheetRow(label, "hubGo", { icon: ico(icon), sub: toolState(c, id), attrs: `data-id="${id}"` });
  const go = (label, a, attrs = "") => sheetRow(label, "moreGo", { attrs: `data-go="${a}" ${attrs}` });
  return sheetShell("More", tools.map(tool).join("") + sheetRow("More tools", "toolsAll", { icon: ico("list"), sub: "Every tool, and your quick list" })
    + sheetFold("Plan", go("Build planner", "plannerOpen") + go("Loadouts", "loadoutsMenu") + go("Shop", "openShop"))
    + sheetFold("Manage", go("Edit character", "openEdit") + go("Character PDF", "downloadPdf") + go("Back up", "exportAll"))
    + go("Settings", "sheetTab", 'data-tab="settings"'));
}
export function hubCell(app) {
  const open = !!app.hubOpen, tools = quickIds(app.prefs).map(id => TOOLS.find(t => t[0] === id)), slots = HUB_SLOTS[tools.length];
  const fan = `<div class="hubfan${open ? " is-open" : ""}${app.prefs.railQuick === false ? " rail-off" : ""}" role="menu" aria-label="Quick tools"><button class="hubhd" data-a="railQuick" aria-expanded="${app.prefs.railQuick !== false}"><span>Quick tools</span><i aria-hidden="true"></i></button>${tools.map(([id, label, icon, how, q], i) =>
    `<button class="hubopt" role="menuitem" data-a="hubGo" data-id="${id}" style="--x:${HUB_XY[slots[i]][0]}px;--y:${HUB_XY[slots[i]][1]}px;--d:${i * 30}ms"><span class="ho-ic">${ico(icon)}</span><span class="ho-l">${esc(q || label)}</span></button>`).join("")}<button class="hubopt hubmore" role="menuitem" data-a="toolsAll" style="--x:0px;--y:-232px;--d:${tools.length * 30}ms"><span class="ho-ic">${ico("list")}</span><span class="ho-l">More...</span></button></div>`;
  return `<div class="hubcell">${open ? `<div class="hubscrim" data-a="hubClose"></div>` : ""}<div class="hubanchor">${fan}${smRail(app)}<button class="hubbtn ${open ? "open" : ""}" data-a="moreOpen" aria-haspopup="dialog" aria-label="More">${MORE_ICON}<span class="hb-t">More</span></button></div></div>`;
}

// [id, label, icon, how]: how = {modal} opens a tool, {a, ...attrs} runs an action.
export const TOOLS = [
  ["dice", "Dice roller", "dice", { modal: "dice" }, "Dice"],
  ["cond", "Effects", "cond", { a: "openConditions" }],
  ["calc", "Calculator", "calc", { modal: "calc" }, "Calc"],
  ["hp", "Hit points", "hp", { a: "openHp" }, "HP"],
  ["rest", "Rest", "short", { a: "restPick" }],
  ["insp", "Inspiration", "insp", { a: "toggleInsp" }],
  ["level", "Level up", "level", { a: "openLevelMenu" }],
  ["stats", "Stat sources", "stats", { a: "openBreakdown" }, "Sources"],
  ["edit", "Edit character", "edit", { a: "openEdit" }, "Edit"],
  ["notes", "Notes", "notes", { a: "goNotes" }],
  ["rules", "Glossary", "rules", { a: "sheetTab", attrs: 'data-tab="rules"' }],
  ["spells", "Spell glossary", "spell", { a: "openGlossary" }, "Spells"],
  ["shop", "Shop", "shop", { a: "openShop" }],
  ["pdf", "Sheet PDF", "pdf", { a: "downloadPdf" }, "PDF"],
  ["backup", "Back up", "backup", { a: "exportAll" }]
];
// Configure groups (display order). Initiative, d20 and death saves live inside Dice and Hit points; Short and Long rest inside Rest.
export const TOOL_GROUPS = [["Play", ["dice", "cond", "calc", "hp", "rest", "insp"]], ["Character", ["level", "stats", "edit"]], ["Library", ["notes", "rules", "spells", "shop"]], ["Files", ["pdf", "backup"]]];
// Saved Quick lists from before the merge keep working: removed tools map to the tool that absorbed them.
const MERGED = { d20: "dice", init: "dice", death: "hp", short: "rest", long: "rest" };

// Configure: every tool in one window. Tools in the Quick list sit on top, marked, in slot order; Edit mode swaps, moves and removes them.
const tbadge = (c, id) => id === "cond" ? (c.conditions.length + (c.exhaustion > 0 ? 1 : 0) || "") : id === "insp" ? (c.inspiration ? "On" : "") : "";
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
export function renderAllTools(app, c) {
  const cfg = app.cfg || {}, edit = !!cfg.edit, ids = quickIds(app.prefs), by = id => TOOLS.find(t => t[0] === id);
  const tile = id => { const t = by(id), [, label, icon] = t, b = tbadge(c, id), at = ids.indexOf(id), on = at >= 0, act = edit ? `data-a="cfgPut" data-id="${id}"` : `data-a="hubGo" data-id="${id}"`;
    return `<button class="toolbtn press${on ? " on" : ""}${edit && on && cfg.slot === at ? " pick" : ""}" ${act} aria-label="${esc(label)}${on ? ", Quick tools slot " + (at + 1) : ""}"><span class="tb-ic">${ico(icon)}${b !== "" ? `<i class="tb-b">${esc(b)}</i>` : ""}</span><span class="tb-l">${esc(label)}</span>${on ? `<i class="tb-sel">${CHECK}<b>${at + 1}</b></i>` : ""}</button>`; };
  const quick = `<h3 class="toolsec">Quick tools <em>${ids.length}/${QUICK_MAX}</em></h3>`
    + (edit ? `<div class="cfgslots" role="group" aria-label="Quick tool slots">${Array.from({ length: QUICK_MAX }, (_, i) => { const id = ids[i], t = id && by(id);
      return `<button class="cfgslot${cfg.slot === i ? " sel" : ""}${t ? "" : " empty"}" data-a="cfgSlot" data-i="${i}" aria-pressed="${cfg.slot === i}" aria-label="Slot ${i + 1}${t ? ": " + esc(t[1]) : ": empty"}"><i>${i + 1}</i>${t ? ico(t[2]) + `<span>${esc(t[4] || t[1])}</span>` : `<span>Empty</span>`}</button>`; }).join("")}</div>`
      + (cfg.slot != null && ids[cfg.slot] ? `<div class="cfgacts"><button class="btn sm" data-a="cfgMove" data-d="-1" ${cfg.slot === 0 ? "disabled" : ""}>Left</button><button class="btn sm" data-a="cfgMove" data-d="1" ${cfg.slot >= ids.length - 1 ? "disabled" : ""}>Right</button><button class="btn sm danger" data-a="cfgRemove">Remove</button></div>` : "")
    : `<section class="toolgrid" aria-label="Quick tools">${ids.map(tile).join("")}</section>`);
  const groups = TOOL_GROUPS.map(([name, list]) => { const rest = list.filter(id => edit || !ids.includes(id)); return rest.length ? `<h3 class="toolsec">${name}</h3><section class="toolgrid" aria-label="${name}">${rest.map(tile).join("")}</section>` : ""; }).join("");
  return modalShell("Configure", quick + groups, `<button class="btn${edit ? " pri" : ""}" data-a="cfgEdit">${edit ? "Done editing" : "Edit"}</button>${edit ? `<button class="btn" data-a="quickReset">Reset</button>` : `<button class="btn pri" data-a="closeModal">Done</button>`}`, "toolm");
}

export function toolGrid(app, c) {
  const badge = id => id === "cond" ? (c.conditions.length + (c.exhaustion > 0 ? 1 : 0) || "") : id === "insp" ? (c.inspiration ? "On" : "") : "";
  return `<div class="toolbar"><button class="btn sm" data-a="quickEditOpen">Edit list</button></div><section class="toolgrid" aria-label="Tools">${TOOLS.map(([id, label, icon, how]) => {
    const b = badge(id), act = how.modal ? `data-a="toolOpen" data-id="${how.modal}"` : `data-a="${how.a}" ${how.attrs || ""}`;
    return `<button class="toolbtn press" ${act}><span class="tb-ic">${ico(icon)}${b !== "" ? `<i class="tb-b">${esc(b)}</i>` : ""}</span><span class="tb-l">${esc(label)}</span></button>`;
  }).join("")}</section>`;
}

// ---- calculator (no eval: a small parser) ----
export function calcEval(src) {
  const t = String(src).replace(/\u00d7/g, "*").replace(/\u00f7/g, "/").replace(/\u2212/g, "-").match(/\d*\.?\d+|[-+*/()]/g);
  if (!t || t.join("") !== String(src).replace(/\u00d7/g, "*").replace(/\u00f7/g, "/").replace(/\u2212/g, "-").replace(/\s+/g, "")) return null;
  let i = 0;
  const num = () => {
    if (t[i] === "(") { i++; const v = add(); if (t[i] !== ")") throw 0; i++; return v; }
    if (t[i] === "-") { i++; return -num(); }
    if (t[i] === "+") { i++; return num(); }
    const v = parseFloat(t[i]); if (!Number.isFinite(v)) throw 0; i++; return v;
  };
  const mul = () => { let v = num(); while (t[i] === "*" || t[i] === "/") { const o = t[i++], r = num(); v = o === "*" ? v * r : v / r; } return v; };
  const add = () => { let v = mul(); while (t[i] === "+" || t[i] === "-") { const o = t[i++], r = mul(); v = o === "+" ? v + r : v - r; } return v; };
  try { const v = add(); return i === t.length && Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : null; } catch (e) { return null; }
}
export function calcPress(st, k) {
  const s = { expr: st.expr || "", out: st.out || "" };
  if (k === "C") return { expr: "", out: "" };
  if (k === "back") return { expr: s.expr.slice(0, -1), out: "" };
  if (k === "=") { const v = calcEval(s.expr); return v == null ? { expr: s.expr, out: "Error" } : { expr: String(v), out: "" }; }
  const base = s.out === "" && /^[-+\u00d7\u00f7]/.test(k) ? s.expr : s.expr;
  return { expr: (base + k).slice(0, 60), out: "" };
}
const KEYS = ["C", "(", ")", "\u00f7", "7", "8", "9", "\u00d7", "4", "5", "6", "\u2212", "1", "2", "3", "+", "0", ".", "back", "="];
function calcBody(app) {
  const st = app.calc || { expr: "", out: "" }, live = st.expr ? calcEval(st.expr) : null;
  return `<div class="calc"><div class="calc-d" aria-live="polite"><span>${esc(st.expr || "0")}</span><b>${esc(st.out || (live != null && /[-+\u00d7\u00f7\u2212]/.test(st.expr.slice(1)) ? "= " + live : ""))}</b></div>
    <div class="calc-k">${KEYS.map(k => `<button class="calc-b${/[=]/.test(k) ? " eq" : /[\u00f7\u00d7\u2212+]/.test(k) ? " op" : ""}" data-a="calcKey" data-k="${k}" aria-label="${k === "back" ? "Delete" : k}">${k === "back" ? "\u232b" : k}</button>`).join("")}</div></div>`;
}

export function renderToolModal(app, c, d) {
  const id = app.modal.id;
  if (id === "calc") return modalShell("Calculator", calcBody(app), `<button class="btn" data-a="closeModal">Done</button>`, "toolm");
  const modes = `<div class="dicemodes" role="group" aria-label="Quick rolls"><button class="chipbtn" data-a="quickRoll" data-sides="20" data-count="1">d20</button><button class="chipbtn" data-a="rollInit">Initiative</button></div>`;
  return modalShell("Dice roller", modes + rollsTab(app, c, d), `<button class="btn" data-a="closeModal">Done</button>`, "toolm toolwide");
}

// What the active conditions do, for the conditions modal.
export function condEffectsBlock(c) {
  const n = condNotes(c); if (!n.length) return "";
  return `<div class="condfx"><h3>On your rolls</h3>${n.map(x => `<div class="cfx"><b>${esc(x.name)}</b>${x.applied.length ? `<span>${x.applied.map(esc).join(". ")}</span>` : ""}${x.manual.length ? `<span class="m">${x.manual.map(esc).join(". ")}</span>` : ""}</div>`).join("")}</div>`;
}
