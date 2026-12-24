// Walk-through window for the standard actions (Dash, Dodge, Hide, ...). Nothing is spent in the window;
// the Action is spent on the button (info actions) or when the first die lands (checks).
import { esc } from "../ui.js";
import { deriveCharacter, fmtMod } from "../rules.js";
import { flowOf, skillChoices, grappleDc } from "../stdactions.js";
import { findTile } from "./character.js";
import { costLine } from "./usewin.js";

export function renderStdFlow(app, c, m) {
  // `as`: the ability that lets you take the action as a Bonus Action (Cunning Action); it sets the cost, and `ids` are the actions it offers.
  const fl = flowOf(m.id), d = deriveCharacter(c), e = findTile(app, c, d, m.as || m.id);
  if (!fl || !e) return "";
  const steps = `<ol class="sfsteps">${fl.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`;
  const dc = fl.dc === "str" ? `<p class="sub2">Save DC <b>${grappleDc(d)}</b></p>` : "";
  const cost = costLine(e);
  const ids = m.ids || [], one = id => (findTile(app, c, d, "std:" + id) || {}).name || id;
  const which = ids.length > 1 ? `<div class="seg" role="group" aria-label="Action">${ids.map(id => `<button type="button" data-a="stdWhich" data-id="std:${id}" aria-pressed="${m.id === "std:" + id}">${esc(one(id))}</button>`).join("")}</div>`
    : m.as ? `<p class="lab usepick-l">${esc(one(m.id.replace("std:", "")))}</p>` : "";
  let pick = "", go = "Use";
  if (fl.kind === "check") {
    const opts = skillChoices(fl, d.skills), cur = (opts.find(x => x.id === m.skill) || opts[0] || {}).id;
    pick = `<div class="cfslots" role="group" aria-label="Skill">${opts.map(s => `<button type="button" class="cfs" data-a="stdPick" data-id="${s.id}" aria-pressed="${s.id === cur}"><b>${esc(s.label)}</b><span>${fmtMod(s.bonus)}</span></button>`).join("")}</div>`;
    go = "Roll check";
  }
  const extra = e.block ? `<p class="cfwarn">${esc(e.block)}</p>` : "";
  return { title: e.name, body: `${which}<div class="cftext">${steps}${dc}${cost}</div>${pick}${extra}`,
    foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="stdGo" ${e.block ? "disabled" : ""}>${go}</button>` };
}
