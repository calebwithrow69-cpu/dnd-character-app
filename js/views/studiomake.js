// Studio modes Make (new enemies from a species, a role and an armor mix) and Merge (one monster from two). ASCII only.
import { esc, ICONS } from "../ui.js";
import * as fg from "../foegen.js";
import * as p from "./studioparts.js";
import { page } from "./studiobench.js";

const ROLE_ICON = { warrior: "sword", brute: "tool", skirmisher: "bolt", archer: "bow", defender: "shield", leader: "flag", caster: "spell" };
const slot = (id, label, inner, drop, v, clear) => `<div class="sw-slot${inner ? " full" : ""} ${id}" data-drop="${drop}" data-slot="${id}"><button class="sw-slotb" data-a="swSlot" data-v="${id}"><span class="sw-tag">${label}</span>${inner || `<span class="sw-hole">${v}</span>`}</button>${clear ? `<button class="iconbtn" data-a="swMixClear" data-v="${id}" aria-label="Clear ${label}">${ICONS.close}</button>` : ""}</div>`;

export function makeBench(app, s, g) {
  p.speciesFor(app, g);
  const total = Object.values(g.armor).reduce((n, v) => n + (v || 0), 0);
  const fader = a => { const v = g.armor[a] || 0, pc = total ? Math.round(100 * v / total) : 0; return `<div class="sw-ch${v ? " in" : ""}"><b class="sw-pc">${pc ? pc + "%" : "-"}</b><div class="sw-fader" data-fader="${a}" role="slider" tabindex="0" aria-label="${a}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" style="--v:${v / 100}"><i></i></div><span>${a}</span></div>`; };
  return `<div class="sw-make"><section class="sw-bay"><h2>Species and role</h2>${slot("species", "Species", `<span class="sw-big">${esc(g.template)}</span>`, "species", "")}<div class="sw-roles" role="group" aria-label="Role">${Object.entries(fg.ROLES).map(([k, r]) => `<button class="sw-role" data-a="swRole" data-v="${k}" aria-pressed="${g.role === k}">${ICONS[ROLE_ICON[k]] || ICONS.char}<span>${r.label}</span></button>`).join("")}</div>
      ${g.role === "caster" ? `<div class="sw-chips" role="group" aria-label="Spell type">${fg.THEMES.map(([k, l]) => p.chip("swTheme", k, l, g.theme === k)).join("")}</div>` : ""}</section>
    <section class="sw-bay"><h2>Armor mix</h2><div class="sw-mixer">${Object.keys(fg.ARMORS).map(fader).join("")}</div></section>
    ${g.out.length ? `<section class="sw-bay"><div class="sw-ih"><h2>New enemies</h2><button class="btn sm pri" data-a="swSaveAll">Save all</button></div><div class="sw-foes">${g.out.map(m => `<button class="sw-foe" data-a="swOpen" data-id="${esc(m.id)}"><span class="sw-ct">${esc(m.name)}</span><span class="sub2">CR ${esc(m.cr)} \u00b7 AC ${m.ac} \u00b7 HP ${m.hp}</span><span class="sub2">${esc(m.acNote || "No armor")}</span></button>`).join("")}</div></section>` : ""}</div>`;
}
export function makePanel(app, g) {
  return `<div class="sw-ih"><h2>Batch</h2></div><div class="sw-dials">${p.dial("count", "Quantity", g.count, 1, 12)}</div>${p.field("title", "Name", g.title, 50)}
    <div class="sw-chips"><button class="chip chipbtn" data-a="swNames" aria-pressed="${g.randomNames}">Use random names</button><button class="chip chipbtn" data-a="swBalance" aria-pressed="${g.balance}">Balance HP to CR</button></div>
    <button class="btn pri block" data-a="swMake"${g.template ? "" : " disabled"}>Make ${g.count}</button>`;
}
export function makeTrack(g) {
  const t = fg.TABLE[Math.max(0, fg.GEN_CRS.indexOf(String(g.cr)))];
  return p.track("make", g.cr, p.read("HP", t[2]) + p.read("AC", t[1]) + p.read("Attack", t[3]) + p.read("Damage", t[4]));
}

const facts = m => `<span class="sw-big">${esc(m.name)}</span><span class="sub2">CR ${esc(m.cr)} \u00b7 AC ${m.ac} \u00b7 HP ${m.hp}</span>`;
export function mergeBench(app, s, g, mix) {
  const a = p.byId(app, s, g.mx.a), b = p.byId(app, s, g.mx.b);
  return `<div class="sw-merge"><div class="sw-pair">${slot("a", "A", a ? facts(a) : "", "monster", "Drop a monster", !!a)}<button class="iconbtn" data-a="swMixSwap" aria-label="Swap A and B"${a && b ? "" : " disabled"}>${ICONS.swap}</button>${slot("b", "B", b ? facts(b) : "", "monster", "Drop a monster", !!b)}</div>
    ${mix ? page(mix.all, g, null, { from: mix.from, off: g.mx.off }) : ""}</div>`;
}
export function mergePanel(g, mix) {
  if (!mix) return `<div class="sw-ih"><h2>Merge</h2></div><p class="sub2">Two monsters needed.</p>`;
  const n = p.SECTIONS.reduce((x, [sec]) => x + (mix.all[sec] || []).length, 0);
  return `<div class="sw-ih"><h2>Merge</h2></div>${p.field("mixname", "Name", mix.all.name, 60)}<p class="sw-fact">${n - g.mx.off.length} of ${n} entries on</p>
    <button class="btn pri block" data-a="swMixKeep">Create</button>`;
}
export const mergeTrack = (g, mix) => p.track("merge", mix ? mix.all.cr : "-", mix ? p.reads(mix.all) : "", mix ? [[mix.a.cr, "A", "a"], [mix.b.cr, "B", "b"]] : []);
