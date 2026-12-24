// Home: the last character (tap to open) and floating Characters / Rules / Settings buttons. Fits one screen. ASCII only.
import { tourCard } from "../tour.js";
import { esc, topbar, ICONS, modalShell, sheetRow, sheetShell, sheetFold } from "../ui.js";
import { deriveCharacter } from "../rules.js";
import { listCharacters, getCharacter, normalize, saveFailed } from "../store.js";
import { rulesTab } from "./glossary.js";
import { cuPendingCount } from "./contentupdate.js";
import { safariAtRisk } from "../kv.js";
import * as dm from "../dmmode.js";
import { emblem, emblemFor } from "../emblems.js";
import { osCard, osDmCard } from "./oneshot.js";

const ICON = {
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.5 3.5 0 010 6.5M18 14c2 .6 3.3 2.4 3.6 6"/>',
  dm: '<path d="M3 20V9l4-3 5 3 5-3 4 3v11"/><path d="M12 9v11M7 6v14M17 6v14"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  book: '<path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M8 4v13"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  plan: '<path d="M3 21h5v-5h5v-5h5V7"/><path d="M18 7V2.5l4 1.6-4 1.6"/>',
  manage: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  pen: '<path d="M4 20l1.5-5L16 4.5a2.1 2.1 0 013 3L8.5 18z"/><path d="M14 7l3 3"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  glass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
  die: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 2v20M3 7l9 5 9-5"/>',
  pack: '<path d="M9 7V5.5a3 3 0 016 0V7"/><rect x="5" y="7" width="14" height="14" rx="3.5"/><path d="M5 13h14"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 016 0"/>',
  trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-3.8 3.7-6 7.5-6s6.7 2.2 7.5 6"/>',
  help: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.6V16c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.4M22 9v6"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'
};
const ic = (k, s = 30, col = "currentColor") => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

// The last character the player opened (falls back to the first one on this device).
export function lastCharacter(app) {
  const all = listCharacters().filter(c => !c.dead);
  return all.find(c => c.id === app.prefs.lastChar) || all[0] || null;
}

const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
export const LOGO = '<svg class="hh-logo" viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="9" fill="#5E1621" stroke="#B98A2E" stroke-width="1.5"/><g transform="translate(20 20)" fill="none" stroke="#E3BD68" stroke-width="1.4" stroke-linejoin="round"><path d="M0-13l11 6.5v13L0 13l-11-6.5v-13z"/><path d="M0-5l5 8.5h-10z"/><path d="M0-13V-5M11-6.5L5 3.5M-11-6.5L-5 3.5M0 13V8M11 6.5L5 3.5M-11 6.5L-5 3.5" opacity=".7"/></g></svg>';
export const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

// Facts shown for a character on the home hero and the character cards.
export function glance(app, rawOrId) {
  let raw = null;
  try {
    raw = typeof rawOrId === "string" ? getCharacter(rawOrId) : rawOrId;
    const c = normalize(raw, app.library), d = deriveCharacter(c);
    return { c, hp: c.hp ? c.hp.cur : 0, max: c.hp ? c.hp.max : 0, ac: d.ac, speed: d.speed != null ? d.speed : c.speed, init: d.initiative, prof: Math.ceil((c.level || 1) / 4) + 1 };
  } catch (e) { return { c: raw || {}, hp: 0, max: 0, ac: "-", speed: "-", init: 0, prof: 2 }; }
}

// Characters newest-opened first (prefs.recent holds the last open time per id); the rest keep roster order.
export function recentChars(app) {
  const rec = (app.prefs && app.prefs.recent) || {};
  return listCharacters().filter(c => !c.dead).map((c, i) => ({ c, i, t: Number(rec[c.id]) || 0 })).sort((x, y) => y.t - x.t || x.i - y.i).map(x => x.c);
}
// Dead characters, newest death first (the Graveyard tab on Home).
export function deadChars() { return listCharacters().filter(c => c.dead).sort((a, b) => String(b.dead.at || "").localeCompare(String(a.dead.at || ""))); }
export const lifeTab = app => (app.homeTab === "dead" && deadChars().length ? "dead" : "living");
export const GRID_SEARCH_MIN = 7;
const matches = (q, ...parts) => !q || parts.join(" ").toLowerCase().includes(String(q).toLowerCase());

// The character the detail pane shows on wide screens (the list highlights it).
export const selId = app => { const all = listCharacters().filter(c => !c.dead); return (all.find(c => c.id === app.homeSel) || lastCharacter(app) || {}).id || null; };
const sgn = n => (Number(n) >= 0 ? "+" : "\u2212") + Math.abs(Number(n) || 0);
const lineOf = (c, g) => `${[`Level ${c.level || 1}`, c.species, c.class].filter(Boolean).join(" ")}${g ? `, ${g.hp} / ${g.max} HP` : ""}`;
export function homeGrid(app) {
  const mode = app.prefs.homeMode === "dm" ? "dm" : "player", q = (app.homeQ || "").trim();
  if (mode === "dm") {
    const ix = dm.readIndex(), curCampId = (ix.list.find(x => x.id === ix.active) || ix.list[0] || {}).id, list = ix.list.slice().sort((a, b) => b.at - a.at).map(c => dm.campaignGlance(c)).filter(c => matches(q, c.name));
    return list.map(c => `<button class="hcard camp press${c.id === curCampId ? " sel" : ""}" data-a="homeCampOpen" data-id="${esc(c.id)}" aria-label="${esc(c.name)}">
      <span class="hc-ic">${ic("dm", 26)}</span><span class="hc-b"><b>${esc(c.name)}</b><small>${c.n} ${c.n === 1 ? "character" : "characters"}${c.round ? ` \u00b7 Round ${c.round}` : ""}</small></span></button>`).join("");
  }
  if (lifeTab(app) === "dead") {
    return deadChars().map(c => ({ c, g: glance(app, c.id) })).filter(x => matches(q, x.c.name, x.c.class, x.c.species)).map(({ c }) => `<button class="hcard dead press" data-a="openChar" data-id="${esc(c.id)}" aria-label="RIP ${esc(c.name || "Unnamed")}, ${esc((c.dead && c.dead.cause) || "cause unknown")}">
      <span class="hc-ic">${ICONS.skull}</span><span class="hc-b"><b>RIP ${esc(c.name || "Unnamed")}</b><small>${esc([`Lv ${c.level || 1}`, c.class].filter(Boolean).join(" "))}</small>
      <span class="hc-cause">${esc((c.dead && c.dead.cause) || "Cause unknown")}</span></span></button>`).join("");
  }
  return recentChars(app).map(r => { const g = glance(app, r.id), c = g.c; return { r, g, c }; }).filter(x => matches(q, x.c.name, x.c.class, x.c.species)).map(({ r, g, c }) => {
    const e = emblemFor("class", c.class);
    return `<div class="hrow"><button class="hcard press${selId(app) === r.id ? " sel" : ""}" data-a="homeRow" data-id="${esc(r.id)}" aria-label="${esc(c.name || "Unnamed")}" aria-pressed="${selId(app) === r.id}">
      <span class="hc-ic" style="--eh:${e.hue}">${emblem("class", c.class)}</span><span class="hc-b"><b>${esc(c.name || "Unnamed")}</b><small>${esc(lineOf(c, g))}</small></span></button>
      <button class="hmore" data-a="homeMenu" data-id="${esc(r.id)}" aria-label="Actions for ${esc(c.name || "Unnamed")}">${ic("more", 22)}</button></div>`;
  }).join("");
}

const HM_TABS = [["play", "Play", "play"], ["plan", "Plan", "plan"], ["manage", "Manage", "manage"]];
// One row of the action card: icon, title, one-line state, one button.
const hmRow = (ico, title, sub, label, attrs, cls = "") => `<div class="hm-row"><span class="hm-ri">${ic(ico, 22)}</span><span class="hm-rt"><b>${title}</b><small>${sub}</small></span><button class="btn pri sm${cls}" ${attrs}>${label}</button></div>`;
const HM_ROWS = {
  play: id => [["play", "Open character sheet", "Pick up where you left off", "Open", `data-a="homeDo" data-do="open" data-id="${id}"`]],
  plan: id => [["plan", "Build planner", "Levels ahead", "Plan", `data-a="homeDo" data-do="plan" data-id="${id}"`], ["pack", "Loadouts", "Saved gear sets", "Open", `data-a="homeDo" data-do="loadouts" data-id="${id}"`], ["bag", "Shop", "Gear and supplies", "Shop", `data-a="homeDo" data-do="shop" data-id="${id}"`]],
  manage: id => [["pen", "Edit character", "Name, scores, details", "Edit", `data-a="homeDo" data-do="edit" data-id="${id}"`], ["notes", "Character PDF", "Official 2024 sheet", "PDF", `data-a="homeDo" data-do="pdf" data-id="${id}"`], ["save", "Back up", "One character file", "Back up", `data-a="homeDo" data-do="backup" data-id="${id}"`], ["trash", "Delete", "Asks before removing", "Delete", `data-a="homeDo" data-do="delete" data-id="${id}"`, " danger"]]
};

// The Library navigation: one markup for Home and for the rail beside Glossary, Notes and Rulesets (no shift between them).
export function libNav(app, active) {
  const isDm = app.prefs.homeMode === "dm", n = isDm ? dm.readIndex().list.length : listCharacters().filter(c => !c.dead).length;
  const item = (ico, label, attrs, extra = "", on = false, dis = false) => `<button class="hm-ni press${on ? " on" : ""}${dis ? " dis" : ""}" ${attrs}${on ? ' aria-current="page"' : ""}${dis ? " disabled" : ""}>${ic(ico, 20)}<span>${label}</span>${extra}</button>`;
  return `<nav class="hparts hm-nav" aria-label="Library">
    ${item(isDm ? "dm" : "user", isDm ? "Campaigns" : "Characters", 'data-a="libGo" data-v="home"', `<em>${n}</em>`, active === "home")}
    ${item("dm", "Campaign", "", '<i class="hm-new">Soon</i>', false, true)}
    ${item("book", "Glossary", 'data-a="libGo" data-v="rules"', "", active === "rules")}
    ${item("notes", "Notes", 'data-a="libGo" data-v="notes"', "", active === "notes")}
    ${item("sliders", "Rulesets", 'data-a="rsOpen"', "", active === "rulesets")}
  </nav>`;
}
// The rail on wide screens beside Glossary, Notes, Rulesets and Manage while no character is open.
export const LIB_SIDE = ["roster", "rules", "notes", "rulesets"];
export const libSideOn = app => !app.char && LIB_SIDE.includes(app.screen);
export function libSide(app) {
  const a = { roster: "home", rules: "rules", notes: "notes", rulesets: "rulesets" }[app.screen];
  return `<aside class="hm-side libside" aria-label="Library"><div class="hm-lab">Library</div>${libNav(app, a)}</aside>`;
}

export function renderHome(app) {
  const mode = app.prefs.homeMode === "dm" ? "dm" : "player", last = lastCharacter(app), n = listCharacters().filter(c => !c.dead).length;
  const sel = mode === "player" ? (listCharacters().find(x => x.id === selId(app)) || last) : null;
  let hero, panel = "";
  if (mode === "dm") {
    const ix = dm.readIndex(), cur = ix.list.find(x => x.id === ix.active) || ix.list[0], g = dm.campaignGlance(cur);
    hero = `<section class="hm-hero dmh"><span class="hm-av">${ic("dm", 30)}</span><div class="hm-ht"><span class="k">LAST RUN</span><h2>${esc(cur.name)}</h2><span class="s">${g.n} ${g.n === 1 ? "character" : "characters"}${g.round ? ` \u00b7 Round ${g.round}` : ""}</span></div>
      <button class="hm-go" id="home-book" data-a="homeCampContinue" aria-label="Continue ${esc(cur.name)}">${ic("play", 14)}<span>Continue</span></button></section>`;
    panel = `<div class="hm-card"><div class="hm-rows">${hmRow("play", "Continue campaign", esc(cur.name), "Open", 'data-a="homeCampContinue"')}${hmRow("dm", "New campaign", "Separate party and fights", "New", 'data-a="homeCampNew"')}</div></div>`;
  } else if (sel) {
    const isLast = last && sel.id === last.id, g = glance(app, sel.id), c = g.c, e = emblemFor("class", c.class);
    const line = [`Level ${c.level || 1}`, c.species, c.class].filter(Boolean).join(" ");
    hero = `<section class="hm-hero"><span class="hm-av" style="--eh:${e.hue}">${emblem("class", c.class)}</span><div class="hm-ht"><span class="k">${isLast ? "LAST PLAYED" : "SELECTED"}</span><h2>${esc(c.name || "Unnamed")}</h2><span class="s">${esc(line)}${c.subclass ? ", " + esc(c.subclass) : ""}</span></div>
      <button class="hm-go" id="home-book" ${isLast ? 'data-a="homeContinue"' : `data-a="openChar" data-id="${esc(sel.id)}"`} aria-label="Continue as ${esc(c.name || "character")}">${ic("play", 14)}<span>Continue</span></button>
      <div class="hm-stats"><div><b>${esc(g.hp)}/${esc(g.max)}</b><small>HP</small></div><div><b>${esc(g.ac)}</b><small>AC</small></div><div><b>${esc(g.speed)}</b><small>SPEED</small></div><div><b>${sgn(g.init)}</b><small>INIT</small></div><div><b>+${g.prof}</b><small>PROF</small></div></div></section>`;
    const tab = HM_ROWS[app.hmTab] ? app.hmTab : "play";
    panel = `<div class="hm-card"><div class="hm-tabs" role="tablist" aria-label="Character actions">${HM_TABS.map(([id, label, ico]) => `<button role="tab" data-a="hmTab" data-v="${id}" aria-selected="${tab === id}">${ic(ico, 18)}<span>${label}</span></button>`).join("")}</div>
      <div class="hm-rows" role="tabpanel">${HM_ROWS[tab](esc(sel.id)).map(r => hmRow(...r)).join("")}</div></div>`;
  } else {
    hero = `<section class="hm-hero"><span class="hm-av">${ic("user", 30)}</span><div class="hm-ht"><span class="k">START</span><h2>${listCharacters().length ? "Make a new character" : "Make your first character"}</h2></div>
      <button class="hm-go" id="home-book" data-a="newCharHome">${ic("arrow", 14)}<span>New character</span></button></section>`;
  }
  const firstRun = mode === "player" && !listCharacters().length && !deadChars().length;
  const restore = firstRun ? `<button class="hpart press hrestore" data-a="restoreGuide"><span class="hp-ic">${ic("download", 28)}</span><span class="hp-b"><b>Restore a backup</b><small>Characters, notes and campaigns from a saved file</small></span></button>` : "";
  const nDead = deadChars().length, tab = lifeTab(app);
  const bk = app.prefs && app.prefs.lastBackup, days = bk ? Math.floor((Date.now() - bk) / 864e5) : null;
  const alerts = [storageBanner(app), cuPendingCount(app) && !navigator.webdriver ? `<button class="hwarn" data-a="openUpdate">${cuPendingCount(app)} rule changes</button>` : "", app.needsNewPassword ? `<button class="hwarn" data-a="enterNewPassword">New rules waiting. Enter the new password.</button>` : ""].filter(Boolean); // copy-ok
  const nAl = alerts.length, alOpen = !!app.homeAl;
  const nav = (ico, label, attrs, extra = "", on = false) => `<button class="hm-ni press${on ? " on" : ""}" ${attrs}${on ? ' aria-current="page"' : ""}>${ic(ico, 20)}<span>${label}</span>${extra}</button>`;
  return `<main class="home hm" aria-label="Home">
    <header class="hm-top"><span class="hh-brand"><h1 class="hh-t">THE SHEET</h1></span>
      <div class="seg hmode hm-mode" role="group" aria-label="Mode"><button data-a="homeMode" data-v="player" aria-pressed="${mode === "player"}">${ic("pen", 16)}<span>Player</span></button><button data-a="homeMode" data-v="dm" aria-pressed="${mode === "dm"}">${ic("eye", 16)}<span class="hm-long">Dungeon Master</span><span class="hm-short">DM</span></button></div>
      <span class="hm-acts"><button class="hm-tb" data-a="helpOpen" aria-label="Help">${ic("help", 20)}<span>Help</span></button><button class="hm-tb" data-a="openSettings" aria-label="Settings">${ic("gear", 20)}<span>Settings</span></button></span></header>
    <div class="hm-body">
      ${tourCard("home")}
      <aside class="hm-side" aria-label="Library">
        <div class="hm-lab">Library</div>
        ${libNav(app, "home")}
        <div class="hm-low">
          ${nAl ? `<div class="hc-alerts${alOpen || nAl === 1 ? " open" : ""}"><div class="hc-alh"><b>Needs attention</b><em>${nAl}</em></div>${nAl > 1 ? `<button class="hc-alsum" data-a="homeAlerts" aria-expanded="${alOpen}">${nAl} need attention</button>` : ""}<div class="hc-alb">${alerts.join("")}</div></div>` : ""}
          <div class="hbk"><span>${bk ? `Backup ${days === 0 ? "today" : days + (days === 1 ? " day ago" : " days ago")}` : "No backup yet"}</span><button class="btn sm" data-a="exportAll">Back up</button></div>
          <p class="devnote" role="note">Under development. Expect issues.</p>
        </div>
      </aside>
      <section class="hsec hm-list" aria-label="${mode === "dm" ? "Campaigns" : "Characters"}">
        ${mode === "player" ? osCard(app) : osDmCard(app)}
        <div class="hm-lh${(mode === "dm" ? dm.readIndex().list.length : n) < GRID_SEARCH_MIN && !(app.homeQ || "").trim() ? " nosearch" : ""}"><h2 class="hm-ltitle">${mode === "dm" ? "Campaigns" : "Characters"}</h2><input class="f hsearch" id="home-q" data-query="homeq" type="search" placeholder="${mode === "dm" ? "Search campaigns" : "Search characters"}" aria-label="${mode === "dm" ? "Search campaigns" : "Search characters"}" value="${esc(app.homeQ || "")}" autocomplete="off">
          <button class="btn pri sm hm-new-b" ${mode === "dm" ? 'data-a="homeCampNew"' : 'data-a="newCharHome"'}>${ic("plus", 16)}<span>New</span></button></div>
        ${mode === "player" && nDead ? `<div class="seg hlife" role="group" aria-label="Characters"><button data-a="homeLife" data-v="living" aria-pressed="${tab === "living"}">Living <em>${n}</em></button><button data-a="homeLife" data-v="dead" aria-pressed="${tab === "dead"}">Fallen <em>${nDead}</em></button></div>` : ""}
        <div class="hgrid" id="home-grid"${(app.homeQ || "").trim() ? " data-q=\"1\"" : ""}>${homeGrid(app)}</div>
        ${mode === "player" && !firstRun ? `<button class="hm-imp press" data-a="importPrompt">${ic("save", 18)}<span>Import character or backup</span></button>` : ""}
      </section>
      <div class="hm-main hc-detail">${hero}${restore}${panel}</div>
    </div>
  </main>`;
}

export function renderRulesPage(app) {
  return `${topbar("Glossary", app.campaign?.name || "", app.char ? { back: "navBack", backLabel: "Character" } : { back: "goHome" })}
    <main class="wrap page wide">${rulesTab(app)}</main>`;
}

// Data-loss warnings for players who have characters: Safari without the install, and no recent backup.
const BACKUP_DAYS = 14;
export function storageBanner(app, { now = Date.now(), nav = navigator } = {}) {
  if (typeof window !== "undefined" && window.__memStore) return `<div class="hwarn" role="status">Storage is blocked. Nothing will be saved.</div>`;
  if (saveFailed()) return `<button class="hwarn" data-a="exportAll">Storage full. Export now</button>`;
  if (nav.webdriver || !listCharacters().some(c => !c.dead)) return "";
  const standalone = !!(nav.standalone || (typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches));
  if (safariAtRisk(nav, standalone)) return `<button class="hwarn" data-a="openStorageInfo">Safari erases data. Details</button>`;
  const last = app.prefs && app.prefs.lastBackup;
  const days = app.prefs && app.prefs.backupDays != null ? parseInt(app.prefs.backupDays, 10) : BACKUP_DAYS;
  if (days === 0) return "";
  if (!last || now - last > (days || BACKUP_DAYS) * 864e5) return `<button class="hwarn" data-a="exportAll">${last ? `Last backup ${Math.floor((now - last) / 864e5)} days ago. Back up now.` : "No backup yet. Back up now."}</button>`;
  return "";
}

// Per-character action sheet (the dots beside a character): same shape as every More sheet: top three, then folded Plan and Manage.
export function renderHomeMenu(app, m) {
  const raw = getCharacter(m.id);
  if (!raw) return modalShell("Character", "", `<button class="btn" data-a="closeModal">Done</button>`);
  const id = esc(m.id), row = (icon, label, w, cls = "") => sheetRow(label, "homeDo", { icon: ic(icon, 20), attrs: `data-do="${w}" data-id="${id}"`, cls });
  const body = row("play", "Open sheet", "open") + row("glass", "Rest", "rest") + row("die", "Roll dice", "dice")
    + sheetFold("Plan", row("plan", "Build planner", "plan") + row("pack", "Loadouts", "loadouts") + row("bag", "Shop", "shop"))
    + sheetFold("Manage", row("pen", "Edit character", "edit") + row("notes", "Character PDF", "pdf") + row("save", "Back up", "backup") + row("trash", "Delete", "delete", "danger"));
  return sheetShell(raw.name || "Unnamed", body);
}
// More on Home: Back up, Import, Settings on top; Rulesets and Help folded.
export function renderHomeMore(app) {
  const bk = app.prefs && app.prefs.lastBackup, days = bk ? Math.floor((Date.now() - bk) / 864e5) : null;
  const when = bk ? (days <= 0 ? "today" : days + (days === 1 ? " day ago" : " days ago")) : "never";
  const row = (icon, label, a, sub = "") => sheetRow(label, "moreGo", { icon: ic(icon, 20), sub, attrs: `data-go="${a}"` });
  return sheetShell("More", row("save", "Back up everything", "exportAll", "Last backup: " + when) + row("download", "Import character or backup", "importPrompt") + row("gear", "Settings", "openSettings")
    + sheetFold("Library", row("sliders", "Rulesets", "rsOpen") + row("help", "Help", "helpOpen")));
}

// One bottom bar for every top-level screen below 900px. The app draws it (syncLibBar in app.js), so a screen cannot forget it.
export const LIB_SCREENS = ["home", "roster", "rules", "notes", "rulesets"];
const LIB_ACTIVE = { home: "home", roster: "home", rules: "rules", notes: "notes", rulesets: "more" };
export function libBarOn(app) {
  if (!LIB_SCREENS.includes(app.screen)) return false;
  if (app.screen === "notes" && app.nb && app.nb.edit) return false; // writing a note owns the bottom of the screen
  return true;
}
// Reuses the sheet's nav.tabs markup and CSS so the bottom bar looks and sits identically whether a
// character is open (sheet) or not (Home, Notes, Glossary) - no shift when you switch.
export function libBar(app) {
  const on = LIB_ACTIVE[app.screen], dm = app.prefs.homeMode === "dm", inChar = !!app.char;
  const tab = (id, ico, label) => `<button data-a="libGo" data-v="${id}"${on === id ? ' aria-current="page"' : ""}>${ic(ico, 24)}<span>${label}</span></button>`;
  const first = inChar ? tab("char", "user", "Character") : tab("home", "user", dm ? "Campaigns" : "Characters");
  return `<nav class="tabs libbar" aria-label="Main"><div class="in" style="grid-template-columns:repeat(4,1fr)">${first}${tab("notes", "notes", "Notes")}${tab("rules", "book", "Glossary")}${tab("more", "more", "More")}</div></nav>`;
}
