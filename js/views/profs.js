// Proficiencies panel: armor and weapon training, tools and languages as tappable chips that open the Rules glossary.
import { esc, ICONS } from "../ui.js";
import { PROF_GROUPS } from "../rules.js";

// What each training box opens in the glossary.
export const PROF_TERM = { light: "Armor Training", medium: "Armor Training", heavy: "Armor Training", shield: "Armor Training", simple: "Weapon", martial: "Weapon" };
export const splitList = t => String(t || "").split(/[,;.\n]|\band\b/i).map(s => s.trim()).filter(Boolean);

export function profsChecks(c) {
  const p = c.profs || { armor: [], weapons: [] };
  return PROF_GROUPS.map(([g, label, opts]) => `<div class="profgrp"><span class="lab">${label}</span><div class="profopts">${opts.map(([k, l]) => {
    const on = (p[g] || []).includes(k);
    return `<button class="profchk ${on ? "on" : ""}" data-a="glJump" data-name="${esc(PROF_TERM[k] || l)}" aria-label="${esc(l)}: ${on ? "trained" : "not trained"}"><span class="pcb">${on ? "\u2713" : ""}</span><span>${l}</span></button>`;
  }).join("")}</div></div>`).join("");
}

const chips = (list, icon) => list.length
  ? `<div class="chips profchips">${list.map(n => `<button class="chipbtn profchip" data-a="glJump" data-name="${esc(n)}"><i class="pci">${icon}</i>${esc(n)}</button>`).join("")}</div>`
  : `<p class="sub2">None</p>`;

export function profsBody(app, c) {
  const edit = !!app.profEdit;
  return `${profsChecks(c)}
    <div class="profgrp"><span class="lab">Tools and other training</span>${chips(splitList(c.profsText), ICONS.tool)}</div>
    <div class="profgrp"><span class="lab">Languages</span>${chips(splitList(c.languages), ICONS.speech)}</div>
    <button class="btn sm" data-a="profEdit" aria-expanded="${edit}">${edit ? "Done" : "Edit lists"}</button>
    ${edit ? `<div class="field"><label>Tools and other training</label><textarea class="f" data-field="profsText" style="min-height:60px">${esc(c.profsText)}</textarea></div>
      <div class="field"><label>Languages</label><input class="f" data-field="languages" value="${esc(c.languages)}"></div>` : ""}`;
}
