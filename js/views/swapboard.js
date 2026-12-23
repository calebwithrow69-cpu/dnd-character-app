// Swap board: pick one of your current choices, then its replacement. Used by the long rest weapon mastery
// swap; any "replace one X with another" feature can reuse it. Pure markup, no state: the caller keeps
// `drop` and `add` and handles the two actions (data-a values in `acts`).
import { esc, ICONS } from "../ui.js";

const card = (n, o) => `<button type="button" class="swc ${o.cls || ""}" data-a="${o.a}" data-id="${esc(o.id)}" data-v="${esc(n)}" aria-pressed="${!!o.on}">
  <i class="swc-ic">${o.icon}</i><b>${esc(n)}</b>${o.info && o.info[n] ? `<span>${esc(o.info[n])}</span>` : ""}${o.tag ? `<em>${esc(o.tag)}</em>` : ""}</button>`;

// opts: { id, label, have[], choices[], drop, add, info{name:text}, icon, acts:{drop, add, clear} }
export function swapBoard(o) {
  const { id, have, choices, drop, add, info, icon } = o, a = o.acts;
  const now = have.map(n => n === drop
    ? card(n, { a: a.drop, id, icon, info, on: true, cls: "out", tag: add ? "Swapped out" : "Replacing" })
    : card(n, { a: a.drop, id, icon: ICONS.swap, info, cls: drop ? "dim" : "" })).join("");
  const pool = drop ? `<h4 class="swb-h">Replace ${esc(drop)} with</h4>
    <div class="swb-pool">${choices.map(n => card(n, { a: a.add, id, icon, info, on: n === add, cls: n === add ? "in" : "", tag: n === add ? "New" : "" })).join("")}</div>` : "";
  const sum = drop && add ? `<div class="swb-sum"><span class="swc mini out"><b>${esc(drop)}</b></span><i class="swb-ar">\u2192</i><span class="swc mini in"><b>${esc(add)}</b></span>
    <button class="btn sm ghost" data-a="${a.clear}" data-id="${esc(id)}">Undo</button></div>` : "";
  return `<div class="swb"><p class="lab">${esc(o.label)}</p><div class="swb-now">${now}</div>${pool}${sum}</div>`;
}
