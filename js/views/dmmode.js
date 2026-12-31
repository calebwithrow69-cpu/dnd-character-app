// DM mode. Same shell as the character sheet (tab rail on a laptop, bottom bar on a phone).
// Three tabs: Table (play: js/views/dmtable.js, dmrun.js), Bestiary, Studio. ASCII only.
import { esc, topbar, modalShell, ICONS } from "../ui.js";
import { XP_TABLE } from "../rules.js";
import * as dm from "../dmmode.js";
import { statBlock } from "./statblock.js";
import { renderDmRun, resChips, pane } from "./dmrun.js";
import { renderDmView } from "./dmview.js";
import { renderDmSetup } from "./dmsetup.js";
import { renderExplore, rulesModal, seatPane, tableSel } from "./dmtable.js";
import { renderBestiary, bestUi, markBox } from "./bestiary.js";
import { renderStudio, fullScreen } from "./studio.js";
import { unsavedList, studioState } from "./studioparts.js";
import { imageFor } from "../dmimages.js";
import { groupKey, DTYPES, DTYPE_LIST } from "../tvfx.js";
import { portrait } from "./dmview.js";

export const dmUiDefault = () => ({ tab: "combat", prep: false, side: "enemies", sel: "", adv: "", rlog: [], msg: "", confirm: "", q: "", ...bestUi(), limit: 40, cview: "work", add: false, qty: {}, pcOff: [] });
const ANVIL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13c0 3-2.5 5-6 5v3l2 3H8l2-3v-3C6.5 11 4 9 3 7h5zM6 20h13"/></svg>`;
const TV = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`;
// The id stays "combat" so stored screens and links keep working; the tab reads Table.
export const DM_TABS = [["combat", "Table", ICONS.sword], ["bestiary", "Bestiary", ICONS.book], ["studio", "Studio", ANVIL]];
const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const fmt = n => Number(n).toLocaleString("en-US");

let _confirm = "";
export const setConfirm = v => { _confirm = v || ""; };
const sure = (key, label, again = "Tap again") => (_confirm === key ? again : label);

// ------------------------------------------------------------------ the library's bestiary
const monCache = { src: null, byId: null };
export function monsterIndex(app) {
  const list = (app.library && app.library.monsters) || [];
  if (monCache.src !== list) { monCache.src = list; monCache.byId = new Map(list.map(m => [m.id, m])); }
  const mine = (app.dmm && app.dmm.d.mons) || [];
  return mine.length ? { get: id => mine.find(m => m.id === id) || monCache.byId.get(id) } : monCache.byId;
}
// A monster or a creature-book entry, in one shape for the list. `block` is the full stat block when there is one.
export function bestiary(app) {
  const s = app.dmm, out = [], lib = (app.library && app.library.monsters) || [];
  const full = m => ({ id: "m:" + m.id, name: m.name, type: m.type || "", size: m.size || "", cr: m.cr, xp: m.xp, hp: m.hp, ac: m.ac, block: m });
  s.d.creatures.forEach(c => { const block = c.mid ? lib.find(m => m.id === c.mid) : null; out.push({ id: c.id, name: c.name, type: block ? block.type : "", size: block ? block.size : "", cr: c.cr, xp: c.xp, hp: c.hp, ac: c.ac, block, book: "Mine", mine: true }); });
  (s.d.mons || []).forEach(m => out.push({ ...full(m), book: "Mine", mine: true }));
  lib.forEach(m => out.push({ ...full(m), book: m.src || "SRD", mine: false }));
  return out;
}

// Load a saved encounter: the same dropdown in fight setup and in the Bestiary.
export const encLoad = d => d.encs.length ? `<label class="field"><span class="lab">Load encounter</span><select class="f" data-dmf="b-load"><option value="">Choose</option>${d.encs.map(e => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join("")}</select></label>` : "";

// ------------------------------------------------------------------ shell
export function renderDmMode(app) {
  const s = app.dmm, ui = s.ui, d = s.d;
  if (!DM_TABS.some(t => t[0] === ui.tab)) ui.tab = "combat";
  // Creating or editing in Studio takes the whole window: no header, no tab rail. Exit or Back leads to the Studio list.
  if (ui.tab === "studio" && fullScreen(s)) return `<div class="dmview swview"><main class="dmmode">${renderStudio(app, s)}</main></div>`;
  const body = { combat: combatTab, bestiary: renderBestiary, studio: renderStudio }[ui.tab](app, s);
  return `<div class="sheetview dmview">
    ${topbar(dm.readIndex().list.find(x => x.id === dm.activeId()).name, "Dungeon Master", { back: "goHome", backLabel: "Main menu", actions: [{ a: "dmCampOpen", label: "Campaigns", icon: "book" }] })}
    <main class="wrap page wide dmmode">
      ${ui.msg ? `<p class="small dmmsg" role="status">${esc(ui.msg)}</p>` : ""}
      ${body}
    </main>
    <nav class="tabs" aria-label="DM sections"><div class="in" style="grid-template-columns:repeat(${DM_TABS.length},1fr)">
      ${DM_TABS.map(([id, label, icon]) => `<button data-a="dmTab" data-v="${id}" ${ui.tab === id ? 'aria-current="page"' : ""}>${icon}<span>${label}</span>${id === "combat" && d.combat ? `<i class="newdot" aria-hidden="true"></i>` : ""}</button>`).join("")}
    </div></nav></div>`;
}

// ------------------------------------------------------------------ 2. combat
function combatTab(app, s) {
  const cb = s.d.combat;
  // One screen, told apart by what is going on: a finished fight shows its results, a new one is being picked, else play.
  if (cb && cb.over) return `<div class="dmph"><h2>${dm.milestone(s.d) ? "Fight over" : "XP results"}</h2><div class="btnrow"><button class="btn sm ghost" data-a="dmRulesOpen" aria-label="Campaign setup">Setup</button><button class="btn sm" data-a="dmBackFight">Back to fight</button><button class="btn sm danger" data-a="dmCloseFight">${sure("closefight", "Close fight", "Tap again")}</button></div></div>${rewardsTab(app, s)}`;
  if (cb) return renderDmRun(app, s);
  if (s.ui.prep) return `<div class="dmph"><h2>New fight</h2><div class="btnrow"><button class="btn sm ghost" data-a="dmRulesOpen" aria-label="Campaign setup">Setup</button><button class="btn sm" data-a="dmPrepCancel">Cancel</button></div></div>${renderDmSetup(app, s)}`;
  return renderExplore(app, s);
}

// ------------------------------------------------------------------ 5. rewards
export function rewardPlan(d) {
  const cb = d.combat, fromFight = dm.defeatedXp(cb), base = fromFight + d.rw.xp, total = dm.adjXp(d, base), rec = dm.recipients(d);
  const xp = dm.splitEven(total, rec.n), gp = dm.splitEven(d.rw.gp, rec.n);
  const people = rec.cards.map(c => {
    // A character typed in by hand has at least the XP its level needs. A code with no XP stays unknown.
    const base = c.man ? Math.max(c.xp, XP_TABLE[c.level - 1]) : c.xp;
    const paid = !!(cb && cb.paid), known = base > 0 || c.level === 1, after = paid ? base : base + xp.each;
    return { c, known, base, paid, up: known ? Math.max(c.level, dm.levelFor(after, XP_TABLE)) : c.level, after };
  });
  return { fromFight, base, mult: dm.xpMult(d), count: dm.defeatedCount(cb), foes: cb ? cb.rows.filter(r => r.kind === "mon").length : 0, total, xp, gp, n: rec.n, people, paid: !!(cb && cb.paid) };
}
export function rewardTable(p, d) {
  if (dm.milestone(d)) return `<div class="dmbtable"><div><span>Defeated</span><b>${p.count} of ${p.foes}</b></div><div><span>Gold</span><b>${fmt(d.rw.gp)}</b></div></div>`;
  return `<div class="dmbtable"><div><span>Defeated</span><b>${p.count} of ${p.foes}</b></div><div><span>Combat XP</span><b>${fmt(p.fromFight)}</b></div><div><span>Total XP</span><b>${fmt(p.total)}</b></div><div><span>Pace</span><b>${esc(dm.XP_MODES.find(m => m[2] === p.mult)[1])}</b></div><div><span>Gold</span><b>${fmt(d.rw.gp)}</b></div></div>`;
}
export function rewardEach(p, s) {
  const ask = s.ui.confirm === "rwapply";
  if (dm.milestone(s.d)) return `<div class="panel-head"><h2>Each character</h2></div><div class="panel-body flush">
      <div class="rowline"><span class="nm">Gold<span class="sub2">${p.gp.left ? `Left over: ${fmt(p.gp.left)} gp` : "Nothing left over"}</span></span><b>${fmt(p.gp.each)} gp</b></div></div>`;
  return `<div class="panel-head"><h2>Each character</h2><span class="btnrow"><button class="btn sm" data-a="dmRwCopy">Copy summary</button>${p.paid ? `<span class="chip dmchip">XP applied</span>` : `<button class="btn sm pri" data-a="dmRwApply"${p.people.some(x => x.known) ? "" : " disabled"}>${ask ? "Tap again" : "Apply to party"}</button>`}</span></div><div class="panel-body flush">
      <div class="rowline"><span class="nm">Per character<span class="sub2">${p.xp.left || p.gp.left ? `Left over: ${fmt(p.xp.left)} XP, ${fmt(p.gp.left)} gp` : "Nothing left over"}</span></span><b>${fmt(p.xp.each)} XP \u00b7 ${fmt(p.gp.each)} gp</b></div>
      ${p.people.map(({ c, known, up, paid, base }) => `<div class="rowline"><span class="nm">${esc(c.name)}<span class="sub2">Level ${c.level}${known ? "" : " \u00b7 XP not sent"}</span></span>${up > c.level ? `<span class="chip dmchip dmup">Level ${up}</span>` : `<span class="sub2">${known ? fmt(base + (paid ? 0 : p.xp.each)) + " XP" : ""}</span>`}</div>`).join("")}
    </div>`;
}
function rewardsTab(app, s) {
  const d = s.d, p = rewardPlan(d), party = Object.values(d.party).sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="panel"><div class="panel-head"><h2>Reward</h2></div><div class="panel-body stack">
      <div id="dm-rw-tbl">${rewardTable(p, d)}</div>
      <div class="grid2">${dm.milestone(d) ? "" : `<label class="field"><span class="lab">Bonus XP</span><input class="f num" type="number" inputmode="numeric" min="0" data-dmf="rwxp" value="${d.rw.xp || ""}" placeholder="0"></label>`}
        <label class="field"><span class="lab">Gold</span><input class="f num" type="number" inputmode="numeric" min="0" data-dmf="rwgp" value="${d.rw.gp || ""}" placeholder="0"></label></div>
      ${party.length ? `<p class="lab" style="margin-top:4px">Shared by</p><div class="dmchips">${party.map(c => `<button class="chip chipbtn" data-a="dmRwSkip" data-id="${esc(c.id)}" aria-pressed="${!d.rw.skip.includes(c.id) && !c.dead}" ${c.dead ? "disabled" : ""}>${esc(c.name)}</button>`).join("")}</div>`
        : `<div class="grid2"><label class="field"><span class="lab">Characters</span><input class="f num" type="number" inputmode="numeric" min="1" max="12" data-dmf="encn" value="${d.enc.n}"></label></div>`}
    </div></div>
    <div class="panel" id="dm-rw-out">${rewardEach(p, s)}</div>`;
}

// ------------------------------------------------------------------ combat > screen (what the table screen shows)
const seg = (k, v, opts) => `<div class="seg" role="group" aria-label="${k}">${opts.map(([val, l]) => `<button data-a="dmTblSet" data-k="${k}" data-v="${val}" aria-pressed="${v === val}">${l}</button>`).join("")}</div>`;
const seg2 = (k, cur, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-a="dmDeath" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join("")}</div>`;
const tog = (k, on, label) => `<div class="tbrow"><span>${label}</span><button class="chip chipbtn" data-a="dmTblTog" data-k="${k}" aria-pressed="${on}">${on ? "On" : "Off"}</button></div>`;
const choice = (label, control) => `<div class="tbrow"><span>${label}</span>${control}</div>`;
export function screenView(app, s) {
  const T = s.d.table, cb = s.d.combat;
  const rows = cb ? cb.rows : [];
  const swatch = [["gold", "#e8b84f"], ["teal", "#4fc3b0"], ["crimson", "#d8493f"], ["violet", "#a58be8"]];
  return `<div class="tblgrid"><div class="stack">
      <div class="btnrow"><button class="btn pri" data-a="dmViewOpen">Open here</button><button class="btn" data-a="dmViewWindow">New window</button>
        <button class="btn${T.blank ? " pri" : ""}" data-a="dmTblTog" data-k="blank" aria-pressed="${T.blank}">Blank</button></div>
      <div class="vprevbox" aria-label="Preview">${renderDmView(app, { preview: true })}</div>
      <p class="dmkeys" aria-label="Screen keys"><span><kbd>Esc</kbd> Exit</span><span><kbd>F</kbd> Full screen</span><span><kbd>Space</kbd> Next turn</span><span><kbd>Double tap</kbd> Top left exits</span></p>
      <div class="panel"><div class="panel-head"><h2>Push message</h2>${T.msg.on ? `<span class="chip dmchip">Showing</span>` : ""}</div><div class="panel-body stack">
        <label class="field"><span class="lab">Title</span><input class="f" id="tb-mt" maxlength="80" value="${esc(T.msg.title)}" autocomplete="off"></label>
        <label class="field"><span class="lab">Text</span><textarea class="f" id="tb-mx" rows="3" maxlength="600">${esc(T.msg.text)}</textarea></label>
        <div class="btnrow"><button class="btn pri" data-a="dmMsgPush">Push to screen</button><button class="btn" data-a="dmMsgClear" ${T.msg.on ? "" : "disabled"}>Clear</button></div>
      </div></div></div>
    <div class="stack">
      <div class="panel"><div class="panel-head"><h2>Show</h2></div><div class="panel-body">
        ${tog("show.party", T.show.party, "Party")}${tog("show.foes", T.show.foes, "Enemies")}${tog("show.order", T.show.order, "Initiative")}${tog("initNums", T.initNums, "Initiative numbers")}
        ${tog("show.round", T.show.round, "Round")}${tog("show.now", T.show.now, "Current creature")}${tog("show.next", T.show.next, "Next up")}
        ${tog("conds", T.conds, "Conditions")}${tog("condRounds", T.condRounds, "Rounds left")}${tog("conc", T.conc, "Concentration")}</div></div>
      <div class="panel"><div class="panel-head"><h2>Health</h2></div><div class="panel-body">
        ${choice("Party", seg("partyHp", T.partyHp, [["numbers", "Numbers"], ["bar", "Bar"], ["none", "None"]]))}
        ${choice("Enemies", seg("foeHp", T.foeHp, [["bloodied", "Bloodied"], ["bar", "Bar"], ["numbers", "Numbers"], ["none", "None"]]))}
        ${choice("Armor class", seg("ac", T.ac, [["off", "Off"], ["party", "Party"], ["all", "All"]]))}
        ${choice("Defeated", seg("defeated", T.defeated, [["dim", "Dim"], ["hide", "Hide"]]))}</div></div>
      <div class="panel"><div class="panel-head"><h2>Look</h2></div><div class="panel-body">
        ${choice("Theme", seg("theme", T.theme, [["dark", "Dark"], ["parchment", "Parchment"]]))}
        ${choice("Accent", `<div class="tbsw" role="group" aria-label="Accent">${swatch.map(([k, c]) => `<button data-a="dmTblSet" data-k="accent" data-v="${k}" style="background:${c}" aria-label="${k}" aria-pressed="${T.accent === k}"></button>`).join("")}</div>`)}
        ${choice("Text", seg("text", T.text, [["s", "S"], ["m", "M"], ["l", "L"], ["xl", "XL"]]))}
        ${choice("Portraits", seg("size", T.size, [["s", "S"], ["m", "M"], ["l", "L"]]))}</div></div>
      <div class="panel"><div class="panel-head"><h2>Hit effects</h2></div><div class="panel-body">
        ${tog("snd", T.snd, "Hit sounds")}${tog("shk", T.shk, "Screen shake")}${tog("nums", T.nums, "Damage numbers")}</div></div>
      <div class="panel"><div class="panel-head"><h2>Low health</h2></div><div class="panel-body">
        ${choice("Pulse and rage", `<span class="seg" role="group" aria-label="Low health pulse and rage"><button data-a="dmCalm" aria-pressed="${!(s.d.opts && s.d.opts.calm)}">On</button><button data-a="dmCalm" aria-pressed="${!!(s.d.opts && s.d.opts.calm)}">Off</button></span>`)}</div></div>
      <div class="panel"><div class="panel-head"><h2>Defeat animation</h2></div><div class="panel-body">
        ${choice("Play", seg2("on", T.death.on ? "1" : "0", [["1", "On"], ["0", "Off"]]))}
        ${choice("Style", seg2("style", T.death.style, [["burst", "Burst"], ["shatter", "Shatter"], ["fade", "Fade"]]))}
        ${choice("XP popup", seg2("xp", T.death.xp ? "1" : "0", [["1", "On"], ["0", "Off"]]))}
        ${choice("Length", seg2("ms", String(T.death.ms), [["2200", "Short"], ["3200", "Normal"], ["4800", "Long"]]))}</div></div>
      <div class="panel"><div class="panel-head"><h2>Creatures</h2></div><div class="panel-body">
        ${rows.length ? rows.map(r => `<div class="tbrow"><span>${esc(r.name)}${r.alias ? ` <em class="sub2">as ${esc(r.alias)}</em>` : ""}</span><button class="chip chipbtn" data-a="dmRowHideId" data-id="${esc(r.id)}" aria-pressed="${!r.hid}" aria-label="${esc(r.name)} on table">${r.hid ? "Hidden" : "Shown"}</button></div>`).join("") : `<p class="sub2">No fight running.</p>`}</div></div>
    </div></div>`;
}

// ------------------------------------------------------------------ modals
// A character the DM types in: for a player who does not use the app. Saved as an ordinary party card.
function pcModal(app, s, m) {
  const old = m.card && s.d.party[m.card], v = k => old && old[k] != null ? old[k] : "";
  const f = (id, label, ph = "", val = "", num = true) => `<label class="field"><span class="lab">${label}</span><input class="f${num ? " num" : ""}" id="${id}" data-enter="dmPcSave" ${num ? 'type="number" inputmode="numeric"' : 'maxlength="60" autocomplete="off"'} placeholder="${ph}" value="${esc(val)}"></label>`;
  const classes = ((app.library && app.library.classes) || []).map(c => `<option value="${esc(c.name)}" data-hd="${c.hd || 8}"${old && old.cls === c.name ? " selected" : ""}>${esc(c.name)}</option>`).join("");
  // A hit point total the app guessed is left blank when editing, so a new class or level guesses again.
  const hd = (((app.library && app.library.classes) || []).find(c => old && c.name === old.cls) || {}).hd || 8;
  const guess = old && old.man ? dm.guessHp(hd, old.level, dm.abMod((old.abil && old.abil.con) || 13)) : 0, guessed = !!guess && old.hp === guess;
  const A = old && old.abil || {}, ab = [["str", "Str"], ["dex", "Dex"], ["con", "Con"], ["int", "Int"], ["wis", "Wis"], ["cha", "Cha"]];
  return modalShell(old ? "Edit character" : "Add character", `<div class="stack">
      <div class="grid3">${f("pc-name", "Name", "", v("name"), false)}<label class="field"><span class="lab">Class</span><select class="f" id="pc-cls"><option value="" data-hd="8">Other</option>${classes}</select></label>${f("pc-lv", "Level", "1", v("level"))}</div>
      <div class="grid3">${f("pc-ac", "AC", "10", v("ac"))}${f("pc-hp", "Max HP", "guess", v("hp")).replace('id="pc-hp"', guessed ? 'id="pc-hp" data-guess' : 'id="pc-hp"')}</div>
      <p class="sub2" id="pc-guess" aria-live="polite"></p>
      <details class="dmadv"${old && old.abil ? " open" : ""}><summary>Advanced entry</summary><div class="stack">
        <div class="grid3">${ab.map(([k, l]) => f("pc-" + k, l, k === "con" ? "13" : "10", A[k] != null ? A[k] : "")).join("")}</div>
        <div class="grid3">${f("pc-sp", "Speed", "30", v("speed"))}${f("pc-init", "Initiative bonus", "Dex mod", v("init"))}${f("pc-pp", "Passive Perception", "Wis mod + 10", v("pp"))}</div>
        <div class="grid3">${f("pc-dc", "Spell DC", "", v("dc"))}</div></div></details>
      <div class="btnrow"><button class="btn pri" data-a="dmPcSave">${old ? "Save" : "Add"}</button></div></div>`);
}
export function renderDmModal(app) {
  const m = app.modal, s = app.dmm;
  if (m.type === "dmSend") return sendModal(m);
  if (m.type === "dmCamps") return campsModal(m);
  if (m.type === "dmCampName") return campNameModal(m);
  if (!s) return "";
  if (m.type === "dmRow") return rowModal(s, m);
  if (m.type === "dmCreature") return creatureModal(s, m);
  if (m.type === "dmMon") return monModal(app, s, m);
  if (m.type === "dmPc") return pcModal(app, s, m);
  if (m.type === "dmRules") return rulesModal(s);
  if (m.type === "dmInit") return initModal(s);
  if (m.type === "dmQuick") return quickModal(app, s, m);
  if (m.type === "dmEdit") return editModal(app, s, m);
  if (m.type === "dmFights") return fightsModal(app, s);
  if (m.type === "swLeave") return leaveModal(s);
  if (m.type === "dmScreen") return modalShell("Table screen", `<div class="dmscreenm">${screenView(app, s)}</div>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
  return "";
}
// Leaving Studio with changes that Save has not written.
function leaveModal(s) {
  const visit = studioState(s).visit, list = unsavedList(s).filter(m => visit.includes(m.id));
  return modalShell("Save before leaving?", `<ul class="sw-leave">${list.map(m => `<li>${esc(m.name)}</li>`).join("")}</ul>`,
    `<button class="btn ghost" data-a="closeModal">Cancel</button><button class="btn danger" data-a="swDiscard">Don't save</button><button class="btn pri" data-a="swSaveExit">${list.length > 1 ? "Save all" : "Save"}</button>`);
}
// Saved fights: save the running fight under a name, load one later (it replaces the current fight).
function fightsModal(app, s) {
  const d = s.d, cb = d.combat, ui = s.ui, live = cb && cb.rows.length;
  const when = t => t ? new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
  const list = (d.fights || []).map(f => {
    const nE = f.combat.rows.filter(r => !dm.isFriend(r) && !r.out).length, nP = f.combat.rows.filter(dm.isFriend).length;
    return `<div class="dmfr"><span class="dmfr-n"><b>${esc(f.name)}</b><span>${nP} players \u00b7 ${nE} enemies left \u00b7 Round ${f.combat.round} \u00b7 ${esc(when(f.at))}</span></span>
      <button class="btn sm pri" data-a="dmFightLoad" data-id="${esc(f.id)}">${ui.confirm === "fl:" + f.id ? "Replace fight?" : "Load"}</button>
      <button class="btn sm ghost" data-a="dmFightDel" data-id="${esc(f.id)}">${ui.confirm === "fd:" + f.id ? "Sure?" : "Delete"}</button></div>`;
  }).join("");
  return modalShell("Saved fights", `<div class="stack">
    ${live ? `<div class="dmsave"><label class="field"><span class="lab">Name</span><input class="f" id="dm-fname" maxlength="60" placeholder="Goblin cave, round 3" data-enter="dmFightSave"></label><button class="btn sm pri" data-a="dmFightSave">Save fight</button></div>` : ""}
    ${list || `<p class="sub2">None saved.</p>`}</div>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
}
// Edit stats: this fight only, until Save as new monster.
function editModal(app, s, m) {
  const cb = s.d.combat, r = cb && cb.rows.find(x => x.id === m.id); if (!r) return "";
  const mon = r.mid ? monsterIndex(app).get(r.mid) : null, fx = t => ((r.fx || []).find(f => f.n === "Edited" && f.t === t) || {}).v || 0;
  const f = (id, label, val, ph = "") => `<label class="field"><span class="lab">${label}</span><input class="f num" id="${id}" type="number" inputmode="numeric" value="${val}" placeholder="${ph}"></label>`;
  return modalShell("Edit " + esc(r.name), `<div class="stack">
      <div class="grid3">${f("ed-hp", "Max HP", r.hp)}${f("ed-cur", "Current HP", r.cur)}${f("ed-ac", "AC", r.ac)}</div>
      <div class="grid3">${f("ed-init", "Initiative bonus", r.bonus)}${mon ? f("ed-atk", "Attack bonus", fx("atk"), "+0") + f("ed-dmg", "Damage bonus", fx("dmg"), "+0") : ""}</div>
      ${mon ? `<p class="sub2">Applies to this creature in this fight only.</p>` : ""}</div>`,
    `<button class="btn" data-a="closeModal">Cancel</button>${mon ? `<button class="btn" data-a="dmEditNew">Save as new monster</button>` : ""}<button class="btn pri" data-a="dmEditSave">Apply</button>`);
}
// Phones: the person pane in a window. In a fight the arrows step through the initiative order and Next turn opens the next creature.
function quickModal(app, s, m) {
  const d = s.d, cb = d.combat, t = tableSel(d, { ...s.ui, sel: m.id });
  if (!t.r && !t.seat) return "";
  const cur = t.lite ? !cb && d.walk.at === t.card.id : cb && cb.started && cb.rows[cb.turn] === t.r;
  const body = t.seat ? seatPane(d) : pane(app, s, t.r, cur, t.lite ? t.card : null);
  const foot = `<button class="iconbtn" data-a="dmStep" data-n="-1" aria-label="Previous">${ICONS.back}</button><button class="iconbtn dmfwd" data-a="dmStep" data-n="1" aria-label="Next">${ICONS.back}</button><button class="btn" data-a="dmUndo"${s.ui.undoN ? "" : " disabled"}>Undo</button><button class="btn pri" data-a="dmNext">${(cb ? cb.started : d.walk.at) ? "Next turn" : "Start"}</button>`;
  return modalShell(t.seat ? "DM turn" : t.r.name, `<div class="dmq">${body}</div>`, foot);
}
// Initiative sheet: every hero with a number box; each number goes to the fight (and the table screen) as it is typed.
function initModal(s) {
  const cb = s.d.combat; if (!cb) return "";
  const pcs = cb.rows.filter(r => r.kind === "pc" && !r.out), foes = cb.rows.filter(r => r.kind !== "pc" && r.init != null);
  const left = pcs.filter(r => r.init == null).length;
  return modalShell("Initiative", `<div class="stack">
      <div class="dminits">${pcs.map(r => `<label class="dminit-row"><span><b>${esc(r.name)}</b><small>Total, bonus included</small></span><input class="f num" type="number" inputmode="numeric" data-dminit data-id="${esc(r.id)}" value="${r.init == null ? "" : r.init}" placeholder="--" aria-label="Initiative, ${esc(r.name)}"></label>`).join("") || `<p class="sub2">No players in this fight.</p>`}</div>
      ${foes.length ? `<div><p class="lab">Rolled for enemies</p><div class="dmchips">${foes.slice().sort((a, b) => b.init - a.init).map(r => `<button class="chip chipbtn dmchip" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}" aria-label="${esc(r.name)} ${r.init}, ${r.hid ? "hidden" : "shown"} on table">${esc(r.name)} ${r.init}${r.hid ? " (hidden)" : ""}</button>`).join("")}</div></div>` : ""}
    </div>`, `<button class="btn pri" data-a="dmInitDone">${cb.started ? "Done" : left ? "Start anyway" : "Start fight"}</button>`);
}
function campsModal(m) {
  const ix = dm.readIndex(), rows = ix.list.slice().sort((a, b) => b.at - a.at).map(c => { const g = dm.campaignGlance(c);
    return `<div class="dmcamp${c.id === ix.active ? " on" : ""}"><button class="dmcamp-main press" data-a="dmCampPick" data-id="${esc(c.id)}"><b>${esc(c.name)}</b><span>${g.n} ${g.n === 1 ? "character" : "characters"}${c.id === ix.active ? " \u00b7 Open" : ""}</span></button>
      <button class="iconbtn" data-a="dmCampRename" data-id="${esc(c.id)}" aria-label="Rename ${esc(c.name)}">${ICONS.edit}</button>
      <button class="${_confirm === "camp" + c.id ? "btn sm danger" : "iconbtn"}" data-a="dmCampDelete" data-id="${esc(c.id)}" aria-label="Delete ${esc(c.name)}">${_confirm === "camp" + c.id ? "Delete?" : ICONS.trash}</button></div>`; }).join("");
  return modalShell("Campaigns", `<div class="stack dmcamps">${rows}</div>`, `<button class="btn pri" data-a="dmCampNew">New campaign</button>`);
}
function campNameModal(m) {
  return modalShell(m.id ? "Rename campaign" : "New campaign", `<label class="field"><span class="lab">Name</span><input class="f" id="dm-cname" maxlength="40" value="${esc(m.name || "")}" autocomplete="off"></label>`,
    `<button class="btn" data-a="${m.home ? "closeModal" : "dmCampOpen"}">Cancel</button><button class="btn pri" data-a="dmCampSave">Save</button>`);
}
function sendModal(m) {
  return modalShell("Send to DM", `<label class="field"><span class="lab">${esc(m.name)}, current stats</span><textarea class="f mono" id="dm-send" rows="5" readonly spellcheck="false" onfocus="this.select()">${esc(m.code)}</textarea></label>`,
    `<button class="btn" data-a="dmSendSave">Save file</button><button class="btn pri" data-a="dmSendCopy">Copy code</button>`);
}
function rowModal(s, m) {
  const cb = s.d.combat, r = cb && cb.rows.find(x => x.id === m.id); if (!r) return "";
  return modalShell(r.name, `<div class="stack">
      <div class="grid2"><label class="field"><span class="lab">Name</span><input class="f" id="dm-rn" maxlength="60" value="${esc(r.name)}"></label>
        <label class="field"><span class="lab">Name on the TV</span><input class="f" id="dm-ral" maxlength="40" value="${esc(r.alias)}" placeholder="${esc(r.name)}" autocomplete="off"></label></div>
      <label class="field"><span class="lab">Initiative</span><input class="f num" id="dm-ri" type="number" inputmode="numeric" value="${r.init == null ? "" : r.init}" placeholder="--"></label>
      <label class="field"><span class="lab">Note</span><input class="f" id="dm-rt" maxlength="200" value="${esc(r.note)}"></label>
    </div>`, `<button class="btn danger" data-a="dmRowRemove">${sure("row:" + r.id, "Remove")}</button><button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="dmRowSave">Save</button>`);
}
function creatureModal(s, m) {
  const c = m.id ? s.d.creatures.find(x => x.id === m.id) : null, v = c || { name: "", cr: "", xp: "", hp: "", ac: "", init: 0, note: "" };
  return modalShell(c ? "Edit creature" : "New creature", `<div class="stack">
      <label class="field"><span class="lab">Name</span><input class="f" id="dc-n" maxlength="60" value="${esc(v.name)}" autocomplete="off"></label>
      <div class="grid2"><label class="field"><span class="lab">CR</span><select class="f" id="dc-cr" data-dmf="cr"><option value="">None</option>${dm.CRS.map(x => `<option value="${x}"${v.cr === x ? " selected" : ""}>${x}</option>`).join("")}</select></label>
        <label class="field"><span class="lab">XP</span><input class="f num" id="dc-xp" type="number" inputmode="numeric" min="0" value="${v.xp}"></label></div>
      <div class="grid3"><label class="field"><span class="lab">HP</span><input class="f num" id="dc-hp" type="number" inputmode="numeric" min="1" value="${v.hp}"></label>
        <label class="field"><span class="lab">AC</span><input class="f num" id="dc-ac" type="number" inputmode="numeric" min="0" value="${v.ac}"></label>
        <label class="field"><span class="lab">Init bonus</span><input class="f num" id="dc-in" type="number" inputmode="numeric" value="${v.init}"></label></div>
      <label class="field"><span class="lab">Note</span><input class="f" id="dc-nt" maxlength="300" value="${esc(v.note)}"></label>
      ${c && c.mid ? `<button class="btn" data-a="dmMonOpen" data-id="m:${esc(c.mid)}">Stat block</button>` : ""}
    </div>`, `${c ? `<button class="btn danger" data-a="dmCreatureDelete" data-id="${esc(c.id)}">${sure("cr:" + c.id, "Delete")}</button>` : ""}<button class="btn pri" data-a="dmCreatureSave" data-id="${c ? esc(c.id) : ""}">Save</button>`);
}

// A stat block as the rules print it: header, numbers, then traits, actions, reactions, legendary actions.
function monModal(app, s, m) {
  const id = String(m.id || ""), book = id.startsWith("m:") ? null : s.d.creatures.find(x => x.id === id);
  const mon = monsterIndex(app).get(id.startsWith("m:") ? id.slice(2) : book && book.mid);
  const name = mon ? mon.name : book ? book.name : "Creature";
  const foot = `<button class="btn" data-a="dmMonEnc">To encounter</button><button class="btn" data-a="dmMonCombat">To combat</button>${book ? "" : `<button class="btn pri" data-a="dmMonCopy">Copy to book</button>`}`;
  if (!mon) return modalShell(name, book ? `<p class="sub2">CR ${esc(book.cr || "?")} \u00b7 ${fmt(book.xp)} XP \u00b7 AC ${book.ac} \u00b7 HP ${book.hp}</p>${book.note ? `<p>${esc(book.note)}</p>` : ""}` : `<p class="sub2">Not in the bestiary.</p>`, foot);
  const cb = s.d.combat, row = m.rowId && cb ? cb.rows.find(x => x.id === m.rowId) : null;
  const change = !row && !mon.noAbil ? `<button class="btn" data-a="dmStFrom" data-id="${esc(id)}">Change in Studio</button>` : "";
  const foot2 = row ? `<button class="btn" data-a="dmQuickOpen" data-id="${esc(row.id)}">HP and conditions</button><button class="btn" data-a="dmEditOpen" data-id="${esc(row.id)}">Edit stats</button><button class="btn pri" data-a="closeModal">Done</button>` : change + foot;
  return modalShell(row ? row.name : name, (row ? "" : markBox(s, book ? book.id : "m:" + mon.id)) + statBlock(app, s, mon, row), foot2, "monmodal");
}
