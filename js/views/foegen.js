// The Generate window in the DM Bestiary: inputs, then the stat blocks it made. ASCII only.
import { esc, modalShell } from "../ui.js";
import * as fg from "../foegen.js";
import { statBlock } from "./statblock.js";

export const genDefault = () => ({ template: "", role: "warrior", cr: "1", count: 4, theme: "random", balance: true, armor: { ...fg.DEFAULT_ARMOR }, out: [] });
const opt = (v, l, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? " selected" : ""}>${esc(l)}</option>`;
const sel = (key, label, opts, cur) => `<label class="field"><span class="lab">${label}</span><select class="f" data-dmf="g-${key}">${opts.map(o => opt(o[0], o[1], cur)).join("")}</select></label>`;

export const oddsText = a => Object.keys(fg.ARMORS).filter(k => a[k] > 0).map(k => `${k} ${a[k]}`).join(" \u00b7 ") || "None";

export function genModal(app, s) {
  const g = s.ui.gen || (s.ui.gen = genDefault()), list = fg.templates(app.library || {});
  if (!list.some(t => t.name === g.template)) g.template = (list.find(t => t.name === "Human") || list[0] || {}).name || "";
  const body = `<div class="stack">
    <div class="grid2">${sel("template", "Species", list.map(t => [t.name, t.name]), g.template)}${sel("role", "Role", Object.entries(fg.ROLES).map(([k, r]) => [k, r.label]), g.role)}</div>
    <div class="grid2">${sel("cr", "CR", fg.GEN_CRS.map(c => [c, c]), g.cr)}${sel("count", "Count", Array.from({ length: 12 }, (_, i) => [i + 1, i + 1]), g.count)}</div>
    ${g.role === "caster" ? sel("theme", "Spells", fg.THEMES, g.theme) : ""}
    <details class="gen-armor"${g.armorOpen ? " open" : ""}><summary data-a="dmGenArmor"><span>Armor odds</span><span class="sub2" id="gen-odds">${esc(oddsText(g.armor))}</span></summary><div class="gen-weights">${Object.keys(fg.ARMORS).map(a => `<label class="field"><span class="lab">${a}</span><input class="f num" type="number" inputmode="numeric" min="0" max="100" value="${g.armor[a] || ""}" placeholder="0" data-dmf="g-a:${a}"></label>`).join("")}</div></details>
    <button class="chip chipbtn" data-a="dmGenBalance" aria-pressed="${g.balance}">Balance HP to CR</button>
    ${g.out.map((m, i) => `<details class="gen-foe"${g.out.length === 1 ? " open" : ""}><summary><b>${esc(m.name)}</b><span class="sub2">CR ${esc(m.cr)} \u00b7 AC ${m.ac} \u00b7 HP ${m.hp}${m.acNote ? " \u00b7 " + esc(m.acNote) : ""}</span></summary>${statBlock(app, s, { ...m, id: "gen" + i }, null)}</details>`).join("")}
  </div>`;
  const foot = g.out.length
    ? `<button class="btn" data-a="dmGenRun">Reroll</button><button class="btn pri" data-a="dmGenSave">Save to Mine</button>`
    : `<button class="btn pri" data-a="dmGenRun">Generate</button>`;
  return modalShell("Generate enemies", body, foot, "monmodal");
}
