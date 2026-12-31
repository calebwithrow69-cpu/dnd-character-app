// DM fight screen: a header bar (round, whose turn, buttons), the initiative list on the left, the selected creature on the right.
// The creature pane is one card (name, numbers, hit points, damage type) and four tabs: Attacks, Stat block, Conditions (conditions,
// concentration, effects and resistances: everything that is on the creature) and Edit. Next turn opens the new creature.
// Phones open the same pane in a window (dmQuick). ASCII only.
import { esc, ICONS } from "../ui.js";
import * as dm from "../dmmode.js";
import { monsterIndex } from "./dmmode.js";
import { finder } from "./dmsetup.js";
import { parseAction, rollable } from "../dmattacks.js";
import { DTYPES, DTYPE_LIST, groupKey, groupLabel, PERSONALITIES } from "../tvfx.js";
import { imageFor } from "../dmimages.js";
import { portrait } from "./dmview.js";
import { statBlock } from "./statblock.js";
import * as mf from "../monfx.js";
import * as mt from "../montrack.js";
import { tableSel, seatRow, seatPane, cardGroup, cardResist } from "./dmtable.js";
import { CONDITIONS } from "../dmmode.js";

const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);

// The row the pane shows: the chosen one, else whose turn it is, else the first.
export function runSel(cb, ui) {
  const cur = cb.started && cb.rows[cb.turn];
  return cb.rows.find(r => r.id === ui.sel) || cur || cb.rows[0] || null;
}

function listRow(r, party, sel, turn, n, leg) {
  const pct = Math.round(100 * r.cur / Math.max(1, r.hp)), friend = dm.isFriend(r);
  const side = friend ? (r.kind === "pc" ? "Party" : "Ally") : "Enemy";
  const state = r.out ? (r.kind === "pc" ? "Out" : "Defeated") : r.cur === 0 ? "Down" : "";
  const tags = (r.boss ? `<i class="tag">Boss</i>` : "") + (r.hid ? `<i class="tag">Hidden</i>` : "") + (state ? `<i class="tag">${state}</i>` : "");
  const on = r.conds.map(c => esc(c.n)).concat(r.conc ? ["Concentrating"] : [], leg ? [leg] : []), conds = on.length ? `<span class="dmi-sub">${on.join(" \u00b7 ")}</span>` : "";
  return `<div class="dmi${sel ? " on" : ""}${turn ? " turn" : ""}${r.out ? " out" : ""}${friend ? " friend" : " foe"}"${turn ? ` aria-current="true"` : ""}>
    <span class="dmi-n" aria-label="Position ${n}">${n}</span>
    <button class="dmi-main" data-a="dmSel" data-id="${esc(r.id)}" aria-pressed="${sel}">
      <i class="dmi-side" role="img" aria-label="${side}">${friend ? ICONS.shield : ICONS.sword}</i>
      <span class="dmi-body"><span class="dmi-name"><span>${esc(r.name)}</span>${tags}</span>${conds}</span>
      <span class="dmi-hp" style="--hh:${dm.hpHueOf(pct)}"><b>${r.cur}</b>/${r.hp}${r.temp ? `<em>+${r.temp}</em>` : ""}</span></button>
    <input class="f num dmi-init" type="number" inputmode="numeric" data-dminit data-id="${esc(r.id)}" value="${r.init == null ? "" : r.init}" placeholder="--" aria-label="Initiative, ${esc(r.name)}">
    <button class="iconbtn dmi-eye" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}" aria-label="${r.hid ? "Show" : "Hide"} ${esc(r.name)} on table">${r.hid ? ICONS.eyeoff || "H" : ICONS.eye || "S"}</button></div>`;
}

// A use left or spent, as a chip: a tap spends one, a tap on an empty one fills it again.
function useChip(r, key, lim, name, count = "") {
  const left = mt.leftOf(r, key, lim.max), last = r.roll && r.roll[key];
  const word = lim.kind === "die" ? (left ? "Ready" : last ? `Rolled ${last}, needs ${lim.min}${lim.min < 6 ? "+" : ""}` : "Used") : lim.kind === "turn" ? (left ? "Ready" : "Used") : `${left} of ${lim.max} left`;
  const text = count ? `${esc(name)} ${left}/${lim.max}` : word;
  return `<button class="chip chipbtn sm dmuse" data-a="dmUse" data-k="${esc(key)}" data-n="${lim.max}" aria-pressed="${left > 0}" aria-label="${esc(name)}: ${word}">${text}</button>`;
}
const stepper = (label, v, max, attrs, word) => `<div class="dmctr"><span>${esc(label)}</span><span class="dmstep"><button class="iconbtn" ${attrs} data-v="-1" aria-label="${word} less">${ICONS.minus}</button><b>${v}/${max}</b><button class="iconbtn" ${attrs} data-v="1" aria-label="${word} more">${ICONS.plus}</button></span></div>`;

function actionRow(r, a, i, group, md, plus) {
  const p = parseAction(a), key = group + ":" + i, uk = mt.keyOf(group, a.n), lim = mt.limitOf(a), leg = group === "l" && !mt.INTRO.test(a.n);
  const spells = mt.spellsPerDay(a).map(x => useChip(r, uk + "/" + x.n, { kind: "day", max: x.max }, x.n, true)).join("");
  const label = a.u ? a.u.replace(/^Recharge (\d)-\1$/, "Recharge $1") : "", use = (label ? ` <em class="sub2">${esc(label)}</em>` : "") + (lim ? useChip(r, uk, lim, a.n) : ""), daily = spells ? `<span class="dmchips dmspd">${spells}</span>` : "";
  const long = a.d.length > 150, text = long ? `<button class="btn sm ghost" data-a="dmActText" data-k="${key}" aria-expanded="false">Text</button>` : "";
  if (!rollable(p)) return `<div class="dmact"><div class="dmacth"><b>${esc(a.n)}${use}</b>${daily}<p class="sub2 dmclamp" data-k="${key}">${esc(a.d)}</p></div>${text || leg ? `<div class="btnrow">${leg ? `<button class="btn sm" data-a="dmLegUse" data-i="${i}">Use</button>` : ""}${text}</div>` : ""}</div>`;
  const tag = [p.atk != null ? `${sgn(p.atk + plus)} to hit` : p.save ? `${p.save.ab.toUpperCase()} save DC ${p.save.dc}` : "", p.reach, p.dmg.filter(d => !d.cond).map(d => d.dice + " " + d.type).join(" + ")].filter(Boolean).join(" \u00b7 ");
  return `<div class="dmact"><div class="dmacth"><b>${esc(a.n)}${use}</b>${daily}<span class="sub2">${esc(tag)}</span></div>
    <div class="btnrow">${p.atk != null ? `<button class="btn sm pri" data-a="dmRollAtk" data-g="${group}" data-i="${i}">Attack</button>` : ""}${p.dmg.some(d => !d.cond) ? `<button class="btn sm" data-a="dmRollDmg" data-g="${group}" data-i="${i}">Damage</button>` : ""}${leg && p.atk == null && !p.dmg.some(d => !d.cond) ? `<button class="btn sm" data-a="dmLegUse" data-i="${i}">Use</button>` : ""}<button class="btn sm ghost" data-a="dmActText" data-k="${key}" aria-expanded="false">Text</button></div>
    <p class="sub2 dmactx" hidden data-k="${key}">${esc(a.d)}</p></div>`;
}

// Counters sit with the health: helmet cracks, copies left, or anything the DM added under Edit.
export const playersIn = cb => (cb ? cb.rows.filter(x => x.kind === "pc").length : 0);
function counterList(s, m, r) {
  const l = mt.counters(m, r, playersIn(s.d.combat));
  return l.length ? `<div class="dmctrs">${l.map(c => stepper(c.n, c.v, c.max, `data-a="dmCount" data-k="${esc(c.key)}"`, esc(c.n))).join("")}</div>` : "";
}

// What the creature can do on its turn, ready to roll.
function actGroup(r, m, mods, ui) {
  const lmax = mt.legendaryMax(m), tr = (m.traits || []).filter(e => mt.limitOf(e));
  const md = mf.modeFor(mods, "atk", ui.adv || ""), plus = mf.bonusFor(mods, "atk");
  const list = (title, l, g) => (l && l.length ? `${title ? `<h5 class="dmlab">${title}</h5>` : ""}${l.map((a, i) => (a ? actionRow(r, a, i, g, md, plus) : "")).join("")}` : "");
  const adv = `<div class="seg dmadv" role="group" aria-label="Rolls">${[["", "Normal"], ["adv", "Advantage"], ["dis", "Disadvantage"]].map(([v, l]) => `<button data-a="dmAdv" data-v="${v}" aria-pressed="${(ui.adv || "") === v}">${l}</button>`).join("")}</div>`;
  return `<div class="dmacts"><div class="dmlabrow"><h5 class="dmlab">Actions</h5>${adv}</div>${ui.lastCrit ? `<p class="sbcrit">Next damage is a critical hit <button class="chip chipbtn" data-a="dmCritClear">Clear</button></p>` : ""}
    ${md.mode && !ui.adv ? `<p class="sub2">${md.mode === "adv" ? "Advantage" : "Disadvantage"}: ${esc((md.mode === "adv" ? md.adv : md.dis).join(", "))}</p>` : ""}
    ${list("", m.actions, "a")}${list("Bonus actions", m.bonus, "b")}${list("Reactions", m.reactions, "r")}${lmax ? `<div class="dmlabrow"><h5 class="dmlab">Legendary actions</h5>${stepper("Left", mt.leftOf(r, mt.LEG, lmax), lmax, 'data-a="dmLegStep"', "Legendary Actions")}</div>` : ""}${list("", (m.legendary || []).map(e => (mt.INTRO.test(e.n) ? null : e)), "l")}
    ${tr.length ? `<h5 class="dmlab">Limited traits</h5>${tr.map(e => actionRow(r, e, (m.traits || []).indexOf(e), "t", md, plus)).join("")}` : ""}</div>`;
}

const OLD_GRP = { tv: "edit", tools: "edit" };
// `lite` is the card of a player who is not in a fight: no name box, no fight-only controls.
export function pane(app, s, r, cur, lite = null) {
  const ui = s.ui, m = r.mid ? monsterIndex(app).get(r.mid) : null, card = r.card ? s.d.party[r.card] : null;
  const pct = Math.round(100 * r.cur / r.hp), mods = mf.modsOf(r), walk = m ? mf.speedNow(m, mods)[0] : null;
  const nums = [["AC", mf.effAc(r, mods)], walk && ["Speed", walk.now], !m && card && ["Speed", card.speed], !m && card && ["Perception", card.pp], !m && card && card.dc != null && ["Spell DC", card.dc]].filter(Boolean);
  const title = lite ? `<h2 class="dmname">${esc(r.name)}</h2>` : `<label class="dmnm"><input class="dmname" data-dmname data-id="${esc(r.id)}" value="${esc(r.name)}" maxlength="40" aria-label="Name" autocomplete="off"><i aria-hidden="true">${ICONS.edit}</i></label>`;
  const head = `<div class="dmhead"><div>${title}<span class="sub2">${cur ? "Taking a turn now" : lite && s.d.combat ? "Not in this fight" : r.kind === "pc" ? "Player" : r.ally ? "Ally" : "Enemy"}${m ? ` \u00b7 ${esc(m.size || "")} ${esc(m.type || "")} \u00b7 CR ${esc(m.cr)}` : ""}</span></div>
      <div class="dmnums">${nums.map(([l, v]) => `<span>${l} <b>${v}</b></span>`).join("")}</div>
      <div class="dmhpbig"><b>${r.cur}</b><span>/${r.hp}${r.temp ? ` +${r.temp} temp` : ""}</span></div></div>
    <span class="dmbar" role="img" aria-label="Hit points ${r.cur} of ${r.hp}"><i style="width:${pct}%;--hh:${dm.hpHueOf(pct)}"></i></span>`;
  const apply = `<div class="dmapply"><div class="dmamt"><button class="iconbtn" data-a="dmAmt" data-n="-1" aria-label="Minus 1">${ICONS.minus}</button>
      <input class="f num" id="dm-wamt" type="number" inputmode="numeric" min="0" placeholder="0" value="${esc(ui.amt || "")}" data-enter="dmWDamage" aria-label="Amount of damage or healing">
      ${[1, 5, 10, 20].map(n => `<button class="gloss-chip" data-a="dmAmt" data-n="${n}">+${n}</button>`).join("")}<button class="gloss-chip" data-a="dmAmt" data-n="0">Clear</button></div>
    <div class="dmgo2"><button class="btn danger dmdmg" data-a="dmWDamage">Damage</button><button class="btn" data-a="dmWHalf" title="Half damage">Half</button><button class="btn" data-a="dmWHeal">Heal</button><button class="btn" data-a="dmWTemp">Temp HP</button>${lite ? "" : `<button class="btn${r.out ? " pri" : " ghost"}" data-a="dmOut" aria-pressed="${!!r.out}">${r.kind === "pc" ? "Out of fight" : "Defeated"}</button>`}</div></div>`;
  const nfx = r.conds.length + (r.fx || []).length + (r.conc ? 1 : 0);
  const groups = [m && ["act", "Attacks"], m && ["sb", "Stat block"], ["fx", "Conditions" + (nfx ? ` ${nfx}` : "")], !lite && ["edit", "Edit"], card && ["card", "Player"]].filter(Boolean);
  const want = OLD_GRP[ui.grp] || ui.grp, grp = groups.some(g => g[0] === want) ? want : groups[0][0];
  const GI = { act: ICONS.sword, sb: ICONS.book, fx: ICONS.bolt, edit: ICONS.edit, card: ICONS.char };
  const tabs = `<div class="seg dmgrp" role="group" aria-label="Creature">${groups.map(([k, l]) => `<button data-a="dmGrp" data-v="${k}" aria-pressed="${grp === k}"><i aria-hidden="true">${GI[k]}</i>${l}</button>`).join("")}</div>`;
  const body = grp === "act" ? actGroup(r, m, mods, ui) : grp === "sb" ? statBlock(app, s, m, r) : grp === "fx" ? (lite ? liteFx(s, r, lite) : fxGroup(r, mods, m, ui)) : grp === "card" ? cardGroup(s, card) : editGroup(r);
  return `<div class="dmpane"><section class="dmsec dmid">${head}${apply}${typeBlock(r, mods, m, ui)}${counterList(s, m, r)}</section>
    ${tabs}<div class="dmbody">${body}</div></div>`;
}

// Damage type: with an amount typed, a tap deals it. Chips carry R / V / I when this creature resists, is vulnerable to or is immune to the type.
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
  return `<div class="dmdt" role="group" aria-label="Damage type. With an amount typed, a tap deals it">${DTYPE_LIST.map(k => `<button class="chip chipbtn sm" data-a="dmDtype" data-v="${k}" aria-pressed="${cur === k}" style="--c:${DTYPES[k].c}">${tag(k)}${DTYPES[k].label}</button>`).join("")}</div>`;
}

// Everything that is on the creature: conditions (they change speed, advantage and saves by themselves), concentration, resistances and custom effects.
function fxGroup(r, mods, m, ui) {
  const has = n => r.conds.find(c => c.n === n), fx = r.fx || [], open = !!ui.fxOpen;
  const active = mods.parts.length ? `<ul class="fxlist">${mods.parts.map(p => `<li class="fxc ${p.dir}"><b>${esc(p.src)}</b> <span>${esc(p.text)}${p.r != null ? ` \u00b7 ${p.r} rd` : ""}</span></li>`).join("")}</ul>` : "";
  const names = l => [...new Set((l || []).map(p => p.n))], own = names(m && m.presets);
  const chips = l => l.map(n => `<button class="chip chipbtn" data-a="dmFxPreset" data-n="${esc(n)}" aria-pressed="${fx.some(f => f.n === n)}">${esc(n)}</button>`).join("");
  return `<div class="stack dmfxg">${active}${own.length ? `<h5 class="dmlab">Special</h5><div class="dmchips">${chips(own)}</div>` : ""}
    <div class="dmlabrow"><h5 class="dmlab">Conditions</h5><label>Rounds <input class="f num" id="dm-rounds" type="number" inputmode="numeric" min="1" max="99" placeholder="-"></label></div>
    <div class="dmchips"><button class="chip chipbtn dmconc" data-a="dmConc" aria-pressed="${!!r.conc}">Concentrating</button>${CONDITIONS.map(n => { const c = has(n), imm = mf.condImmune(m, n); return `<button class="chip chipbtn${imm ? " imm" : ""}" data-a="dmCond" data-n="${n}" aria-pressed="${!!c}" title="${imm ? "Immune" : ""}">${imm ? `<i class="rb c" aria-label="immune">C</i>` : ""}${n}${c && c.r != null ? " " + c.r : ""}</button>`; }).join("")}</div>
    <h5 class="dmlab">Effects</h5>
    <div class="dmchips">${chips(names(mf.PRESETS).filter(n => !own.includes(n)))}<button class="chip chipbtn" data-a="dmFxOpen" aria-expanded="${open}">${ICONS.plus} Custom</button></div>
    ${fx.length ? `<ul class="fxlist">${fx.map((f, i) => `<li><span><b>${esc(f.n)}</b> ${esc(mf.fxText(f))}${f.r != null ? ` \u00b7 ${f.r} rd` : ""}</span><button class="iconbtn" data-a="dmFxDel" data-i="${i}" aria-label="Remove ${esc(f.n)}">${ICONS.trash}</button></li>`).join("")}</ul>` : ""}
    <div class="stack"${open ? "" : " hidden"}><div class="grid2"><label class="field"><span class="lab">Name</span><input class="f" id="dm-fxn" maxlength="30" autocomplete="off"></label>
      <label class="field"><span class="lab">Changes</span><select class="f" id="dm-fxt">${mf.CFX.map(x => `<option value="${x.id}">${x.label}</option>`).join("")}</select></label></div>
    <div class="grid3"><label class="field"><span class="lab">Value</span><input class="f num" id="dm-fxv" type="number" step="any" inputmode="decimal" value="2"></label>
      <label class="field"><span class="lab">Damage type</span><select class="f" id="dm-fxy"><option value="">-</option>${DTYPE_LIST.map(k => `<option value="${k}">${DTYPES[k].label}</option>`).join("")}</select></label>
      <label class="field"><span class="lab">Rounds</span><input class="f num" id="dm-fxr" type="number" inputmode="numeric" min="1" max="99" placeholder="-"></label></div>
    <button class="btn pri" data-a="dmFxAdd">Add effect</button></div>
    <div class="dmlabrow"><h5 class="dmlab">Resistances</h5><button class="btn sm" data-a="dmResToggle" aria-expanded="${!!ui.resOpen}">${ui.resOpen ? "Close" : "Change"}</button></div>
    ${ui.resOpen ? resChips(r.fx, "dmResCycle", `data-id="${esc(r.id)}"`) : ""}</div>`;
}

// A player outside a fight keeps conditions, Concentration and resistances; round counts and effects belong to a fight.
function liteFx(s, r, c) {
  return `<div class="stack dmfxg"><div class="dmchips"><button class="chip chipbtn dmconc" data-a="dmConc" aria-pressed="${!!r.conc}">Concentrating</button>${CONDITIONS.map(n => `<button class="chip chipbtn" data-a="dmCond" data-n="${n}" aria-pressed="${r.conds.some(x => x.n === n)}">${n}</button>`).join("")}</div>
    ${cardResist(s, c)}</div>`;
}

// What the table sees: picture, group, boss.
function tvGroup(r) {
  const key = groupKey(r), img = key ? imageFor(key) : "";
  const bossBox = `<div class="dmbossbox${r.boss ? " on" : ""}"><button class="btn sm${r.boss ? " pri" : ""}" data-a="dmBoss" aria-pressed="${!!r.boss}">${r.boss ? "Boss" : "Make boss"}</button>${r.boss ? `<div class="dmdt" role="group" aria-label="Personality">${PERSONALITIES.map(p => `<button class="chip chipbtn" data-a="dmPers" data-v="${p.id}" data-id="${esc(r.id)}" aria-pressed="${r.pers === p.id}">${p.label}</button>`).join("")}</div>` : `<span class="sub2">Big image, health bar across the screen</span>`}</div>`;
  return `<div class="stack">${bossBox}<div class="dmtv"><span class="dmthumb">${img ? `<img src="${esc(img)}" alt="">` : `<em>No image</em>`}</span>
      <div class="stack" style="gap:8px;flex:1;min-width:0"><span class="sub2">Image for ${esc(groupLabel(r))}, shared by the group</span>
        <div class="btnrow"><button class="btn sm" data-a="dmImgUp">${img ? "Replace" : "Upload"}</button>${img ? `<button class="btn sm ghost" data-a="dmImgDel">Remove</button>` : ""}</div>
        <label class="field"><span class="lab">Group</span><input class="f" id="dm-grp" maxlength="40" placeholder="${esc(groupLabel({ name: r.name }))}" value="${esc(r.grp || "")}" data-enter="dmGrpSet"></label><button class="btn sm" data-a="dmGrpSet">Set group</button></div></div>
    </div>`;
}

// Changes to the creature itself, then how it looks on the TV.
function editGroup(r) {
  return `<div class="stack"><h5 class="dmlab">This creature</h5>
    <div class="btnrow dmtools"><button class="btn" data-a="dmEditOpen" data-id="${esc(r.id)}">Edit stats</button><button class="btn" data-a="dmRowOpen" data-id="${esc(r.id)}">Names and note</button>${r.kind === "pc" ? "" : `<button class="btn" data-a="dmDup">Duplicate</button><button class="btn${r.ally ? " pri" : ""}" data-a="dmAlly" aria-pressed="${!!r.ally}">Ally</button>`}</div>
    ${r.note ? `<p class="sub2">${esc(r.note)}</p>` : ""}
    <h5 class="dmlab">Counters</h5>
    ${(r.ctr || []).map(c => `<div class="dmctr"><span>${esc(c.n)}</span><button class="btn sm ghost" data-a="dmCtrDel" data-n="${esc(c.n)}">Remove</button></div>`).join("")}
    <div class="dmctrnew"><label class="field"><span class="lab">Name</span><input class="f" id="dm-ctrn" maxlength="30" autocomplete="off" data-enter="dmCtrAdd"></label><label class="field"><span class="lab">Full at</span><input class="f num" id="dm-ctrm" type="number" inputmode="numeric" min="1" max="99" placeholder="5" data-enter="dmCtrAdd"></label><button class="btn sm" data-a="dmCtrAdd">Add</button></div>
    <h5 class="dmlab">On the TV</h5>
    <div class="btnrow"><button class="btn" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}">${r.hid ? "Show on TV" : "Hide from TV"}</button></div>
    ${r.kind === "pc" ? "" : tvGroup(r)}</div>`;
}

// The Add panel on the fight screen: creatures (rolled at once), and party members who arrive late (they wait for a number).
function addPanel(app, s) {
  const cb = s.d.combat, late = dm.missingParty(s.d, cb);
  return `<section class="panel dmaddp"><div class="panel-head"><h2>Add to fight</h2><button class="btn sm" data-a="dmAddToggle">Close</button></div><div class="panel-body stack">
    ${late.length ? `<div><p class="lab">Players not in the fight</p><div class="dmpcs">${late.map(c => `<button class="dmpc" data-a="dmLateParty" data-id="${esc(c.id)}"><span class="dmpc-pic">${portrait({ kind: "pc", name: c.name, card: c.id, conds: [] }, s.d.party, true)}</span><b>${esc(c.name)}</b><span>Join now</span></button>`).join("")}</div></div>` : ""}
    <button class="btn sm" data-a="dmPcOpen">New player</button>
    ${finder(app, s, "fight")}</div></section>`;
}

// "Legendary 2 left", so the DM sees it while the players take their turns.
function legLeft(app, r) { const m = !r.out && r.kind === "mon" && r.mid ? monsterIndex(app).get(r.mid) : null, max = m ? mt.legendaryMax(m) : 0; return max ? `Legendary ${mt.leftOf(r, mt.LEG, max)} left` : ""; }

export function renderDmRun(app, s) {
  const cb = s.d.combat, ui = s.ui, t = tableSel(s.d, ui), sel = t.lite ? null : t.r, party = s.d.party;
  const bench = dm.missingParty(s.d, cb);
  const curRow = cb.started ? cb.rows[cb.turn] : null, curId = curRow ? curRow.id : "";
  const pending = dm.pcsPending(cb).length, nE = cb.rows.filter(r => !dm.isFriend(r) && !r.out).length;
  const turnTxt = !cb.rows.length ? "No creatures" : !cb.rows.some(dm.alive) ? "No one standing" : cb.started && curRow ? esc(curRow.name) + "'s turn" : "Not started";
  const ic = k => `<i class="bi" aria-hidden="true">${ICONS[k]}</i>`;
  const roll = `<button class="btn${cb.started ? " ghost" : ""}" data-a="dmRollInit" title="Roll initiative">${ic("dice")}Roll initiative${pending ? ` <i class="dmbadge">${pending}</i>` : ""}</button>`;
  const bar = `<div class="dmf-bar"><div class="dmf-turn"><b>Round ${cb.round}</b>${curRow ? `<button class="dmjump" data-a="dmJump" title="Select whose turn it is (C)">${ic("flag")}${turnTxt}</button>` : `<span>${turnTxt}</span>`}</div>
    <div class="dmf-btns"><button class="btn pri" data-a="dmNext" title="Next turn (N)">${ic("play")}${cb.started ? "Next turn" : "Start"}</button>
      <button class="btn" data-a="dmUndo"${ui.undoN ? "" : " disabled"}>${ic("back")}Undo</button>
      <button class="btn" data-a="dmAddToggle" aria-pressed="${!!ui.add}">${ic("plus")}Add</button>
      <button class="btn dmf-mb" data-a="dmMoreToggle" aria-expanded="${!!ui.more}">${ic("more")}More</button>
      <span class="dmf-more${ui.more ? " open" : ""}">${roll}
        <button class="btn ghost" data-a="dmFightsOpen">${ic("book")}Saves</button>
        <button class="btn ghost" data-a="dmRulesOpen" aria-label="Campaign setup">${ic("settings")}Setup</button>
        <button class="btn ghost" data-a="dmScreenOpen" aria-label="Table screen options">${ic("eye")}Screen</button>
        <button class="btn ghost" data-a="dmEndCombat">${ic("stop")}End fight</button></span></div></div>`;
  const list = cb.rows.map((r, k) => listRow(r, party, sel && sel.id === r.id, r.id === curId, k + 1, legLeft(app, r))).join("");
  return `<div class="dmf">${bar}${ui.add ? addPanel(app, s) : ""}
    <div class="dmf-grid"><div class="dmf-list" role="list" aria-label="Initiative order">${list}<p class="sub2 dmf-count">${nE} ${nE === 1 ? "enemy" : "enemies"} standing</p>
      ${bench.length ? `<h5 class="dmlab">Not in fight</h5>${bench.map(c => seatRow(s.d, c.id, { sel: !!t.card && t.card.id === c.id })).join("")}` : ""}</div>
    <div class="dmf-side">${app.modal && app.modal.type === "dmQuick" ? "" : t.lite ? pane(app, s, t.r, false, t.card) : sel ? pane(app, s, sel, sel.id === curId) : `<p class="sub2 dmnone">Add creatures or players.</p>`}</div></div></div>`;
}
