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

const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const AB = ["str", "dex", "con", "int", "wis", "cha"];
const mod = s => Math.floor((s - 10) / 2);

// The row the pane shows: the chosen one, else whose turn it is, else the first.
export function runSel(cb, ui) {
  const cur = cb.started && cb.rows[cb.turn];
  return cb.rows.find(r => r.id === ui.sel) || cur || cb.rows[0] || null;
}

function listRow(r, party, sel, turn) {
  const pct = Math.round(100 * r.cur / r.hp), friend = dm.isFriend(r), tone = pct > 50 ? "ok" : pct > 25 ? "mid" : "low";
  return `<div class="dmi${sel ? " on" : ""}${turn ? " turn" : ""}${r.out ? " out" : ""}${friend ? " friend" : " foe"}"${turn ? ` aria-current="true"` : ""}>
    <input class="f num dmi-init" type="number" inputmode="numeric" data-dminit data-id="${esc(r.id)}" value="${r.init == null ? "" : r.init}" placeholder="--" aria-label="Initiative, ${esc(r.name)}">
    <button class="dmi-main" data-a="dmSel" data-id="${esc(r.id)}" aria-pressed="${sel}">
      <span class="dmi-pic">${portrait(r, party, friend)}</span>
      <span class="dmi-body"><span class="dmi-name">${esc(r.name)}${r.boss ? `<i class="tag">Boss</i>` : ""}${r.hid ? `<i class="tag">Hidden</i>` : ""}${r.out || r.cur === 0 ? `<i class="tag">${r.out ? (r.kind === "pc" ? "Out" : "Defeated") : "Down"}</i>` : ""}</span>
        <span class="dmbar" role="img" aria-label="Hit points ${r.cur} of ${r.hp}"><i style="width:${pct}%;--hh:${dm.hpHueOf(pct)}"></i></span>
        <span class="dmi-sub">${r.conds.map(c => esc(c.n)).join(" · ")}</span></span>
      <span class="dmi-ac">${acShield(r.ac)}</span>
      <span class="dmi-hp"><b>${r.cur}</b>/${r.hp}${r.temp ? `<em>+${r.temp}</em>` : ""}</span></button>
    <button class="iconbtn dmi-eye" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}" aria-label="${r.hid ? "Show" : "Hide"} ${esc(r.name)} on table">${r.hid ? ICONS.eyeoff || "H" : ICONS.eye || "S"}</button></div>`;
}

function actionRow(r, a, i, group) {
  const p = parseAction(a), key = group + ":" + i;
  if (!rollable(p)) return `<div class="dmact"><b>${esc(a.n)}</b><p class="sub2">${esc(a.d)}</p></div>`;
  const tag = p.atk != null ? `${sgn(p.atk)} to hit` : p.save ? `${p.save.ab.toUpperCase()} save DC ${p.save.dc}` : "";
  return `<div class="dmact"><div class="dmacth"><b>${esc(a.n)}</b><span class="sub2">${esc(tag)}${p.dmg.length ? " · " + p.dmg.filter(d => !d.cond).map(d => d.dice + " " + d.type).join(" + ") : ""}</span></div>
    <div class="btnrow">${p.atk != null ? `<button class="btn sm pri" data-a="dmRollAtk" data-g="${group}" data-i="${i}">Attack</button>` : ""}${p.dmg.length ? `<button class="btn sm" data-a="dmRollDmg" data-g="${group}" data-i="${i}">Damage</button>` : ""}<button class="btn sm ghost" data-a="dmActText" data-k="${key}" aria-pressed="false">Text</button></div>
    <p class="sub2 dmactx" hidden data-k="${key}">${esc(a.d)}</p></div>`;
}

function pane(app, s, r, cur) {
  const ui = s.ui, m = r.mid ? monsterIndex(app).get(r.mid) : null, card = r.card ? s.d.party[r.card] : null;
  const pct = Math.round(100 * r.cur / r.hp), tone = pct > 50 ? "ok" : pct > 25 ? "mid" : "low";
  const head = `<div class="dmhead"><div><h3>${esc(r.name)}</h3><span class="sub2">${cur ? "Taking a turn now" : r.kind === "pc" ? "Player" : r.ally ? "Ally" : "Enemy"}${m ? ` · ${esc(m.size || "")} ${esc(m.type || "")} · CR ${esc(m.cr)}` : ""}</span></div>
      <div class="dmhpbig"><b>${r.cur}</b><span>/${r.hp}${r.temp ? ` +${r.temp} temp` : ""}</span></div></div>
    <span class="dmbar" role="img" aria-label="Hit points ${r.cur} of ${r.hp}"><i style="width:${pct}%;--hh:${dm.hpHueOf(pct)}"></i></span>`;
  const apply = `<div class="dmapply"><div class="dmamt"><button class="iconbtn" data-a="dmAmt" data-n="-1" aria-label="Minus 1">${ICONS.minus}</button>
      <input class="f num" id="dm-wamt" type="number" inputmode="numeric" min="0" placeholder="0" data-enter="dmWDamage" aria-label="Amount of damage or healing">
      ${[1, 5, 10, 20].map(n => `<button class="gloss-chip" data-a="dmAmt" data-n="${n}">+${n}</button>`).join("")}<button class="gloss-chip" data-a="dmAmt" data-n="0">Clear</button></div>
    <div class="dmgo2"><button class="btn danger" data-a="dmWDamage">Damage</button><button class="btn sm" data-a="dmWHalf" title="Half damage">Half</button><button class="btn pri" data-a="dmWHeal">Heal</button><button class="btn sm" data-a="dmWTemp">Temp HP</button></div></div>
    <div class="dmdt" role="group" aria-label="Damage type">${DTYPE_LIST.map(k => `<button class="chip chipbtn" data-a="dmDtype" data-v="${k}" aria-pressed="${ui.dtype === k}" style="--c:${DTYPES[k].c}">${DTYPES[k].label}</button>`).join("")}</div>`;
  let stats;
  if (m) stats = `<div class="dmstats"><div><span>AC</span><b>${m.ac}</b></div><div><span>Speed</span><b>${esc(String(m.speed || "").split(",")[0] || "-")}</b></div><div><span>Init</span><b>${sgn(r.bonus)}</b></div><div><span>PB</span><b>${sgn(m.pb || 2)}</b></div></div>${m.abil ? `<div class="dmsaves">${AB.map((a, i) => `<span><em>${a.toUpperCase()}</em> ${m.abil[i]} (${sgn(mod(m.abil[i]))})</span>`).join("")}</div>` : ""}`;
  else if (card) stats = `<div class="dmstats"><div><span>AC</span><b>${card.ac}</b></div><div><span>Speed</span><b>${card.speed}</b></div><div><span>Init</span><b>${sgn(card.init)}</b></div><div><span>Perception</span><b>${card.pp}</b></div>${card.dc != null ? `<div><span>Spell DC</span><b>${card.dc}</b></div>` : ""}</div>`;
  else stats = `<div class="dmstats"><div><span>AC</span><b>${r.ac}</b></div><div><span>Init</span><b>${sgn(r.bonus)}</b></div></div>`;
  const tools = `<div class="btnrow"><button class="btn sm" data-a="dmRowOpen" data-id="${esc(r.id)}">Conditions and details</button><button class="btn sm" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}">${r.hid ? "Hidden" : "Hide"}</button>${r.kind === "pc" ? "" : `<button class="btn sm" data-a="dmDup">Duplicate</button>`}${r.mid ? `<button class="btn sm" data-a="dmMonOpen" data-id="m:${esc(r.mid)}">Stat block</button>` : ""}</div>`;
  const adv = `<div class="seg dmadv" role="group" aria-label="Attack rolls">${[["", "Normal"], ["adv", "Advantage"], ["dis", "Disadvantage"]].map(([v, l]) => `<button data-a="dmAdv" data-v="${v}" aria-pressed="${(ui.adv || "") === v}">${l}</button>`).join("")}</div>`;
  const acts = m ? `<p class="lab">Actions</p>${adv}${(m.actions || []).map((a, i) => actionRow(r, a, i, "a")).join("") || `<p class="sub2">None listed</p>`}
      ${(m.bonus || []).length ? `<p class="lab">Bonus actions</p>${m.bonus.map((a, i) => actionRow(r, a, i, "b")).join("")}` : ""}
      ${(m.reactions || []).length ? `<p class="lab">Reactions</p>${m.reactions.map((a, i) => actionRow(r, a, i, "r")).join("")}` : ""}` : "";
  const log = (ui.rlog || []).length ? `<p class="lab">Rolls</p><ul class="dmlog" aria-live="polite">${ui.rlog.map(e => `<li>${e}</li>`).join("")}</ul>` : "";
  const key = r.kind === "pc" ? "" : groupKey(r), img = key ? imageFor(key) : "";
  const bossBox = r.kind === "pc" ? "" : `<div class="dmbossbox${r.boss ? " on" : ""}"><button class="btn sm${r.boss ? " pri" : ""}" data-a="dmBoss" aria-pressed="${!!r.boss}">${r.boss ? "Boss" : "Make boss"}</button>${r.boss ? `<div class="dmdt" role="group" aria-label="Personality">${PERSONALITIES.map(p => `<button class="chip chipbtn" data-a="dmPers" data-v="${p.id}" data-id="${esc(r.id)}" aria-pressed="${r.pers === p.id}">${p.label}</button>`).join("")}</div>` : `<span class="sub2">Big image, health bar across the bottom</span>`}</div>`;
  const tv = r.kind === "pc" ? "" : `<details class="dmtvd"><summary>Table screen</summary><div class="dmtv">
      <span class="dmthumb">${img ? `<img src="${esc(img)}" alt="">` : `<em>No image</em>`}</span>
      <div class="stack" style="gap:8px;flex:1;min-width:0"><span class="sub2">Image for ${esc(groupLabel(r))}, shared by the group</span>
        <div class="btnrow"><button class="btn sm" data-a="dmImgUp">${img ? "Replace" : "Upload"}</button>${img ? `<button class="btn sm ghost" data-a="dmImgDel">Remove</button>` : ""}</div>
        <label class="field"><span class="lab">Group</span><input class="f" id="dm-grp" maxlength="40" placeholder="${esc(groupLabel({ name: r.name }))}" value="${esc(r.grp || "")}" data-enter="dmGrpSet"></label><button class="btn sm" data-a="dmGrpSet">Set group</button></div></div></details>`;
  return `<div class="dmpane panel"><div class="panel-body stack">${head}${apply}${stats}${tools}${bossBox}${acts}${log}${tv}</div></div>`;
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
  const bar = `<div class="dmf-bar"><div class="dmf-turn"><b>Round ${cb.round}</b><span>${turnTxt}</span></div>
    <div class="dmf-btns"><button class="btn" data-a="dmRollInit">Roll initiative${pending ? ` <i class="dmbadge">${pending}</i>` : ""}</button>
      <button class="btn pri" data-a="dmNext">${cb.started ? "Next turn" : "Start"}</button>
      <button class="btn" data-a="dmAddToggle" aria-pressed="${!!ui.add}">Add</button>
      <button class="btn" data-a="dmUndo"${ui.undoN ? "" : " disabled"}>Undo</button>
      <button class="btn" data-a="dmScreenOpen" aria-label="Table screen options">Screen</button>
      <button class="btn ghost" data-a="dmEndCombat">${ui.confirm === "end" ? "Tap again" : "End fight"}</button></div></div>`;
  const list = cb.rows.map(r => listRow(r, party, sel && sel.id === r.id, r.id === curId)).join("");
  return `<div class="dmf">${bar}${ui.add ? addPanel(app, s) : ""}
    <div class="dmf-grid"><div class="dmf-list" role="list" aria-label="Initiative order">${list}<p class="sub2 dmf-count">${cb.rows.length - nE ? "" : ""}${nE} ${nE === 1 ? "enemy" : "enemies"} standing</p></div>
    <div class="dmf-side">${sel ? pane(app, s, sel, sel.id === curId) : `<p class="sub2 dmnone">Add creatures or players.</p>`}</div></div></div>`;
}
