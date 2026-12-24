// The windows an ability's button opens: what it spends, the choice it holds, one button, then the dice. ASCII only.
//   confirmUse  a limited use with nothing to choose (small dialog)
//   usePick     Rage and what comes with it (a serum, an animal spirit): the picked option shows its full text
//   strike      an attack given by an ability (Opportunity Attack, War Priest): one tap on a weapon rolls it
//   drink       a healing potion: rolled as a Bonus Action. Settings > Experimental > Full potions adds an Action that heals the most it can
//   itemUse, itemSetup   a magic item's powers and choices: js/views/magicview.js
import { esc, modalShell } from "../ui.js";
import { deriveCharacter, weaponNumbers, fmtMod } from "../rules.js";
import { itemById } from "../gear.js";
import { COST_LABEL, turnBlock } from "../combat.js";
import { poolWord } from "../interactions.js";
import { gist, healingFormula, strikeOptions } from "../play.js";
import { maxOf } from "../dice.js";
import { findTile } from "./character.js";

const CANCEL = `<button class="btn" data-a="closeModal">Cancel</button>`;
const gone = () => modalShell("Not found", "", `<button class="btn" data-a="closeModal">Done</button>`);
const act = e => ["Action", "Bonus", "Reaction"].includes(e.cost) ? COST_LABEL[e.cost] : "";
const amount = r => r.pool ? poolWord(r.pool, r.n) : "1 use";
// "Uses your Bonus Action and 1 Focus Point (2 of 4 left after)"
export function costLine(e) {
  const r = e.res && e.res.max != null ? e.res : null;
  const t = [act(e) ? `your ${act(e)}` : "", r ? `${amount(r)} (${r.cur - (r.n || 1)} of ${r.max} left after)` : ""].filter(Boolean).join(" and ");
  return t ? `<p class="sub2">Uses ${esc(t)}</p>` : "";
}

export function renderConfirmUse(app, c, m) {
  const e = findTile(app, c, deriveCharacter(c), m.id); if (!e) return gone();
  const r = e.res, cost = act(e), modes = e.modes || [], pick = m.modes || {};
  const use = r && r.max != null && !e.swapMode ? `<p>This spends <b>${esc(amount(r))}</b>${r.pool ? "" : ` of ${esc(e.name)}`}. You have <b>${r.cur} of ${r.max}</b> left, so <b>${r.cur - (r.n || 1)}</b> after this.</p>` : "";
  const spend = cost ? `<p class="sub2">${use ? "It also uses" : "Uses"} your ${cost}.</p>` : "";
  const group = md => `<p class="lab usepick-l">${esc(md.key)}</p><div class="optlist" role="group" aria-label="${esc(md.key)}">${md.options.map(o => {
    const on = pick[md.key] === o.name;
    return `<button class="optcard" data-a="modePick" data-k="${esc(md.key)}" data-v="${esc(o.name)}" aria-pressed="${on}"><span class="grow"><b>${esc(o.name)}</b><span>${esc(on ? o.text : gist(o.text, 90))}</span></span></button>`; }).join("")}</div>`;
  return modalShell(e.swapMode ? `Change ${e.name}` : `Use ${e.name}?`, use + spend + modes.map(group).join(""),
    `${CANCEL}<button class="btn pri" data-a="confirmUseGo">${e.swapMode ? "Change" : `Use ${esc(e.name)}`}</button>`);
}

export function renderStrike(app, c, m) {
  const e = findTile(app, c, deriveCharacter(c), m.id); if (!e || !e.strikes) return gone();
  const s = e.strikes, rows = strikeOptions(c, s).map(it => {
    const w = it.weapon, n = weaponNumbers(w, c, s.kind === "dual" ? { dual: true } : null), dm = n.dmgMod ? (n.dmgMod > 0 ? "+" : "") + n.dmgMod : "";
    return `<button class="optcard" data-a="strikeGo" data-id="${esc(it.id)}" ${e.block ? "disabled" : ""}><span class="grow"><b>${esc(it.name)}</b><span>${fmtMod(n.toHit)} to hit \u00b7 ${esc(s.dice || n.dice)}${dm} ${esc(String(s.dtype || w.dtype || "").toLowerCase())}</span></span></button>`;
  }).join("");
  return modalShell(e.name, `${costLine(e)}${e.block ? `<p class="cfwarn">${esc(e.block)}</p>` : ""}<p class="lab usepick-l">Attack with</p><div class="optlist">${rows}</div>`, CANCEL);
}

// Which ways of drinking are open this turn, and the one in use.
export function drinkWays(app, c, how) {
  const ways = (app.prefs.potionmax ? ["Bonus", "Action"] : ["Bonus"]).map(k => ({ k, block: turnBlock(c, app.turn, k, false) }));
  const cur = ways.find(w => w.k === how && !w.block) || ways.find(w => !w.block) || ways[0];
  return { ways, how: cur.k, block: cur.block };
}
export function renderDrink(app, c, m) {
  const it = itemById(c, m.id), f = it && healingFormula(it.name); if (!f) return gone();
  const { ways, how, block } = drinkWays(app, c, m.how), q = it.qty || 0;
  const card = w => `<button class="optcard" data-a="drinkHow" data-k="${w.k}" aria-pressed="${w.k === how}" ${w.block ? "disabled" : ""}><span class="grow"><b>${COST_LABEL[w.k]}</b><span>${w.k === "Action" ? `Heals ${maxOf(f)}` : `Heals ${f}`}</span></span></button>`;
  const off = block || q <= 0 ? "disabled" : "";
  return modalShell(it.name, `<dl class="kv"><dt>HP</dt><dd>${c.hp.cur} of ${c.hp.max}</dd><dt>Left</dt><dd>${q}</dd>${ways.length > 1 ? "" : `<dt>Heals</dt><dd>${f}</dd>`}</dl>${block ? `<p class="cfwarn">${esc(block)}</p>` : ""}${ways.length > 1 ? `<div class="optlist">${ways.map(card).join("")}</div>` : `<p class="sub2">Uses your Bonus Action</p>`}`,
    `${CANCEL}<button class="btn" data-a="drinkGo" data-k="give" ${off}>Give</button><button class="btn pri" data-a="drinkGo" data-k="drink" ${off}>Drink</button>`);
}
