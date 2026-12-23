import { esc, ICONS } from "../ui.js";
import { listCharacters } from "../store.js";
import { trashList } from "../trash.js";
import { glance, PLUS } from "./home.js";
const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';

export function renderRoster(app) {
  const all = listCharacters(), living = all.filter(c => !c.dead), dead = all.filter(c => c.dead);
  const tab = app.regTab === "dead" && dead.length ? "dead" : "living";
  const seedAvailable = app.seedGandork && !all.some(c => c.id === app.seedGandork.id);
  const rylanAvailable = app.seedRylan && !all.some(c => c.id === app.seedRylan.id);
  const recent = (app.prefs && app.prefs.recent) || {};
  const list = (tab === "dead" ? dead.slice().sort((a, b) => String(b.dead.at || "").localeCompare(String(a.dead.at || "")))
    : living.slice().sort((a, b) => (recent[b.id] || 0) - (recent[a.id] || 0)));
  const acts = (r, isDead) => `<span class="reg-act">
      ${isDead ? "" : `<button class="btn sm" data-a="regEdit" data-id="${esc(r.id)}">Edit</button>`}
      <button class="btn sm" data-a="regPdf" data-id="${esc(r.id)}">PDF</button>
      <button class="btn sm" data-a="regBackup" data-id="${esc(r.id)}">Backup</button>
      ${isDead ? `<button class="btn sm" data-a="reviveAsk" data-id="${esc(r.id)}" data-name="${esc(r.name)}">Revive</button>` : ""}
      <button class="btn sm danger" data-a="regDelete" data-id="${esc(r.id)}">Delete</button></span>`;
  const rows = list.map(r => {
    const g = glance(app, r.id), c = g.c, isDead = tab === "dead", nm = esc(c.name || "Unnamed");
    const sub = [`Level ${c.level || 1}`, c.species, c.class].filter(Boolean).join(" ");
    return `<div class="reg-row ${isDead ? "dead" : ""}" role="row">
      <button class="reg-main" data-a="openChar" data-id="${esc(r.id)}" aria-label="Open ${nm}">
        ${isDead ? `<i class="reg-skull">${ICONS.skull}</i>` : ""}
        <span class="reg-nm">${isDead ? "RIP " : ""}${nm}</span>
        <span class="reg-sub">${esc(sub)}</span>
        <span class="reg-st">${isDead ? esc(r.dead.cause || "Cause unknown") : `HP ${esc(g.hp)}/${esc(g.max)} \u00b7 AC ${esc(g.ac)}`}</span></button>
      ${acts(r, isDead)}</div>`;
  }).join("");
  const seg = dead.length ? `<div class="seg reg-seg" role="group" aria-label="Characters">
      <button data-a="regTab" data-v="living" aria-pressed="${tab === "living"}">Living (${living.length})</button>
      <button data-a="regTab" data-v="dead" aria-pressed="${tab === "dead"}">Dead (${dead.length})</button></div>` : "";
  return `<main class="regscr" aria-label="Manage characters">
    <header class="hh"><button class="ibtn2" data-a="goHome" aria-label="Back">${BACK}</button><h1 class="hh-t">MANAGE</h1><span class="hh-r"><button class="ibtn2" data-a="helpOpen" aria-label="Help">${ICONS.cap}</button><button class="ibtn2" data-a="newChar" aria-label="New character">${PLUS}</button></span></header>
    ${app.needsNewPassword ? `<div class="rs-note"><button class="hwarn" data-a="enterNewPassword">New rules are waiting. Enter the new password.</button></div>` : ""}
    ${seg}
    <div class="reg" role="table">${rows || `<p class="muted reg-empty">${tab === "dead" ? "Nobody has died" : "No characters"}</p>`}</div>
    <div class="rs-foot">
      <button class="btn" data-a="newChar">New character</button>
      <button class="btn" data-a="exportAll">Backup all</button>
      <button class="btn" data-a="importPrompt">Restore backup</button>
      ${trashList().length ? `<button class="btn" data-a="openTrash">Recently deleted (${trashList().length})</button>` : ""}
      <button class="btn" data-a="dmOpen">DM editor</button>
    </div>
    ${seedAvailable || rylanAvailable ? `<div class="rs-foot rs-test"><h2 class="rs-h">Test characters</h2>
      ${seedAvailable ? `<button class="btn" data-a="importGandork">Add Gandork</button>` : ""}
      ${rylanAvailable ? `<button class="btn" data-a="importRylan">Add Rylan</button>` : ""}</div>` : ""}
  </main>`;
}

export function renderUnlock(app) {
  return `<main class="wrap page" style="max-width:460px">
    <div style="text-align:center;margin:56px 0 18px">
      <img src="icons/icon-192.png" alt="" width="72" height="72" style="border-radius:16px">
      <h1 style="font-size:1.4rem;margin-top:14px">The Sheet</h1>
      <p class="muted" style="margin-top:6px">Group password</p>
    </div>
    <form class="panel" data-form="unlock"><div class="panel-body stack">
      <div class="field"><label for="f-pass">Group password</label>
        <input class="f" id="f-pass" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" required></div>
      ${app.unlockError ? `<p class="small" style="color:var(--red)">${esc(app.unlockError)}</p>` : ""}
      <button class="btn pri block" type="submit" ${app.unlocking ? "disabled" : ""}>${app.unlocking ? "Unlocking\u2026" : "Unlock"}</button>
      <p class="sub2">Don't know it? Ask your DM.</p>
    </div></form>
  </main>`;
}
