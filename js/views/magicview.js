// The windows of a magic item. What it does and costs comes from js/magic.js; the buttons run js/itemactions.js. ASCII only.
//   itemUse     what the item can do: pick a power (when it has several), see its cost and effect, one button
//   itemSetup   the choices an item still needs: the weapon or armor it is made from, its version (Ring of Resistance: Fire)
import { esc, modalShell } from "../ui.js";
import { itemById } from "../gear.js";
import { findByName, allItems, allWeapons } from "../data.js";
import { COST_LABEL, turnBlock } from "../combat.js";
import { deriveCharacter, fmtMod } from "../rules.js";
import { evalExpr } from "../effects.js";
import { summary } from "../spellfx.js";
import { live } from "../duration.js";
import { itemUses, itemDef, itemPick, setupGroups, isDrink, lasts, settleFx } from "../magic.js";

// The rules entry behind an item in the bag, whatever the player calls it.
export function refOf(app, it) {
  const I = allItems(app.library, app.campaign), W = allWeapons(app.library, app.campaign);
  return (it.ref && findByName(I, it.ref)) || findByName(I, it.name) || findByName(W, it.name) || (it.weapon && it.weapon.base && findByName(W, it.weapon.base)) || null;
}
// Casting from an item takes the time the spell takes.
export const spellCostOf = app => n => { const sp = findByName(app.library.spells, n), t = String((sp && sp.time) || ""); return /^bonus/i.test(t) ? "Bonus" : /^reaction/i.test(t) ? "Reaction" : /minute|hour/i.test(t) ? "Free" : "Action"; };
export const usesOf = (app, c, it) => itemUses(c, it, spellCostOf(app));
export const onNow = (c, it, u) => live(c.spellfx).find(x => x.name === fxName(it, u) && (x.item === it.id || u.scope === "hand")) || null;
export const fxName = (it, u) => (isDrink(it) || (itemDef(it) || { uses: [] }).uses?.length === 1 || !u.n ? it.name : `${it.name}, ${u.n}`).slice(0, 60);

const word = c => (["Action", "Bonus", "Reaction"].includes(c) ? COST_LABEL[c] : c === "Attack" ? "One attack" : "Free");
const charges = (it, u, n) => { const one = u.max === 1; return one ? "1 use" : `${n} charge${n === 1 ? "" : "s"}`; };
// "Bonus Action, 1 charge"
const costBits = (it, u) => [word(u.cost), u.ch ? (u.up > u.ch ? `${u.ch} to ${u.up} charges` : charges(it, u, u.ch)) : ""].filter(Boolean).join(", ");
// What it does, in numbers.
export function whatItDoes(c, it, u, n = u.ch) {
  const d = deriveCharacter(c), out = [], r = u.roll;
  if (u.fx) out.push(summary(settleFx(u.fx, { speed: d.speed })) + (u.on ? "" : u.rounds ? ", until your next turn" : u.mins ? `, ${lasts(u.mins)}` : ""));
  if (u.temp) out.push(`${u.temp} temporary HP`);
  if (u.heal) out.push(`Heals ${u.heal}`);
  if (u.slot) out.push(`One spent slot, level ${u.slot} or lower`);
  if (u.perm) out.push(`${u.perm.abil[0].toUpperCase() + u.perm.abil.slice(1)} +${u.perm.v}, up to ${u.perm.cap}, for good`);
  if (r) {
    if (r.atk != null) out.push(`${fmtMod(evalExpr(r.atk, c))} to hit`);
    if (r.save) out.push(`${r.save} save, DC ${r.dc}`);
    if (r.dice) out.push(`${diceFor(r, n)}${r.abil ? fmtMod(d.mods[r.abil]) : ""} ${r.type || r.label || ""}${r.half ? ", half on a save" : ""}`.trim());
  }
  if (u.kind === "cast") out.push([u.lv ? `Level ${u.lv}` : "", u.dc ? `DC ${u.dc}` : "", u.atk ? `${fmtMod(u.atk)} to hit` : ""].filter(Boolean).join(", "));
  return out.filter(Boolean).join(". ");
}
export const diceFor = (r, n) => (r.per ? String(r.dice).replace(/^(\d+)/, x => +x * Math.max(1, n || 1)) : r.dice);

export function renderItemUse(app, c, m) {
  const it = itemById(c, m.id); if (!it) return "";
  const all = usesOf(app, c, it).filter(u => !m.cost || tileCost(u) === m.cost), u = all.find(x => x.i === m.i) || (all.length === 1 ? all[0] : null), drink = isDrink(it);
  const none = `<button class="btn" data-a="closeModal">Cancel</button>`;
  if (!all.length) return modalShell(it.name, "", none);
  const list = all.length > 1 ? `<div class="optlist" style="margin-top:0">${all.map(x => `<button class="optcard" data-a="itemUsePick" data-i="${x.i}" aria-pressed="${!!u && u.i === x.i}" ${x.block ? "disabled" : ""}><span class="grow"><b>${esc(x.n)}</b><span>${esc([costBits(it, x), x.block || whatItDoes(c, it, x)].filter(Boolean).join(". "))}</span></span></button>`).join("")}</div>` : "";
  const res = [...new Set(all.filter(x => x.r).map(x => x.r))].map(r => all.find(x => x.r === r)).filter(x => x.max > 1);
  const left = res.length ? `<dl class="kv">${res.map(x => `<dt>${res.length > 1 ? esc(x.r) : "Charges"}</dt><dd>${x.left} of ${x.max}</dd>`).join("")}${drink && (it.qty || 0) > 1 ? `<dt>Left</dt><dd>${it.qty}</dd>` : ""}</dl>` : "";
  if (!u) return modalShell(it.name, left + list, none);
  const n = Math.max(u.ch, Math.min(m.n || u.ch, u.up || u.ch, u.left == null ? 99 : u.left)), on = u.on && onNow(c, it, u), busy = on ? "" : turnBlock(c, app.turn, u.cost === "Attack" ? "Action" : u.cost, false), stop = u.block || busy || ((it.qty || 0) <= 0 && drink ? "None left" : "");
  const steps = u.up > u.ch ? `<div class="setrow"><div class="setinfo"><div class="setlabel">Charges</div></div><span class="stepper"><button data-a="itemUseN" data-n="${n - 1}" aria-label="One less" ${n <= u.ch ? "disabled" : ""}>\u2212</button><b>${n}</b><button data-a="itemUseN" data-n="${n + 1}" aria-label="One more" ${n >= Math.min(u.up, u.left == null ? 99 : u.left) ? "disabled" : ""}>+</button></span></div>` : "";
  const what = whatItDoes(c, it, u, n), paid = on ? "" : `Uses ${[["Action", "Bonus", "Reaction"].includes(u.cost) ? `your ${word(u.cost)}` : u.cost === "Attack" ? "one attack" : "", u.ch ? `${charges(it, u, n)} (${Math.max(0, u.left - n)} of ${u.max} left after)` : ""].filter(Boolean).join(" and ")}`;
  const body = `${left}${list}${all.length > 1 ? `<p class="lab usepick-l">${esc(u.n)}</p>` : ""}${what ? `<p>${esc(what)}</p>` : ""}${u.note ? `<p class="sub2">${esc(u.note)}</p>` : ""}${steps}${paid && paid !== "Uses " ? `<p class="sub2">${esc(paid)}</p>` : ""}${stop ? `<p class="cfwarn">${esc(stop)}</p>` : ""}`;
  const label = on ? "End" : drink ? (/^Drink$|^Throw$/.test(u.n) ? u.n : "Use") : "Use", off = stop ? "disabled" : "";
  return modalShell(it.name, body, `${none}${drink && u.n === "Drink" ? `<button class="btn" data-a="itemUseGo" data-k="give" data-i="${u.i}" ${off}>Give</button>` : ""}<button class="btn pri" data-a="itemUseGo" data-i="${u.i}" data-n="${n}" ${off}>${esc(label)}</button>`);
}
// Which group of the Play page a power belongs to.
export const tileCost = u => (["Action", "Bonus", "Reaction"].includes(u.cost) ? u.cost : u.cost === "Attack" ? "Action" : "Other");

export function renderItemSetup(app, c, m) {
  const it = itemById(c, m.id); if (!it) return "";
  const W = allWeapons(app.library, app.campaign), sel = m.sel || {}, groups = setupGroups(it, W, !!m.all);
  const now = g => sel[g.key] || (m.all ? g.now : "") || "";
  const body = groups.map(g => `<p class="lab usepick-l">${esc(g.label)}</p><div class="optlist" role="group" aria-label="${esc(g.label)}">${g.options.map(o => `<button class="optcard" data-a="itemSetupPick" data-k="${g.key}" data-v="${esc(o.v)}" aria-pressed="${now(g) === o.v}"><span class="grow"><b>${esc(o.name)}</b><span>${esc(o.sub || summary(o.effects || []))}</span></span></button>`).join("")}</div>`).join("");
  const ready = groups.length && groups.every(g => now(g));
  return modalShell(it.name, body || `<p class="muted">Nothing to choose.</p>`, `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="itemSetupSave" ${ready ? "" : "disabled"}>Save</button>`);
}
// "Longsword", "Fire": what was chosen, for the item's details.
export const chosen = it => [it.weapon && it.ref && it.weapon.base, it.armor && it.ref && it.armor.type, (itemPick(itemDef(it), it) || {}).n].filter(Boolean).join(", ");
