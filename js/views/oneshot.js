// TEMPORARY: ready-made characters for one game. A card on Home opens a pick screen; each character has a
// guide that names the buttons to tap, and the Play tab gets a Guide button for these characters.
// Everything comes from data/oneshot.json. To remove it for players, set "on": false there. To delete it, drop this
// file, that file and every "oneshot" / "os..." line in app.js, home.js, play.js, modals.js, popupkind.js and styles.css.
// The DM half is `dm` in the same file: a ready-made campaign (js/dmpack.js), opened from Home > Dungeon Master.
// Characters already picked are ordinary saved characters and stay on the device either way. ASCII only.
import { esc, topbar, modalShell, ICONS } from "../ui.js";
import { emblem, emblemFor } from "../emblems.js";
import { getCharacter } from "../store.js";
import { hasPack } from "../dmpack.js";
import { glance } from "./home.js";

export const osOn = app => !!(app.oneshot && app.oneshot.on && Array.isArray(app.oneshot.chars) && app.oneshot.chars.length);
export const osFind = (app, id) => (osOn(app) ? app.oneshot.chars.find(x => x.char && x.char.id === id) : null) || null;

// "[Attack]" in the guide text is a button name.
const line = t => esc(t).replace(/\[([^\]]+)\]/g, '<b class="os-key">$1</b>');
const section = s => `<section class="os-sec"><h3>${esc(s.t)}</h3><${s.n ? "ol" : "ul"}>${s.s.map(x => `<li>${line(x)}</li>`).join("")}</${s.n ? "ol" : "ul"}></section>`;
export function osGuideBody(app, x, open) {
  return `<div class="os-guide">${x.guide.map(section).join("")}
    <details class="os-basics"${open ? " open" : ""}><summary>App basics</summary>${(app.oneshot.basics || []).map(section).join("")}</details></div>`;
}

const badge = c => { const e = emblemFor("class", c.class); return `<span class="os-av" style="--eh:${e.hue}" aria-hidden="true">${emblem("class", c.class)}</span>`; };
const nums = (app, x) => { const g = glance(app, x.char); return `<div class="os-nums"><span><b>${esc(g.max)}</b>HP</span><span><b>${esc(g.ac)}</b>AC</span><span><b>${esc(g.speed)}</b>Speed</span></div>`; };
const kind = c => `Level ${c.level} ${c.class}, ${c.subclass}`;

export function osCard(app) {
  if (!osOn(app)) return "";
  return `<button class="os-home press" data-a="osOpen"><span class="os-hi">${ICONS.star}</span><span class="grow"><b>${esc(app.oneshot.title)}</b><small>${app.oneshot.chars.length} characters to choose from</small></span><i class="os-go" aria-hidden="true">&rsaquo;</i></button>`;
}
export function renderOneshot(app) {
  const x = osFind(app, app.osSel);
  if (x) {
    const c = x.char, have = !!getCharacter(c.id);
    return `${topbar(c.name, kind(c), { back: "osBack" })}
    <main class="wrap page os-page has-stickybar">
      <div class="panel os-top"><div class="panel-body">${badge(c)}<div class="grow"><b class="os-role">${esc(x.role)}</b><p>${esc(x.line)}</p>${nums(app, x)}</div></div></div>
      <p class="os-story">${esc(c.backstory)}</p>
      ${osGuideBody(app, x, true)}
    </main>
    <div class="stickybar"><div class="wrap"><button class="btn pri block" data-a="osPlay" data-id="${esc(c.id)}">${have ? "Open" : "Play"} ${esc(c.name)}</button></div></div>`;
  }
  return `${topbar(app.oneshot.title, "Choose a character", { back: "goHome" })}
    <main class="wrap page os-page"><div class="os-grid">${app.oneshot.chars.map(o => `<button class="os-card press" data-a="osSel" data-id="${esc(o.char.id)}">
      <span class="os-ch">${badge(o.char)}<span class="grow"><b>${esc(o.char.name)}</b><small>${esc(o.role)}</small></span><em>${getCharacter(o.char.id) ? "Yours" : esc(o.ease)}</em></span>
      <span class="os-line">${esc(o.line)}</span>
      <span class="os-good">${o.good.map(g => `<i>${esc(g)}</i>`).join("")}</span>
      ${nums(app, o)}</button>`).join("")}</div></main>`;
}
// The same card on the DM side of Home. It adds the campaign and opens it; after that the campaign is in the list, so the card goes.
export function osDmCard(app) {
  const p = osOn(app) && app.oneshot.dm; if (!p || hasPack(p)) return "";
  return `<button class="os-home press" data-a="osDm"><span class="os-hi">${ICONS.star}</span><span class="grow"><b>${esc(app.oneshot.title)}</b><small>Add the campaign: ${p.encs.length} encounters, ${p.mons.length} stat blocks</small></span><i class="os-go" aria-hidden="true">&rsaquo;</i></button>`;
}
export const osGuideBtn = app => (app.char && osFind(app, app.char.id) ? `<button class="btn sm os-gb" data-a="osGuide">Guide</button>` : "");
export function osGuideModal(app) {
  const x = app.char && osFind(app, app.char.id);
  return modalShell(x ? `${x.char.name}: guide` : "Guide", x ? osGuideBody(app, x) : "", `<button class="btn pri" data-a="closeModal">Done</button>`);
}
