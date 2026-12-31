// Studio panels New (enemies from a species, a role and an armor mix) and Merge (a second monster into the open one). ASCII only.
import { fuseNames } from "../monfind.js";
import { CRS } from "../dmmode.js";
import { esc, ICONS } from "../ui.js";
import * as fg from "../foegen.js";
import * as p from "./studioparts.js";
import { page } from "./studiobench.js";

const ROLE_ICON = { warrior: "sword", brute: "tool", skirmisher: "bolt", archer: "bow", defender: "shield", leader: "flag", caster: "spell" };
const slot = (id, label, inner, drop, v, clear) => `<div class="sw-slot${inner ? " full" : ""} ${id}" data-drop="${drop}" data-slot="${id}"><button class="sw-slotb" data-a="swSlot" data-v="${id}"><span class="sw-tag">${label}</span>${inner || `<span class="sw-hole">${v}</span>`}</button>${clear ? `<button class="iconbtn" data-a="swMixClear" data-v="${id}" aria-label="Clear ${label}">${ICONS.close}</button>` : ""}</div>`;

// The New panel: what to make, then the ones made. A tap on one shows it in the middle.
export function makePanel(app, s, g) {
  const species = p.speciesFor(app, g), total = Object.values(g.armor).reduce((n, v) => n + (v || 0), 0);
  const fader = a => { const v = g.armor[a] || 0, pc = total ? Math.round(100 * v / total) : 0; return `<div class="sw-ch${v ? " in" : ""}"><b class="sw-pc">${pc ? pc + "%" : "-"}</b><div class="sw-fader" data-fader="${a}" role="slider" tabindex="0" aria-label="${a}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" style="--v:${v / 100}"><i></i></div><span>${a}</span></div>`; };
  const pick = (key, label, list, value) => `<label class="field"><span class="lab">${label}</span><select class="f" data-dmf="g-${key}">${list.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  const made = g.out.filter(m => !m.peek && !p.savedOf(s, m.id));
  return `${pick("template", "Species", species.map(t => [t.name, t.name]), g.template)}
    <div class="sw-roles" role="group" aria-label="Role">${Object.entries(fg.ROLES).map(([k, r]) => `<button class="sw-role" data-a="swRole" data-v="${k}" aria-pressed="${g.role === k}">${ICONS[ROLE_ICON[k]] || ICONS.char}<span>${r.label}</span></button>`).join("")}</div>
    ${g.role === "caster" ? `<div class="sw-chips" role="group" aria-label="Spell type">${fg.THEMES.map(([k, l]) => p.chip("swTheme", k, l, g.theme === k)).join("")}</div>` : ""}
    <div class="grid2">${pick("gcr", "CR", fg.GEN_CRS.map(c => [c, c]), g.cr)}<label class="field"><span class="lab">Quantity</span><input class="f" type="number" min="1" max="12" value="${g.count}" data-dmf="g-n:count"></label></div>
    ${p.field("title", "Name", g.title, 50)}
    <div class="sw-chips"><button class="chip chipbtn" data-a="swNames" aria-pressed="${g.randomNames}">Use random names</button><button class="chip chipbtn" data-a="swBalance" aria-pressed="${g.balance}">Balance HP to CR</button></div>
    <h3 class="sw-sub">Armor mix</h3><div class="sw-mixer">${Object.keys(fg.ARMORS).map(fader).join("")}</div>
    <button class="btn pri block sw-go" data-a="swMake"${g.template ? "" : " disabled"}>Make ${g.count}</button>
    ${made.length ? `<div class="sw-ih"><h3 class="sw-sub">New enemies</h3><button class="btn sm" data-a="swSaveAll">Save all</button></div><div class="sw-foes">${made.map(m => `<button class="sw-foe${g.sel === m.id ? " on" : ""}" data-a="swOpen" data-id="${esc(m.id)}"><span class="sw-ct">${esc(m.name)}</span><span class="sub2">CR ${esc(m.cr)} \u00b7 AC ${m.ac} \u00b7 HP ${m.hp}</span></button>`).join("")}</div>` : ""}`;
}

const facts = m => `<span class="sw-big">${esc(m.name)}</span><span class="sub2">CR ${esc(m.cr)} \u00b7 AC ${m.ac} \u00b7 HP ${m.hp}</span>`;
// The Merge panel: the open monster is A, B is chosen here, and the result shows in the middle before it replaces A.
export function mergePanel(app, s, g, mix) {
  const a = p.byId(app, s, g.mx.a), b = p.byId(app, s, g.mx.b);
  const pair = `<div class="sw-pair">${slot("a", "This monster", a ? facts(a) : "", "none", "", false)}${slot("b", "Blend with", b ? facts(b) : "", "monster", "Choose a monster", !!b)}</div>`;
  if (!mix) return pair + p.shelf(app, s);
  const n = p.SECTIONS.reduce((x, [sec]) => x + (mix.all[sec] || []).length, 0);
  const names = [...fuseNames(a.name, b.name).map(x => x.name), a.name];
  const crs = `<label class="field"><span class="lab">CR</span><select class="f" data-dmf="g-mixcr">${CRS.map(c => `<option value="${c}"${String(c) === String(mix.all.cr) ? " selected" : ""}>${c}</option>`).join("")}</select></label>`;
  return `${pair}${p.field("mixname", "Name", mix.all.name, 60)}<div class="sw-chips" role="group" aria-label="Names">${names.map(n => p.chip("swMixName", n, esc(n), mix.all.name === n)).join("")}</div>${crs}<p class="sw-fact">${n - g.mx.off.length} of ${n} entries on</p><button class="btn pri block" data-a="swMixKeep">Merge</button>`;
}
// The name over the result. Each letter carries the side it came from, so it can fly in from there.
function fused(mix) {
  const name = mix.all.name, parts = (fuseNames(mix.a.name, mix.b.name).find(x => x.name === name) || { parts: [[name, ""]] }).parts;
  return `<div class="sw-fuse" role="img" aria-label="${esc(name)}">${parts.map(([text, side]) => [...text].map(c => `<span class="${side}" data-side="${side}" aria-hidden="true">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")).join("")}</div>`;
}
export const mergeBench = (g, mix) => fused(mix) + page(mix.all, g, null, { from: mix.from, off: g.mx.off });
