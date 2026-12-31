// The DM's Table: one screen for play. Outside a fight it lists the party in dungeon order (js/dmmode.js walk);
// in a fight js/views/dmrun.js draws the initiative list and adds the players who are not in it from here.
// The selected person opens in the same pane either way (dmrun.pane). A player who is not in a fight is a "lite" row
// made from their card; js/dmactions.js writes changes back to the card. Campaign setup is the window at the bottom. ASCII only.
import { esc, ICONS, modalShell } from "../ui.js";
import * as dm from "../dmmode.js";
import { pane, resChips } from "./dmrun.js";
import { runSel } from "./dmrun.js";
import { portrait } from "./dmview.js";
import { imageFor } from "../dmimages.js";

const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const fmt = n => Number(n).toLocaleString("en-US");
const AB = [["str", "Str"], ["dex", "Dex"], ["con", "Con"], ["int", "Int"], ["wis", "Wis"], ["cha", "Cha"]];
export const dmSeatName = d => d.rules.dmName || "DM";

// What the pane shows: {r} a fight row, {r, card, lite} a player outside the fight, {seat} the DM's turn, or nothing.
export function tableSel(d, ui) {
  const cb = d.combat, id = ui.sel, lite = c => ({ r: dm.cardRow(d, c), card: c, lite: true });
  if (cb) {
    if (cb.rows.some(x => x.id === id)) return { r: cb.rows.find(x => x.id === id) };
    const c = d.party[id]; if (c && !cb.rows.some(x => x.card === id)) return lite(c);
    return { r: runSel(cb, ui) };
  }
  const list = dm.walkList(d), seat = v => v === dm.DM_SEAT && d.rules.dmTurn;
  const want = d.party[id] || seat(id) ? id : d.walk.at && (d.party[d.walk.at] || seat(d.walk.at)) ? d.walk.at : list[0] || Object.keys(d.party)[0] || "";
  if (seat(want)) return { r: null, seat: true };
  return d.party[want] ? lite(d.party[want]) : { r: null };
}

// ------------------------------------------------------------------ list
export function seatRow(d, id, { sel = false, turn = false, n = "" } = {}) {
  const c = d.party[id], me = id === dm.DM_SEAT;
  if (!me && !c) return "";
  const pct = c ? Math.round(100 * c.cur / Math.max(1, c.hp)) : 0;
  const tags = c && c.dead ? `<i class="tag">Dead</i>` : c && c.cur === 0 ? `<i class="tag">Down</i>` : "";
  const sub = me ? "" : [`AC ${c.ac}`, `PP ${c.pp}`].concat(c.conds, c.exh ? [`Exhaustion ${c.exh}`] : [], c.conc ? ["Concentrating"] : []).join(" \u00b7 ");
  const roll = d.rules.explore === "roll" && id in d.walk.rolls ? `<span class="dmi-roll" aria-label="Rolled ${d.walk.rolls[id]}">${d.walk.rolls[id]}</span>` : "";
  return `<div class="dmi seat${sel ? " on" : ""}${turn ? " turn" : ""} friend"${turn ? ` aria-current="true"` : ""}>
    <span class="dmi-n">${n}</span>
    <button class="dmi-main" data-a="dmSel" data-id="${esc(id)}" aria-pressed="${sel}">
      <i class="dmi-side" aria-hidden="true">${me ? ICONS.flag : ICONS.shield}</i>
      <span class="dmi-body"><span class="dmi-name"><span>${esc(me ? dmSeatName(d) : c.name)}</span>${tags}</span>${sub ? `<span class="dmi-sub">${esc(sub)}</span>` : ""}</span>
      ${roll}${me ? "" : `<span class="dmi-hp" style="--hh:${dm.hpHueOf(pct)}"><b>${c.cur}</b>/${c.hp}${c.temp ? `<em>+${c.temp}</em>` : ""}</span>`}</button></div>`;
}

// ------------------------------------------------------------------ pane pieces
export function seatPane(d) {
  return `<div class="dmpane"><section class="dmsec dmid"><div class="dmhead"><div><h2 class="dmname">${esc(dmSeatName(d))}</h2><span class="sub2">DM turn</span></div></div>
    ${moveBtns(d, dm.DM_SEAT)}</section></div>`;
}
const moveBtns = (d, id) => {
  const list = dm.walkList(d), i = list.indexOf(id);
  return i < 0 || d.combat ? "" : `<div class="btnrow"><button class="btn sm" data-a="dmSeatMove" data-id="${esc(id)}" data-v="-1"${i === 0 ? " disabled" : ""}>Move up</button><button class="btn sm" data-a="dmSeatMove" data-id="${esc(id)}" data-v="1"${i === list.length - 1 ? " disabled" : ""}>Move down</button></div>`;
};
function ago(ts, now = Date.now()) {
  const m = Math.max(0, Math.round((now - ts) / 60000));
  if (m < 2) return "Just now";
  if (m < 90) return m + " min ago";
  const h = Math.round(m / 60); if (h < 36) return h + " h ago";
  return Math.round(h / 24) + " days ago";
}
// Everything from the player's card, and what the DM can do to the player.
export function cardGroup(s, c) {
  const d = s.d, away = d.away.includes(c.id), img = imageFor("pc:" + c.id), id = esc(c.id);
  const stat = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
  return `<div class="stack"><p class="sub2">Level ${c.level} ${esc(c.cls)}${c.sub ? ", " + esc(c.sub) : ""}${c.species ? " \u00b7 " + esc(c.species) : ""} \u00b7 ${c.man ? "Typed in" : "Sent " + ago(c.at).toLowerCase()}</p>
    <div class="dmstats">${stat("AC", c.ac)}${stat("Speed", c.speed)}${stat("Initiative", sgn(c.init))}${c.dc != null ? stat("Spell DC", c.dc) : ""}${stat("Perception", c.pp)}${stat("Insight", c.pi)}${stat("Invest.", c.pinv)}${dm.milestone(d) || !c.xp ? "" : stat("XP", fmt(c.xp))}</div>
    <div class="dmsaves">${AB.map(([a, l]) => `<span><em>${l}</em> ${sgn(c.saves[a])}</span>`).join("")}</div>
    ${c.langs ? `<p class="sub2">Languages: ${esc(c.langs)}</p>` : ""}
    ${moveBtns(d, c.id)}
    <div class="btnrow">${d.combat && !d.combat.rows.some(r => r.card === c.id) && !c.dead ? `<button class="btn sm pri" data-a="dmLateParty" data-id="${id}">Join fight</button>` : ""}
      <button class="btn sm" data-a="dmAway" data-id="${id}" aria-pressed="${away}">${away ? "Away" : "Here"}</button>
      <button class="btn sm" data-a="dmPcEdit" data-id="${id}">Edit character</button></div>
    <div class="btnrow"><span class="dmpc-pic dmcard-pic">${portrait({ kind: "pc", name: c.name, card: c.id, conds: [] }, { [c.id]: c }, true)}</span><button class="btn sm" data-a="dmPcImg" data-id="${id}">${img ? "Change image" : "Add image"}</button>${img ? `<button class="btn sm ghost" data-a="dmPcImgDel" data-id="${id}">Remove image</button>` : ""}
      <button class="btn sm danger" data-a="dmCardRemove" data-id="${id}">${s.ui.confirm === "card:" + c.id ? "Tap again to remove" : "Remove player"}</button></div></div>`;
}
export const cardResist = (s, c) => `<div class="dmlabrow"><h5 class="dmlab">Resistances</h5></div>${resChips((s.d.pcfx || {})[c.id], "dmPcRes", `data-id="${esc(c.id)}"`)}`;

// ------------------------------------------------------------------ adding players
export function addPlayers() {
  return `<div class="panel dmaddp"><div class="panel-head"><h2>Add players</h2></div><div class="panel-body stack">
      <div class="btnrow"><button class="btn pri" data-a="dmPcOpen">Add player</button></div>
      <label class="field"><span class="lab">Codes from Send to DM</span><textarea class="f mono" id="dm-code" rows="3" placeholder="CRP1...." spellcheck="false"></textarea></label>
      <div class="btnrow"><button class="btn" data-a="dmImport">Import</button><button class="btn" data-a="dmPickFile">Open file</button><input type="file" id="dm-file" accept=".json,application/json,text/plain" data-dmc-file hidden></div>
    </div></div>`;
}

// ------------------------------------------------------------------ Table outside a fight
export function renderExplore(app, s) {
  const d = s.d, ui = s.ui, w = d.walk, list = dm.walkList(d), t = tableSel(d, ui);
  const out = Object.values(d.party).filter(c => !dm.here(d, c)).sort((a, b) => a.name.localeCompare(b.name));
  const ic = k => `<i class="bi" aria-hidden="true">${ICONS[k]}</i>`;
  const now = !list.length ? "No players" : !list.includes(w.at) ? "Not started" : (w.at === dm.DM_SEAT ? dmSeatName(d) : d.party[w.at].name) + "'s turn";
  const bar = `<div class="dmf-bar"><div class="dmf-turn"><b>Exploring \u00b7 Round ${w.n}</b><span>${esc(now)}</span></div>
    <div class="dmf-btns"><button class="btn pri" data-a="dmNext" title="Next turn (N)"${list.length ? "" : " disabled"}>${ic("play")}${list.includes(w.at) ? "Next turn" : "Start"}</button>
      <button class="btn" data-a="dmPrep">${ic("sword")}New fight</button>
      <button class="btn" data-a="dmUndo"${ui.undoN ? "" : " disabled"}>${ic("back")}Undo</button>
      <button class="btn" data-a="dmAddToggle" aria-pressed="${!!ui.add}">${ic("plus")}Add</button>
      <button class="btn dmf-mb" data-a="dmMoreToggle" aria-expanded="${!!ui.more}">${ic("more")}More</button>
      <span class="dmf-more${ui.more ? " open" : ""}">${d.rules.explore === "roll" ? `<button class="btn ghost" data-a="dmSeatRoll">${ic("dice")}Roll order</button>` : ""}
        <button class="btn ghost" data-a="dmSeatReset">${ic("flag")}Restart rounds</button>
        <button class="btn ghost" data-a="dmLongRest">${ui.confirm === "rest" ? "Restore party HP?" : "Long rest"}</button>
        <button class="btn ghost" data-a="dmFightsOpen">${ic("book")}Saves</button>
        <button class="btn ghost" data-a="dmRulesOpen" aria-label="Campaign setup">${ic("settings")}Setup</button>
        <button class="btn ghost" data-a="dmScreenOpen" aria-label="Table screen options">${ic("eye")}Screen</button></span></div></div>`;
  if (!Object.keys(d.party).length) return `<div class="dmf">${bar}${addPlayers()}</div>`;
  const rows = list.map((id, i) => seatRow(d, id, { sel: t.seat ? id === dm.DM_SEAT : !!t.card && t.card.id === id, turn: id === w.at, n: i + 1 })).join("");
  const gone = out.length ? `<h5 class="dmlab">Away</h5>${out.map(c => seatRow(d, c.id, { sel: !!t.card && t.card.id === c.id })).join("")}` : "";
  const side = app.modal && app.modal.type === "dmQuick" ? "" : t.seat ? seatPane(d) : t.r ? pane(app, s, t.r, t.card.id === w.at, t.card) : "";
  return `<div class="dmf">${bar}${ui.add ? addPlayers() : ""}
    <div class="dmf-grid"><div class="dmf-list" role="list" aria-label="Dungeon order">${rows}${gone}</div><div class="dmf-side">${side}</div></div></div>`;
}

// ------------------------------------------------------------------ campaign setup
export function rulesModal(s) {
  const d = s.d, R = d.rules;
  const seg = (k, cur, opts, act = "dmRule") => `<div class="seg" role="group" aria-label="${k}">${opts.map(([v, l]) => `<button data-a="${act}" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join("")}</div>`;
  const row = (label, control) => `<div class="dmrule"><span class="lab">${label}</span>${control}</div>`;
  return modalShell("Campaign setup", `<div class="stack">
    ${row("Leveling", seg("lvl", R.lvl, [["xp", "XP"], ["milestone", "Milestone"]]))}
    ${R.lvl === "xp" ? row("XP pace", seg("XP pace", d.opts.xpMode || "normal", dm.XP_MODES.map(m => [m[0], m[1]]), "dmXpMode")) : ""}
    ${row("Dungeon order", seg("explore", R.explore, [["seat", "Seats"], ["roll", "Rolled"]]))}
    ${row("DM turn", seg("dmTurn", R.dmTurn ? "1" : "0", [["0", "Off"], ["1", "On"]]))}
    ${R.dmTurn ? `<label class="field"><span class="lab">DM turn name</span><input class="f" maxlength="24" data-dmrule="dmName" value="${esc(R.dmName)}" placeholder="DM" autocomplete="off"></label>` : ""}
    ${row("Player initiative", seg("pcInit", d.opts.pcInit ? "roll" : "type", [["type", "Typed"], ["roll", "Rolled"]]))}
    ${row("Enemy initiative", seg("mInit", R.mInit, [["each", "Each"], ["group", "Per kind"], ["score", "10 + bonus"]]))}
    ${row("Enemy HP", seg("mHp", R.mHp, [["avg", "Average"], ["roll", "Rolled"], ["max", "Maximum"]]))}
    ${row("Enemy critical hits", seg("crit", R.crit, [["dice", "Double dice"], ["max", "Max + roll"]]))}
    <label class="field"><span class="lab">House rules</span><textarea class="f" rows="5" maxlength="600" data-dmrule="notes">${esc(R.notes)}</textarea></label>
    <div class="btnrow"><button class="btn sm" data-a="dmRulesShow">Show on TV</button></div>
  </div>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
}
