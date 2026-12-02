// DM Combat > Run: one workspace for a fight. Enemies | Players switch, a roster, and a pane for the selected creature
// (health with Damage / Heal, stat block actions with attack and damage rolls). ASCII only.
import { esc } from "../ui.js";
import * as dm from "../dmmode.js";
import { monsterIndex } from "./dmmode.js";
import { parseAction, rollable } from "../dmattacks.js";
import { DTYPES, DTYPE_LIST, groupKey, groupLabel } from "../tvfx.js";
import { imageFor } from "../dmimages.js";

const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const AB = ["str", "dex", "con", "int", "wis", "cha"];
const mod = s => Math.floor((s - 10) / 2);

export function runSide(ui) { return ui.side === "players" ? "players" : "enemies"; }
export function runRows(cb, side) { return cb.rows.filter(r => (side === "players") === dm.isFriend(r)); }
// The row the pane shows: the chosen one if it is on this side, else whose turn it is, else the first.
export function runSel(cb, ui) {
  const rows = runRows(cb, runSide(ui)), cur = cb.started && cb.rows[cb.turn];
  return rows.find(r => r.id === ui.sel) || (cur && rows.find(r => r.id === cur.id)) || rows[0] || null;
}

function rosterRow(r, sel, turn) {
  const pct = Math.round(100 * r.cur / r.hp);
  return `<button class="dmrr${sel ? " on" : ""}${r.out ? " out" : ""}${r.kind === "pc" ? " pc" : ""}" data-a="dmSel" data-id="${esc(r.id)}" aria-pressed="${sel}"${turn ? ` aria-current="true"` : ""}>
    <span class="dmrn">${turn ? `<i class="dmturn" aria-hidden="true"></i>` : ""}${esc(r.name)}${r.hid ? `<i class="tag">Hidden</i>` : ""}${r.out || r.cur === 0 ? `<i class="tag">Down</i>` : ""}</span>
    <span class="dmrs">AC ${r.ac}${r.conds.map(c => ` · ${esc(c.n)}`).join("")}</span>
    <span class="dmbar" role="img" aria-label="Hit points ${r.cur} of ${r.hp}"><i class="${pct > 50 ? "ok" : pct > 25 ? "mid" : "low"}" style="width:${pct}%"></i></span>
    <span class="dmrh"><b>${r.cur}</b>/${r.hp}${r.temp ? ` +${r.temp}` : ""}</span></button>`;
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
  const pct = Math.round(100 * r.cur / r.hp);
  const hp = `<div class="dmhead"><div><h3>${esc(r.name)}</h3><span class="sub2">${cur ? "Taking a turn now" : r.kind === "pc" ? "Player" : r.ally ? "Ally" : "Enemy"}${m ? ` · ${esc(m.size || "")} ${esc(m.type || "")} · CR ${esc(m.cr)}` : ""}</span></div>
      <div class="dmhpbig"><b>${r.cur}</b><span>/${r.hp}${r.temp ? ` +${r.temp} temp` : ""}</span></div></div>
    <span class="dmbar" role="img" aria-label="Hit points ${r.cur} of ${r.hp}"><i class="${pct > 50 ? "ok" : pct > 25 ? "mid" : "low"}" style="width:${pct}%"></i></span>
    <div class="dmdt" role="group" aria-label="Damage type">${DTYPE_LIST.map(k => `<button class="chip chipbtn" data-a="dmDtype" data-v="${k}" aria-pressed="${ui.dtype === k}" style="--c:${DTYPES[k].c}">${DTYPES[k].label}</button>`).join("")}</div>
    <div class="dmapply"><label class="field"><span class="lab">Amount</span><input class="f num" id="dm-wamt" type="number" inputmode="numeric" min="0" placeholder="0" data-enter="dmWDamage" aria-label="Amount of damage or healing"></label>
      <button class="btn danger" data-a="dmWDamage">Damage</button><button class="btn pri" data-a="dmWHeal">Heal</button><button class="btn sm" data-a="dmWTemp">Temp HP</button></div>`;
  let stats = "";
  if (m) {
    stats = `<div class="dmstats"><div><span>AC</span><b>${m.ac}</b></div><div><span>Speed</span><b>${esc(String(m.speed || "").split(",")[0] || "-")}</b></div><div><span>Init</span><b>${sgn(r.bonus)}</b></div><div><span>PB</span><b>${sgn(m.pb || 2)}</b></div></div>
      ${m.abil ? `<div class="dmsaves">${AB.map(a => `<span><em>${a.toUpperCase()}</em> ${m.abil[a]} (${sgn(mod(m.abil[a]))})</span>`).join("")}</div>` : ""}`;
  } else if (card) {
    stats = `<div class="dmstats"><div><span>AC</span><b>${card.ac}</b></div><div><span>Speed</span><b>${card.speed}</b></div><div><span>Init</span><b>${sgn(card.init)}</b></div><div><span>Perception</span><b>${card.pp}</b></div>${card.dc != null ? `<div><span>Spell DC</span><b>${card.dc}</b></div>` : ""}</div>`;
  } else stats = `<div class="dmstats"><div><span>AC</span><b>${r.ac}</b></div><div><span>Init</span><b>${sgn(r.bonus)}</b></div></div>`;
  const adv = `<div class="seg dmadv" role="group" aria-label="Attack rolls">${[["", "Normal"], ["adv", "Advantage"], ["dis", "Disadvantage"]].map(([v, l]) => `<button data-a="dmAdv" data-v="${v}" aria-pressed="${(ui.adv || "") === v}">${l}</button>`).join("")}</div>`;
  const acts = m ? `<p class="lab">Actions</p>${adv}${(m.actions || []).map((a, i) => actionRow(r, a, i, "a")).join("") || `<p class="sub2">None listed</p>`}
      ${(m.bonus || []).length ? `<p class="lab">Bonus actions</p>${m.bonus.map((a, i) => actionRow(r, a, i, "b")).join("")}` : ""}
      ${(m.reactions || []).length ? `<p class="lab">Reactions</p>${m.reactions.map((a, i) => actionRow(r, a, i, "r")).join("")}` : ""}` : r.kind === "pc" ? "" : `<p class="sub2">No stat block linked. Use Details to set AC, HP and notes.</p>`;
  const log = (ui.rlog || []).length ? `<p class="lab">Rolls</p><ul class="dmlog" aria-live="polite">${ui.rlog.map(e => `<li>${e}</li>`).join("")}</ul>` : "";
  const key = r.kind === "pc" ? "" : groupKey(r), img = key ? imageFor(key) : "";
  const tv = r.kind === "pc" ? "" : `<p class="lab">Table screen</p><div class="dmtv">
      <span class="dmthumb">${img ? `<img src="${esc(img)}" alt="">` : `<em>No image</em>`}</span>
      <div class="stack" style="gap:8px;flex:1;min-width:0"><span class="sub2">Image for ${esc(groupLabel(r))}, shared by every creature in the group</span>
        <div class="btnrow"><button class="btn sm" data-a="dmImgUp">${img ? "Replace" : "Upload"}</button>${img ? `<button class="btn sm ghost" data-a="dmImgDel">Remove</button>` : ""}<button class="btn sm" data-a="dmBoss" aria-pressed="${r.boss}">${r.boss ? "Boss: on" : "Boss"}</button></div>
        <label class="field"><span class="lab">Group</span><input class="f" id="dm-grp" maxlength="40" placeholder="${esc(groupLabel({ name: r.name }))}" value="${esc(r.grp || "")}" data-enter="dmGrpSet"></label><button class="btn sm" data-a="dmGrpSet">Set group</button></div></div>`;
  return `<div class="dmpane panel"><div class="panel-body stack">${hp}${stats}${tv}
    <div class="btnrow"><button class="btn sm" data-a="dmRowOpen" data-id="${esc(r.id)}">Conditions and details</button>${r.mid ? `<button class="btn sm" data-a="dmMonOpen" data-id="m:${esc(r.mid)}">Stat block</button>` : ""}</div>
    ${acts}${log}</div></div>`;
}

export function renderDmRun(app, s) {
  const cb = s.d.combat, ui = s.ui, side = runSide(ui), rows = runRows(cb, side), sel = runSel(cb, ui), curId = cb.started && cb.rows[cb.turn] ? cb.rows[cb.turn].id : "";
  const nE = runRows(cb, "enemies").length, nP = runRows(cb, "players").length;
  const sw = `<div class="seg dmside" role="group" aria-label="Side">${[["enemies", "Enemies", nE], ["players", "Players", nP]].map(([v, l, n]) => `<button data-a="dmSide" data-v="${v}" aria-pressed="${side === v}">${l} <i>${n}</i></button>`).join("")}</div>`;
  return `<div class="dmrun">${sw}<div class="dmrungrid"><div class="dmroster" role="list">${rows.length ? rows.map(r => rosterRow(r, sel && sel.id === r.id, r.id === curId)).join("") : `<p class="sub2">${side === "players" ? "No players in this fight." : "No enemies yet. Add creatures."}</p>`}</div>
    ${sel ? pane(app, s, sel, sel.id === curId) : ""}</div></div>`;
}
