// DM fight setup: one page. Party toggles, a creature finder with quantity steppers, the picked list with its XP budget, Start fight.
// The finder is shared with the running fight's Add panel (mode "fight" adds straight into the fight). ASCII only.
import { esc, ICONS } from "../ui.js";
import * as dm from "../dmmode.js";
import { bestiary, encLoad } from "./dmmode.js";
import { imageFor } from "../dmimages.js";
import { groupKey, PERSONALITIES } from "../tvfx.js";
import { portrait } from "./dmview.js";

const fmt = n => Number(n).toLocaleString("en-US");
export const qtyOf = (ui, id) => Math.max(1, Math.min(20, (ui.qty && ui.qty[id]) || 1));

// Search box and result rows. mode "setup" puts creatures on the encounter list, "fight" puts them into the running fight.
export function finder(app, s, mode) {
  const ui = s.ui, all = bestiary(app), q = String(ui.q || "").trim();
  // Names holding the typed word come before creatures that only match by type.
  const word = q.toLowerCase().replace(/s$/, ""), named = m => (m.name.toLowerCase().includes(word) ? 0 : 1);
  const found = q ? dm.searchMonsters(all, { q, cr: "all", type: "" }).sort((a, b) => named(a) - named(b)) : all.filter(m => m.mine).slice(0, 8);
  const shown = found.slice(0, ui.limit > 40 ? ui.limit : 8);
  const lib = ((app.library && app.library.monsters) || []).length;
  const rows = shown.map(m => `<div class="dmfr"><button class="dmfr-n" data-a="dmMonOpen" data-id="${esc(m.id)}"><b>${esc(m.name)}${m.mine ? `<i class="tag">Mine</i>` : ""}</b>
      <span>CR ${esc(m.cr || "?")} \u00b7 AC ${m.ac} \u00b7 HP ${m.hp}</span></button>
      <span class="dmstep" role="group" aria-label="Number of ${esc(m.name)}"><button class="iconbtn" data-a="dmQty" data-id="${esc(m.id)}" data-v="-1" aria-label="Fewer ${esc(m.name)}">${ICONS.minus}</button><b>${qtyOf(ui, m.id)}</b><button class="iconbtn" data-a="dmQty" data-id="${esc(m.id)}" data-v="1" aria-label="More ${esc(m.name)}">${ICONS.plus}</button></span>
      <button class="btn sm pri" data-a="${mode === "fight" ? "dmFightAdd" : "dmPickAddQty"}" data-id="${esc(m.id)}">Add</button></div>`).join("");
  return `<div class="dmfind"><div class="search">${ICONS.search}<input class="f" type="search" id="dm-q" value="${esc(ui.q)}" placeholder="Search creatures" autocomplete="off" aria-label="Search creatures"></div>
    <div class="dmfrs">${rows || `<p class="sub2 dmnone">${!q ? "Type a name. Your own creatures show here." : !lib ? "The bestiary comes with the rules." : "No matches."}</p>`}</div>
    ${found.length > shown.length ? `<button class="btn sm ghost" data-a="dmMore">Show more (${found.length - shown.length})</button>` : ""}
    <details class="dmcustom"><summary>Custom creature</summary><div class="grid3"><label class="field"><span class="lab">Name</span><input class="f" id="dm-qn" maxlength="60" autocomplete="off"></label>
      <label class="field"><span class="lab">HP</span><input class="f num" id="dm-qh" type="number" inputmode="numeric" min="1"></label>
      <label class="field"><span class="lab">AC</span><input class="f num" id="dm-qa" type="number" inputmode="numeric" min="0"></label></div>
      <div class="btnrow"><label class="field" style="max-width:110px"><span class="lab">Count</span><input class="f num" id="dm-qc" type="number" inputmode="numeric" value="1" min="1" max="20"></label>
      <button class="btn sm" data-a="${mode === "fight" ? "dmAddQuick" : "dmPickCustom"}" style="align-self:end">Add</button></div></details></div>`;
}

// Who is in the fight this time: every party member, tap to leave one out.
function partyStrip(s) {
  const cards = Object.values(s.d.party).sort((a, b) => a.name.localeCompare(b.name)), off = s.ui.pcOff || [];
  const chips = cards.map(c => { const on = !off.includes(c.id) && !c.dead, r = { kind: "pc", name: c.name, card: c.id, conds: [] };
    return `<button class="dmpc${on ? " on" : ""}" data-a="dmPcToggle" data-id="${esc(c.id)}" aria-pressed="${on}" ${c.dead ? "disabled" : ""}><span class="dmpc-pic">${portrait(r, s.d.party, true)}</span><b>${esc(c.name)}</b><span>Lv ${c.level} \u00b7 AC ${c.ac}</span></button>`; }).join("");
  return `<div class="dmpcs">${chips || `<p class="sub2 dmnone">No players yet.</p>`}<button class="dmpc add" data-a="dmPcOpen"><span class="dmpc-pic">${ICONS.plus}</span><b>Add player</b><span>Name, HP, AC</span></button></div>`;
}

function pickRow(p, c) {
  const id = esc(p.cid), bs = p.boss ? ` data-boss="1"` : "", img = imageFor(groupKey({ kind: "mon", name: c.name, mid: c.mid, grp: p.grp }));
  const step = p.boss ? "" : `<span class="dmstep"><button class="iconbtn" data-a="dmPickQty" data-id="${id}"${bs} data-v="-1" aria-label="Fewer ${esc(c.name)}">${ICONS.minus}</button><b>${p.qty}</b><button class="iconbtn" data-a="dmPickQty" data-id="${id}"${bs} data-v="1" aria-label="More ${esc(c.name)}">${ICONS.plus}</button></span>`;
  return `<div class="dmfr${p.boss ? " dmbossrow" : ""}"><button class="dmfr-n" data-a="dmMonOpen" data-id="${id}"><b>${p.boss ? `<i class="tag boss">Boss</i> ` : ""}${esc(c.name)}</b><span>${c.cr ? "CR " + esc(c.cr) + " \u00b7 " : ""}AC ${c.ac} \u00b7 HP ${c.hp}</span></button>
      <button class="btn sm ghost" data-a="dmPickImg" data-id="${id}"${bs} aria-label="Image for ${esc(c.name)}">${img ? "Image" : "Add image"}</button>
      <button class="btn sm${p.boss ? " pri" : ""}" data-a="dmPickBoss" data-id="${id}"${bs}>${p.boss ? "Make regular" : "Make boss"}</button>
      <button class="btn sm" data-a="dmPickHid" data-id="${id}"${bs} aria-pressed="${!!p.hid}">${p.hid ? "Hidden" : "Hide"}</button>${step}
      ${p.boss ? `<div class="dmdt dmpers" role="group" aria-label="Personality">${PERSONALITIES.map(q => `<button class="chip chipbtn" data-a="dmPickPers" data-id="${id}"${bs} data-v="${q.id}" aria-pressed="${p.pers === q.id}">${q.label}</button>`).join("")}</div>` : ""}</div>`;
}
function picked(app, s) {
  const d = s.d, picks = d.enc.picks.map(p => ({ p, c: dm.pickCreature(d, p) })).filter(x => x.c);
  if (!picks.length) return `<p class="sub2 dmnone">No enemies picked.</p>`;
  const bosses = picks.filter(x => x.p.boss), rest = picks.filter(x => !x.p.boss);
  return (bosses.length ? `<p class="lab">Bosses</p>${bosses.map(x => pickRow(x.p, x.c)).join("")}` : "") + (rest.length ? (bosses.length ? `<p class="lab">Enemies</p>` : "") + rest.map(x => pickRow(x.p, x.c)).join("") : "");
}

export function renderDmSetup(app, s) {
  const d = s.d, ui = s.ui, off = ui.pcOff || [];
  const nP = Object.values(d.party).filter(c => !c.dead && !off.includes(c.id)).length, nE = d.enc.picks.reduce((n, p) => n + p.qty, 0);
  const levels = dm.encounterLevels(d), xp = dm.encounterXp(d), r = dm.rate(levels, xp), top = dm.partyBudget(levels, "high") || 1;
  const saved = (d.encs || []).map(x => `<div class="dmfr"><span class="dmfr-n"><b>${esc(x.name)}</b><span>${x.picks.reduce((n, p) => n + p.qty, 0)} creatures${x.picks.some(p => p.boss) ? " \u00b7 boss" : ""}</span></span>
      <button class="btn sm ghost" data-a="dmEncDel" data-id="${esc(x.id)}">${ui.confirm === "enc:" + x.id ? "Sure?" : "Delete"}</button></div>`).join("");
  return `<div class="dmsetup">
    ${encLoad(d)}
    <section class="panel"><div class="panel-head"><h2>Players</h2><span class="sub2">${nP} in this fight</span></div><div class="panel-body">${partyStrip(s)}</div></section>
    <section class="panel"><div class="panel-head"><h2>Enemies</h2>
      <span class="chip dmrate ${r.tier}" title="Encounter budget">${xp ? esc(r.label) + " \u00b7 " + fmt(xp) + " XP" : "Empty"}</span></div><div class="panel-body stack">
      ${finder(app, s, "setup")}
      <div class="dmbudget" role="img" aria-label="${xp} XP of ${top} high budget"><i class="fill ${r.tier}" style="width:${Math.min(100, Math.round(100 * xp / top))}%"></i></div>
      <div class="dmpicked">${picked(app, s)}</div></div></section>
    <details class="panel dmmore"><summary>Saved encounters and tools</summary><div class="panel-body stack">
      <div class="dmsave"><label class="field"><span class="lab">Name</span><input class="f" id="dm-encname" maxlength="60" placeholder="Cave ambush" data-enter="dmEncSave"></label><button class="btn sm" data-a="dmEncSave">Save current</button></div>
      ${saved || `<p class="sub2">None saved.</p>`}
      <div class="btnrow"><button class="btn sm" data-a="dmFightsOpen">Saved fights</button><button class="btn sm ghost" data-a="dmEncClear">Clear enemies</button><button class="btn sm ghost" data-a="dmOpen">Homebrew editor</button><button class="btn sm ghost" data-a="dmTab" data-v="bestiary">Bestiary</button></div></div></details>
    <div class="dmopts"><span class="seg dmxp" role="group" aria-label="XP pace">${dm.XP_MODES.map(([v, l]) => `<button data-a="dmXpMode" data-v="${v}" aria-pressed="${((d.opts && d.opts.xpMode) || "normal") === v}">${l} XP</button>`).join("")}</span><button class="chip chipbtn" data-a="dmPcInit" aria-pressed="${!!(d.opts && d.opts.pcInit)}">Roll players' initiative</button></div>
    <div class="dmgo"><button class="btn pri" data-a="dmStartFight" ${nP + nE ? "" : "disabled"}>Start fight${nP + nE ? ` \u00b7 ${nP} ${nP === 1 ? "player" : "players"}, ${nE} ${nE === 1 ? "enemy" : "enemies"}` : ""}</button></div></div>`;
}
