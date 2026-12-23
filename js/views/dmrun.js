// DM fight screen. Fixed layout: a header bar (round, whose turn, the four buttons), the initiative list on the left, the selected
// creature on the right. Nothing moves when you select someone. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as dm from "../dmmode.js";
import { monsterIndex } from "./dmmode.js";
import { finder } from "./dmsetup.js";
import { parseAction, rollable } from "../dmattacks.js";
import { DTYPES, DTYPE_LIST, groupKey, groupLabel, PERSONALITIES } from "../tvfx.js";
import { imageFor } from "../dmimages.js";
import { portrait, acShield } from "./dmview.js";
import { statBlock } from "./statblock.js";
import * as mf from "../monfx.js";
import { CONDITIONS } from "../dmmode.js";

const sec = (icon, title, inner, cls = "") => `<section class="dmsec ${cls}"><h4><i aria-hidden="true">${icon}</i>${title}</h4>${inner}</section>`;
const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const AB = ["str", "dex", "con", "int", "wis", "cha"];
const mod = s => Math.floor((s - 10) / 2);

// The row the pane shows: the chosen one, else whose turn it is, else the first.
export function runSel(cb, ui) {
  const cur = cb.started && cb.rows[cb.turn];
  return cb.rows.find(r => r.id === ui.sel) || cur || cb.rows[0] || null;
}

function listRow(r, party, sel, turn, n) {
  const pct = Math.round(100 * r.cur / Math.max(1, r.hp)), friend = dm.isFriend(r);
  const side = friend ? (r.kind === "pc" ? "Party" : "Ally") : "Enemy";
  const state = r.out ? (r.kind === "pc" ? "Out" : "Defeated") : r.cur === 0 ? "Down" : "";
  const tags = (r.boss ? `<i class="tag">Boss</i>` : "") + (r.hid ? `<i class="tag">Hidden</i>` : "") + (state ? `<i class="tag">${state}</i>` : "");
  const conds = r.conds.length ? `<span class="dmi-sub">${r.conds.map(c => esc(c.n)).join(" \u00b7 ")}</span>` : "";
  return `<div class="dmi${sel ? " on" : ""}${turn ? " turn" : ""}${r.out ? " out" : ""}${friend ? " friend" : " foe"}"${turn ? ` aria-current="true"` : ""}>
    <span class="dmi-n" aria-label="Position ${n}">${n}</span>
    <button class="dmi-main" data-a="dmSel" data-id="${esc(r.id)}" aria-pressed="${sel}">
      <span class="dmi-side">${side}</span>
      <span class="dmi-body"><span class="dmi-name">${esc(r.name)}${tags}</span>${conds}</span>
      <span class="dmi-hp" style="--hh:${dm.hpHueOf(pct)}"><b>${r.cur}</b>/${r.hp}${r.temp ? `<em>+${r.temp}</em>` : ""}</span></button>
    <input class="f num dmi-init" type="number" inputmode="numeric" data-dminit data-id="${esc(r.id)}" value="${r.init == null ? "" : r.init}" placeholder="--" aria-label="Initiative, ${esc(r.name)}">
    <button class="iconbtn dmi-eye" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}" aria-label="${r.hid ? "Show" : "Hide"} ${esc(r.name)} on table">${r.hid ? ICONS.eyeoff || "H" : ICONS.eye || "S"}</button></div>`;
}

function actionRow(r, a, i, group) {
  const p = parseAction(a), key = group + ":" + i;
  if (!rollable(p)) return `<div class="dmact"><b>${esc(a.n)}</b><p class="sub2">${esc(a.d)}</p></div>`;
  const tag = p.atk != null ? `${sgn(p.atk)} to hit` : p.save ? `${p.save.ab.toUpperCase()} save DC ${p.save.dc}` : "";
  return `<div class="dmact"><div class="dmacth"><b>${esc(a.n)}</b><span class="sub2">${esc(tag)}${p.dmg.length ? " \u00b7 " + p.dmg.filter(d => !d.cond).map(d => d.dice + " " + d.type).join(" + ") : ""}</span></div>
    <div class="btnrow">${p.atk != null ? `<button class="btn sm pri" data-a="dmRollAtk" data-g="${group}" data-i="${i}">Attack</button>` : ""}${p.dmg.length ? `<button class="btn sm" data-a="dmRollDmg" data-g="${group}" data-i="${i}">Damage</button>` : ""}<button class="btn sm ghost" data-a="dmActText" data-k="${key}" aria-pressed="false">Text</button></div>
    <p class="sub2 dmactx" hidden data-k="${key}">${esc(a.d)}</p></div>`;
}

function pane(app, s, r, cur) {
  const ui = s.ui, m = r.mid ? monsterIndex(app).get(r.mid) : null, card = r.card ? s.d.party[r.card] : null;
  const pct = Math.round(100 * r.cur / r.hp), tone = pct > 50 ? "ok" : pct > 25 ? "mid" : "low", mods = mf.modsOf(r);
  const head = `<div class="dmhead"><div><label class="dmnm"><input class="dmname" data-dmname data-id="${esc(r.id)}" value="${esc(r.name)}" maxlength="40" aria-label="Name" autocomplete="off"><i aria-hidden="true">${ICONS.edit}</i></label><span class="sub2">${cur ? "Taking a turn now" : r.kind === "pc" ? "Player" : r.ally ? "Ally" : "Enemy"}${m ? ` \u00b7 ${esc(m.size || "")} ${esc(m.type || "")} \u00b7 CR ${esc(m.cr)}` : ""}</span></div>
      <div class="dmhpbig"><b>${r.cur}</b><span>/${r.hp}${r.temp ? ` +${r.temp} temp` : ""}</span></div></div>
    <span class="dmbar" role="img" aria-label="Hit points ${r.cur} of ${r.hp}"><i style="width:${pct}%;--hh:${dm.hpHueOf(pct)}"></i></span>`;
  const apply = `<div class="dmapply"><div class="dmamt"><button class="iconbtn" data-a="dmAmt" data-n="-1" aria-label="Minus 1">${ICONS.minus}</button>
      <input class="f num" id="dm-wamt" type="number" inputmode="numeric" min="0" placeholder="0" value="${esc(ui.amt || "")}" data-enter="dmWDamage" aria-label="Amount of damage or healing">
      ${[1, 5, 10, 20].map(n => `<button class="gloss-chip" data-a="dmAmt" data-n="${n}">+${n}</button>`).join("")}<button class="gloss-chip" data-a="dmAmt" data-n="0">Clear</button></div>
    <div class="dmgo2"><button class="btn danger" data-a="dmWDamage">Damage</button><button class="btn sm" data-a="dmWHalf" title="Half damage">Half</button><button class="btn pri" data-a="dmWHeal">Heal</button><button class="btn sm" data-a="dmWTemp">Temp HP</button></div></div>`;
  const typed = typeBlock(r, mods, m, ui);
  let stats = "";
  if (!m && card) stats = `<div class="dmstats"><div><span>AC</span><b>${card.ac}</b></div><div><span>Speed</span><b>${card.speed}</b></div><div><span>Init</span><b>${sgn(card.init)}</b></div><div><span>Perception</span><b>${card.pp}</b></div>${card.dc != null ? `<div><span>Spell DC</span><b>${card.dc}</b></div>` : ""}</div>`;
  else if (!m) stats = `<div class="dmstats"><div><span>AC</span><b>${mf.effAc(r, mods)}</b></div><div><span>Init</span><b>${sgn(r.bonus + mods.init)}</b></div></div>`;
  const nfx = r.conds.length + (r.fx || []).length;
  const groups = [m && ["sb", "Stat block"], ["fx", "Effects" + (nfx ? ` ${nfx}` : "")], r.kind !== "pc" && ["tv", "Screen"], ["tools", "Tools"]].filter(Boolean);
  const grp = groups.some(g => g[0] === ui.grp) ? ui.grp : groups[0][0];
  const GI = { sb: ICONS.book, fx: ICONS.bolt, tv: ICONS.eye, tools: ICONS.tool };
  const tabs = `<div class="seg dmgrp" role="group" aria-label="Controls">${groups.map(([k, l]) => `<button data-a="dmGrp" data-v="${k}" aria-pressed="${grp === k}"><i aria-hidden="true">${GI[k]}</i>${l}</button>`).join("")}</div>`;
  const body = grp === "sb" ? statBlock(app, s, m, r) : grp === "fx" ? fxGroup(r, mods, m) : grp === "tv" ? tvGroup(r) : toolsGroup(r, m);
  return `<div class="dmpane"><section class="dmsec dmid">${head}</section>
    ${sec(ICONS.heart, "Hit points", apply, "hp")}
    ${sec(ICONS.sword, "Damage type", typed, "ty")}
    ${stats ? sec(ICONS.stats, "Numbers", stats, "st") : ""}
    ${sec(ICONS.settings, "Controls", tabs + `<div class="dmbody">${body}</div>`, "ct")}</div>`;
}

// Damage type: one button, the chips open under it. Chips carry R / V / I when this creature resists, is vulnerable to or is immune to the type.
// Resistance editor: one chip per damage type, each tap steps none, resist, vulnerable, immune. Only the entries named "Set" are edited here; the stat block's own resistances are never touched.
export const RES_STEPS = ["", "res", "vuln", "imm"];
export const resOf = (fx, ty) => ((fx || []).find(f => f.n === "Set" && f.ty === ty && RES_STEPS.includes(f.t)) || {}).t || "";
export function resChips(fx, action, attrs) {
  const L = { res: "R", vuln: "V", imm: "I" }, C = { res: "r", vuln: "v", imm: "i" };
  return `<div class="dmres" role="group" aria-label="Resistances"><p class="dmleg"><i class="rb r">R</i> Resist <i class="rb v">V</i> Vulnerable <i class="rb i">I</i> Immune</p><div class="dmdt">${DTYPE_LIST.map(k => { const t = resOf(fx, k); return `<button class="chip chipbtn" data-a="${action}" ${attrs} data-v="${k}" aria-pressed="${!!t}" style="--c:${DTYPES[k].c}">${t ? `<i class="rb ${C[t]}" aria-hidden="true">${L[t]}</i>` : ""}${DTYPES[k].label}</button>`; }).join("")}</div></div>`;
}
function typeBlock(r, mods, m, ui) {
  const modes = mf.typeModes(m || {}, mods), cur = ui.dtype;
  const tag = k => ({ resist: `<i class="rb r" aria-label="resists">R</i>`, vuln: `<i class="rb v" aria-label="vulnerable">V</i>`, immune: `<i class="rb i" aria-label="immune">I</i>`, both: `<i class="rb r" aria-label="resists and vulnerable">R</i>` }[modes[k]] || "");
  return `<div class="dmtypebar">    ${Object.keys(modes).length ? `<span class="dmtypes" aria-label="Resistances">${Object.keys(modes).map(k => `<span class="dmtchip" style="--c:${DTYPES[k].c}">${tag(k)}${DTYPES[k].label}</span>`).join("")}</span>` : ""}<button class="btn sm ghost" data-a="dmResToggle" aria-expanded="${!!ui.resOpen}">${ICONS.shield} Resistances</button></div>
    ${ui.resOpen ? resChips(r.fx, "dmResCycle", `data-id="${esc(r.id)}"`) : ""}
    ${`<div class="dmdt" role="group" aria-label="Damage type. With an amount typed, a tap deals it">${DTYPE_LIST.map(k => `<button class="chip chipbtn" data-a="dmDtype" data-v="${k}" aria-pressed="${cur === k}" style="--c:${DTYPES[k].c}">${tag(k)}${DTYPES[k].label}</button>`).join("")}</div>`}`;
}

// Conditions and effects: conditions apply on their own (speed, advantage, auto-fail); custom effects add numbers or flags.
function fxGroup(r, mods, m) {
  const has = n => r.conds.find(c => c.n === n), fx = r.fx || [];
  const target = id => mf.CFX.find(x => x.id === id);
  const active = mods.parts.length ? `<ul class="fxlist">${mods.parts.map(p => `<li class="fxc ${p.dir}"><b>${esc(p.src)}</b> <span>${esc(p.text)}${p.r != null ? ` \u00b7 ${p.r} rd` : ""}</span></li>`).join("")}</ul>` : `<p class="sub2">Nothing active.</p>`;
  return `<div class="stack dmfxg">${active}
    <p class="lab">Conditions</p>
    <label class="field"><span class="lab">Rounds (blank until removed)</span><input class="f num" id="dm-rounds" type="number" inputmode="numeric" min="1" max="99"></label>
    <div class="dmchips">${CONDITIONS.map(n => { const c = has(n), imm = mf.condImmune(m, n); return `<button class="chip chipbtn${imm ? " imm" : ""}" data-a="dmCond" data-n="${n}" aria-pressed="${!!c}" title="${imm ? "Immune" : ""}">${imm ? `<i class="rb c" aria-label="immune">C</i>` : ""}${n}${c && c.r != null ? " " + c.r : ""}</button>`; }).join("")}</div>
    <p class="lab">Custom effect</p>
    <div class="dmchips">${[...new Set(mf.PRESETS.map(p => p.n))].map(n => `<button class="chip chipbtn" data-a="dmFxPreset" data-n="${esc(n)}" aria-pressed="${fx.some(f => f.n === n)}">${esc(n)}</button>`).join("")}</div>
    ${fx.length ? `<ul class="fxlist">${fx.map((f, i) => `<li><span><b>${esc(f.n)}</b> ${esc(mf.fxText(f))}${f.r != null ? ` \u00b7 ${f.r} rd` : ""}</span><button class="iconbtn" data-a="dmFxDel" data-i="${i}" aria-label="Remove ${esc(f.n)}">${ICONS.trash}</button></li>`).join("")}</ul>` : ""}
    <div class="grid2"><label class="field"><span class="lab">Name</span><input class="f" id="dm-fxn" maxlength="30" autocomplete="off"></label>
      <label class="field"><span class="lab">Changes</span><select class="f" id="dm-fxt">${mf.CFX.map(x => `<option value="${x.id}">${x.label}</option>`).join("")}</select></label></div>
    <div class="grid3"><label class="field"><span class="lab">Value</span><input class="f num" id="dm-fxv" type="number" step="any" inputmode="decimal" value="2"></label>
      <label class="field"><span class="lab">Damage type</span><select class="f" id="dm-fxy"><option value="">-</option>${DTYPE_LIST.map(k => `<option value="${k}">${DTYPES[k].label}</option>`).join("")}</select></label>
      <label class="field"><span class="lab">Rounds</span><input class="f num" id="dm-fxr" type="number" inputmode="numeric" min="1" max="99" placeholder="-"></label></div>
    <button class="btn pri" data-a="dmFxAdd">Add effect</button></div>`;
}

// What the table sees: picture, group, boss.
function tvGroup(r) {
  const key = groupKey(r), img = key ? imageFor(key) : "";
  const bossBox = `<div class="dmbossbox${r.boss ? " on" : ""}"><button class="btn sm${r.boss ? " pri" : ""}" data-a="dmBoss" aria-pressed="${!!r.boss}">${r.boss ? "Boss" : "Make boss"}</button>${r.boss ? `<div class="dmdt" role="group" aria-label="Personality">${PERSONALITIES.map(p => `<button class="chip chipbtn" data-a="dmPers" data-v="${p.id}" data-id="${esc(r.id)}" aria-pressed="${r.pers === p.id}">${p.label}</button>`).join("")}</div>` : `<span class="sub2">Big image, health bar across the screen</span>`}</div>`;
  return `<div class="stack">${bossBox}<div class="dmtv"><span class="dmthumb">${img ? `<img src="${esc(img)}" alt="">` : `<em>No image</em>`}</span>
      <div class="stack" style="gap:8px;flex:1;min-width:0"><span class="sub2">Image for ${esc(groupLabel(r))}, shared by the group</span>
        <div class="btnrow"><button class="btn sm" data-a="dmImgUp">${img ? "Replace" : "Upload"}</button>${img ? `<button class="btn sm ghost" data-a="dmImgDel">Remove</button>` : ""}</div>
        <label class="field"><span class="lab">Group</span><input class="f" id="dm-grp" maxlength="40" placeholder="${esc(groupLabel({ name: r.name }))}" value="${esc(r.grp || "")}" data-enter="dmGrpSet"></label><button class="btn sm" data-a="dmGrpSet">Set group</button></div></div>
      <div class="btnrow"><button class="btn sm" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}">${r.hid ? "Hidden from table" : "Hide from table"}</button></div></div>`;
}

function toolsGroup(r, m) {
  return `<div class="btnrow"><button class="btn sm" data-a="dmRowOpen" data-id="${esc(r.id)}">Details and note</button><button class="btn sm" data-a="dmEditOpen" data-id="${esc(r.id)}">Edit stats</button>${r.kind === "pc" ? "" : `<button class="btn sm" data-a="dmDup">Duplicate</button><button class="btn sm${r.ally ? " pri" : ""}" data-a="dmAlly" aria-pressed="${!!r.ally}">Ally</button>`}
    <button class="btn sm${r.conc ? " pri" : ""}" data-a="dmConc" aria-pressed="${!!r.conc}">Concentrating</button><button class="btn sm${r.out ? " pri" : ""}" data-a="dmOut" aria-pressed="${!!r.out}">${r.kind === "pc" ? "Out of fight" : "Defeated"}</button>
    ${m ? `<button class="btn sm" data-a="dmMonOpen" data-id="m:${esc(r.mid)}">Stat block window</button>` : ""}</div>`;
}

// The Add panel on the fight screen: creatures (rolled at once), and party members who arrive late (they wait for a number).
function addPanel(app, s) {
  const cb = s.d.combat, late = dm.missingParty(s.d, cb);
  return `<section class="panel dmaddp"><div class="panel-head"><h2>Add to fight</h2><button class="btn sm" data-a="dmAddToggle">Close</button></div><div class="panel-body stack">
    ${late.length ? `<div><p class="lab">Players not in the fight</p><div class="dmpcs">${late.map(c => `<button class="dmpc" data-a="dmLateParty" data-id="${esc(c.id)}"><span class="dmpc-pic">${portrait({ kind: "pc", name: c.name, card: c.id, conds: [] }, s.d.party, true)}</span><b>${esc(c.name)}</b><span>Join now</span></button>`).join("")}</div></div>` : ""}
    <button class="btn sm" data-a="dmPcOpen">New player</button>
    ${finder(app, s, "fight")}</div></section>`;
}

export function renderDmRun(app, s) {
  const cb = s.d.combat, ui = s.ui, sel = runSel(cb, ui), party = s.d.party;
  const curRow = cb.started ? cb.rows[cb.turn] : null, curId = curRow ? curRow.id : "";
  const pending = dm.pcsPending(cb).length, nE = cb.rows.filter(r => !dm.isFriend(r) && !r.out).length;
  const turnTxt = !cb.rows.length ? "No creatures" : cb.started && curRow ? esc(curRow.name) + "'s turn" : "Not started";
  const bar = `<div class="dmf-bar"><div class="dmf-turn"><b>Round ${cb.round}</b>${curRow ? `<button class="dmjump" data-a="dmJump" title="Select whose turn it is (C)"><i aria-hidden="true">${ICONS.flag}</i>${turnTxt}</button>` : `<span>${turnTxt}</span>`}</div>
    <div class="dmf-btns"><button class="btn" data-a="dmRollInit" title="Roll initiative"><i class="bi" aria-hidden="true">${ICONS.dice}</i>Roll initiative${pending ? ` <i class="dmbadge">${pending}</i>` : ""}</button>
      <button class="btn pri" data-a="dmNext" title="Next turn (N)"><i class="bi" aria-hidden="true">${ICONS.play}</i>${cb.started ? "Next turn" : "Start"}</button>
      <button class="btn" data-a="dmAddToggle" aria-pressed="${!!ui.add}"><i class="bi" aria-hidden="true">${ICONS.plus}</i>Add</button>
      <button class="btn" data-a="dmUndo"${ui.undoN ? "" : " disabled"}><i class="bi" aria-hidden="true">${ICONS.back}</i>Undo</button>
      <button class="btn" data-a="dmFightsOpen"><i class="bi" aria-hidden="true">${ICONS.book}</i>Saves</button>
      <button class="btn" data-a="dmScreenOpen" aria-label="Table screen options"><i class="bi" aria-hidden="true">${ICONS.eye}</i>Screen</button>
      <button class="btn ghost" data-a="dmEndCombat"><i class="bi" aria-hidden="true">${ICONS.stop}</i>${ui.confirm === "end" ? "Tap again" : "End fight"}</button></div></div>`;
  const list = cb.rows.map((r, k) => listRow(r, party, sel && sel.id === r.id, r.id === curId, k + 1)).join("");
  return `<div class="dmf">${bar}${ui.add ? addPanel(app, s) : ""}
    <div class="dmf-grid"><div class="dmf-list" role="list" aria-label="Initiative order">${list}<p class="sub2 dmf-count">${cb.rows.length - nE ? "" : ""}${nE} ${nE === 1 ? "enemy" : "enemies"} standing</p></div>
    <div class="dmf-side">${sel ? pane(app, s, sel, sel.id === curId) : `<p class="sub2 dmnone">Add creatures or players.</p>`}</div></div></div>`;
}
