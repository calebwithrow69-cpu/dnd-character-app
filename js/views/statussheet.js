// Phone Status sheet and the status-bar configuration. Everything the compact phone card leaves out lives here. ASCII only.
import { esc, modalShell } from "../ui.js";
import { fmtMod, xpForLevel } from "../rules.js";
import { fxClass } from "../statfx.js";
import { live } from "../duration.js";

const sw = (k, label, on) => `<div class="setrow"><div class="setinfo"><div class="setlabel">${esc(label)}</div></div><button class="switch" role="switch" aria-checked="${on ? "true" : "false"}" aria-label="${esc(label)}" data-a="togglePref" data-k="${k}"><i></i></button></div>`;

export function statusMods(p) {
  return sw("stcompact", "Compact on phones", p.stcompact !== false) + sw("showxp", "XP line", p.showxp !== false) + sw("showquick", "Quick stats", p.showquick !== false);
}

export function renderStatusSheet(app, c, d, sfx) {
  const xp = c.xp || 0, next = c.level >= 20 ? null : xpForLevel(c.level + 1);
  const num = (v, l, a, cls = "") => `<button class="ssnum" ${a}><b class="${cls}">${v}</b><span>${l}</span></button>`;
  const fx = [...(c.conditions || []).map(x => esc(String(x))), ...(c.exhaustion > 0 ? ["Exhaustion " + c.exhaustion] : []), ...live(c.active).map(a => esc(a.name || "Effect"))];
  return modalShell("Status", `<div class="stack ssheet">
    <section><h3 class="sshd">Experience</h3><button class="ssxp" data-a="openLevelMenu"><b>Level ${c.level}</b><span>${next ? `${xp.toLocaleString()} / ${next.toLocaleString()} XP` : "Max level"}</span></button></section>
    <section><h3 class="sshd">Quick stats</h3><div class="ssgrid">${num(fmtMod(d.initiative), "Initiative", 'data-a="rollInit"', fxClass(sfx, "init"))}${num(d.speed, "Speed", 'data-a="openBreakdown"', fxClass(sfx, "speed"))}${num(fmtMod(d.prof), "Proficiency", "disabled")}${num(d.passivePerception, "Passive Perc.", 'data-term="Passive Perception"', fxClass(sfx, "pp"))}</div></section>
    <section><h3 class="sshd">Effects</h3>${fx.length ? `<div class="chips">${fx.map(x => `<span class="chip">${x}</span>`).join("")}</div>` : `<p class="sub2">None active</p>`}<button class="btn sm pri" data-a="openConditions">Add or manage</button></section>
  </div>`, `<button class="btn" data-a="statusCfgOpen">Customize</button><button class="btn pri" data-a="closeModal">Done</button>`);
}

export function renderStatusCfg() {
  return modalShell("Status card", `<div class="stack">${statusMods(window.APP ? APP.prefs : {})}</div>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
}
