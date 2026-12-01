// Walk-through window for the standard actions (Dash, Dodge, Hide, ...). Nothing is spent in the window;
// the Action is spent on the button (info actions) or when the first die lands (checks).
import { esc } from "../ui.js";
import { deriveCharacter, fmtMod } from "../rules.js";
import { flowOf, skillChoices, grappleDc } from "../stdactions.js";
import { findTile } from "./character.js";

export function renderStdFlow(app, c, m) {
  const fl = flowOf(m.id), d = deriveCharacter(c), e = findTile(app, c, d, m.id);
  if (!fl || !e) return "";
  const steps = `<ol class="sfsteps">${fl.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`;
  const dc = fl.dc === "str" ? `<p class="sub2">Save DC <b>${grappleDc(d)}</b></p>` : "";
  const cost = e.cost === "Other" ? "" : `<p class="sub2">Uses your ${e.cost === "Bonus" ? "Bonus Action" : e.cost}</p>`;
  let pick = "", go = "Use";
  if (fl.kind === "check") {
    const opts = skillChoices(fl, d.skills), cur = (opts.find(x => x.id === m.skill) || opts[0] || {}).id;
    pick = `<div class="cfslots" role="group" aria-label="Skill">${opts.map(s => `<button type="button" class="cfs" data-a="stdPick" data-id="${s.id}" aria-pressed="${s.id === cur}"><b>${esc(s.label)}</b><span>${fmtMod(s.bonus)}</span></button>`).join("")}</div>`;
    go = "Roll check";
  }
  const extra = e.block ? `<p class="cfwarn">${esc(e.block)}</p>` : "";
  return { title: e.name, body: `<div class="cftext">${steps}${dc}${cost}</div>${pick}${extra}`,
    foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="stdGo" ${e.block ? "disabled" : ""}>${go}</button>` };
}
