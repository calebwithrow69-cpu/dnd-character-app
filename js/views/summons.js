// Summons tracker: phone edge tab, laptop rail list, the list window, one summon's window, and the add form. ASCII only.
import { esc, modalShell, ICONS } from "../ui.js";
import * as sm from "../summons.js";
import { statBlock } from "./statblock.js";
import { monsterIndex } from "./dmmode.js";

const pct = r => Math.max(0, Math.min(100, (r.cur / Math.max(1, r.hp)) * 100));
const hue = r => Math.round(120 * Math.max(0, Math.min(1, (pct(r) - 18) / 82)));
const bar = r => `<span class="smbar" aria-hidden="true"><i style="width:${pct(r)}%;--hh:${hue(r)}"></i></span>`;
const alive = c => (c.summons || []);

// Small labelled chips: what a summon is tied to, at a glance.
const tie = r => r.bound ? `<span class="smtag bound">${ICONS.ring}Concentration</span>` : `<span class="smtag free">${ICONS.check}Stays until dismissed</span>`;
const note = (icon, text, cls = "") => `<p class="smnote ${cls}">${icon}<span>${text}</span></p>`;
const head = (icon, text) => `<h3 class="smhd2">${icon}<span>${text}</span></h3>`;

// Phones: a tab on the right edge, only while something is summoned.
export function smTab(app, c) {
  const n = alive(c).length; if (!n || c.dead) return "";
  const low = alive(c).some(r => r.out || pct(r) <= 25);
  return `<button class="smtab${low ? " low" : ""}" data-a="smList" aria-label="Summons ${n}${low ? ", one is low" : ""}"><i class="smi" aria-hidden="true">${ICONS.spell}</i><b>${n}</b><span>Summons</span></button>`;
}
// Laptop: a list under Quick tools in the rail.
export function smRail(app) {
  const c = app.char; if (!c || !alive(c).length) return "";
  return `<div class="railsm" aria-label="Summons"><button class="smhd" data-a="smList"><i aria-hidden="true">${ICONS.spell}</i><span>Summons</span><b>${alive(c).length}</b></button>${alive(c).map(r =>
    `<button class="smrow${r.out ? " down" : ""}" data-a="smOpen" data-id="${esc(r.id)}"><span class="smn">${r.bound ? `<i class="smlk" aria-label="Tied to Concentration">${ICONS.ring}</i>` : ""}${esc(r.name)}</span>${bar(r)}<span class="smh">${r.out ? "Down" : `${r.cur}/${r.hp}`}</span></button>`).join("")}</div>`;
}

export function renderSummonList(app, m) {
  const c = app.char, list = alive(c);
  const rows = list.map(r => `<button class="smcard${r.out ? " down" : ""}" data-a="smOpen" data-id="${esc(r.id)}"><span class="smtop"><b>${esc(r.name)}</b><span class="smsub">${r.spell ? esc(r.spell) : "Added by hand"}</span></span>
    ${bar(r)}<span class="smnums"><span class="smst">${ICONS.heart}<b>${r.cur}</b>/${r.hp}${r.temp ? ` +${r.temp}` : ""}</span><span class="smst">${ICONS.shield}${r.ac}</span>${tie(r)}${r.out ? `<span class="smdown">Down</span>` : ""}</span></button>`).join("");
  return modalShell("Summons", `<div class="smlist">${rows || `<p class="muted">None.</p>`}</div>${note(ICONS.info, "Concentration summons end when you lose it.")}`,
    `<button class="btn" data-a="smAddOpen">Add summon</button><button class="btn pri" data-a="closeModal">Done</button>`, "smm");
}

// One summon: health, then its stat block with every roll.
export function renderSummon(app, m) {
  const c = app.char, r = sm.find(c, m.id); if (!r) return modalShell("Summon", `<p class="muted">Gone.</p>`, `<button class="btn" data-a="closeModal">Close</button>`);
  const mon = r.mid ? (monsterIndex(app).get(r.mid) || null) : sm.synthMon(r);
  const ui = (app.smm && app.smm.ui) || { adv: "" };
  const edit = m.edit ? `<div class="smedit"><label>Name<input id="sm-e-name" value="${esc(r.name)}" maxlength="60"></label><label>Max HP<input id="sm-e-hp" type="number" min="1" value="${r.hp}"></label>
    <label>HP<input id="sm-e-cur" type="number" min="0" value="${r.cur}"></label><label>AC<input id="sm-e-ac" type="number" min="0" max="60" value="${r.ac}"></label>
    <button class="btn sm pri" data-a="smEditSave" data-id="${esc(r.id)}">Save</button></div>` : "";
  const body = `<section class="smhp${r.out ? " down" : ""}" aria-label="Hit points ${r.cur} of ${r.hp}">
      ${head(ICONS.heart, "Hit points")}<div class="smtags">${tie(r)}${r.spell ? `<span class="smtag">${ICONS.spell}${esc(r.spell)}${r.slot ? ` \u00b7 level ${r.slot}` : ""}</span>` : `<span class="smtag">Added by hand</span>`}</div>
      <div class="smhead"><span class="smbig"><b>${r.cur}</b>/${r.hp}${r.temp ? ` <em>+${r.temp} temp</em>` : ""}</span><span class="smac">AC ${r.ac}</span>${r.out ? `<span class="smdown">Down</span>` : ""}</div>${bar(r)}
      <div class="smctl"><input id="sm-amt" type="number" inputmode="numeric" min="0" placeholder="Amount" aria-label="Amount" data-enter="1">
        <button class="btn danger" data-a="smDamage" data-id="${esc(r.id)}">Damage</button><button class="btn" data-a="smHeal" data-id="${esc(r.id)}">Heal</button><button class="btn ghost" data-a="smTemp" data-id="${esc(r.id)}">Temp HP</button></div>
      ${edit}</section>
    ${head(ICONS.sword, "Stat block")}${r.cust && !(r.cust.atk || []).length ? note(ICONS.info, "No attack entered. Use Edit stats.", "warn") : ""}${mon ? statBlock(app, { ui }, mon, r) : ""}`;
  return modalShell(r.name, body, `<button class="btn danger" data-a="smDismiss" data-id="${esc(r.id)}">Dismiss</button><button class="btn" data-a="smEdit">Edit stats</button><button class="btn pri" data-a="smBack">Done</button>`, "smm smone");
}

// Add form. m = {spell, lvl, f: {pick, name, count, hp, ac, atk, dmg, type}, q}
export function renderSummonAdd(app, m) {
  const entry = m.spell ? sm.entryFor(m.spell) : null, f = m.f || {};
  const idx = monsterIndex(app), lib = (app.library && app.library.monsters) || [];
  const byName = n => lib.find(x => x.name.toLowerCase() === String(n).toLowerCase());
  let opts = entry && entry.opts ? entry.opts.map(byName).filter(Boolean) : [];
  const q = String(m.q || "").trim().toLowerCase();
  const found = q ? lib.filter(x => x.name.toLowerCase().includes(q)).slice(0, 8) : [];
  const chip = (id, label, on) => `<button class="chipbtn${on ? " on" : ""}" data-a="smPick" data-v="${esc(id)}" aria-pressed="${on ? "true" : "false"}">${esc(label)}</button>`;
  const picks = [...opts, ...found.filter(x => !opts.includes(x))];
  const custom = !f.pick || f.pick === "custom";
  const lead = entry ? `<p class="smsub">${esc(m.spell)}${entry.stat ? ` uses ${esc(entry.stat)}` : ""}.</p>` : "";
  const notice = entry && !opts.length ? note(ICONS.info, `<b>${esc(entry.stat)} stat block not in the app yet.</b> Check the Player's Handbook or look it up online. Enter its HP, AC and one attack below.`, "warn") : ""; // copy-ok: owner-requested explanation
  const cust = custom ? `<div class="smcust"><label>Attack bonus<input id="sm-atk" type="number" value="${esc(f.atk == null ? "" : f.atk)}"></label><label>Damage dice<input id="sm-dmg" value="${esc(f.dmg || "")}" placeholder="1d8+3"></label><label>Damage type<input id="sm-type" value="${esc(f.type || "")}" placeholder="Slashing"></label></div>` : "";
  const body = `${lead}${notice}<div class="chips">${picks.map(x => chip(x.id, x.name, f.pick === x.id)).join("")}${chip("custom", "Custom", custom)}</div>
    <div class="smsearch"><input id="sm-q" value="${esc(m.q || "")}" placeholder="Search stat blocks" aria-label="Search stat blocks"><button class="btn sm" data-a="smSearch">Search</button></div>
    <div class="smform"><label>Name<input id="sm-name" value="${esc(f.name || "")}" maxlength="60"></label><label>Count<input id="sm-count" type="number" min="1" max="${entry && entry.max ? entry.max : 10}" value="${esc(f.count || 1)}"></label>
      <label>HP<input id="sm-hp" type="number" min="1" value="${esc(f.hp || "")}"></label><label>AC<input id="sm-ac" type="number" min="0" max="60" value="${esc(f.ac == null ? "" : f.ac)}"></label></div>${cust}
    ${m.bound ? note(ICONS.ring, "Ends when your Concentration ends.", "bound") : note(ICONS.check, "Stays until you dismiss it.")}${(app.char.summons || []).length >= sm.MAX_SUMMONS ? note(ICONS.info, `Limit of ${sm.MAX_SUMMONS} summons reached.`, "warn") : ""}`;
  return modalShell(m.spell ? `Summon: ${m.spell}` : "Add summon", body, `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="smAdd">Add</button>`, "smm");
}
