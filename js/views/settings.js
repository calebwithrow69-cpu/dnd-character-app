// Settings and changelog screens. Plain markup; actions live in app.js.
// ASCII only in this file.
import { esc, modalShell, sheetRow, ICONS } from "../ui.js";
import { updatesOf } from "../contentupdate.js";
import { installCard } from "../install.js";
import { rewardEarned } from "../tour.js";
import { storageReport } from "../storagerisk.js";
import { VERSION, STAGE, TESTERS, CHANGELOG } from "../changelog.js";
import { hintsLeft, hintsOn, hintsSeenCount } from "../hints.js";
import * as U from "../unlocks.js";

const HAS_VIBRATE = typeof navigator !== "undefined" && "vibrate" in navigator;
const HAS_WAKE = typeof navigator !== "undefined" && "wakeLock" in navigator;

function sw(k, label, hint, on, extra = {}) {
  const dis = extra.disabled;
  return `<div class="setrow" data-s="${esc((label + " " + (hint || "") + " " + (extra.kw || "")).toLowerCase())}">
    <div class="setinfo"><div class="setlabel">${esc(label)}</div>${hint ? `<div class="sethint">${esc(hint)}</div>` : ""}</div>
    <button class="switch" role="switch" aria-checked="${on ? "true" : "false"}" aria-label="${esc(label)}" data-a="togglePref" data-k="${k}" ${dis ? "disabled" : ""}><i></i></button>
  </div>`;
}

function choice(k, label, hint, options, cur, extra = {}) {
  return `<div class="setrow col" data-s="${esc((label + " " + (hint || "") + " " + (extra.kw || "")).toLowerCase())}">
    <div class="setinfo"><div class="setlabel">${esc(label)}</div>${hint ? `<div class="sethint">${esc(hint)}</div>` : ""}</div>
    <div class="seg">${options.map(([v, l]) => `<button data-a="setPrefV" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${esc(l)}</button>`).join("")}</div>
  </div>`;
}


// A choice row where some options are earned: a locked one shows the note level it needs.
function earned(k, kind, label, hint, cur, level, extra = {}) {
  const free = U.FREE[kind].filter(([v]) => !(kind === "accent" && v === "silver")).map(([v, l]) => ({ v, l, lv: 0 }));
  const silver = kind === "accent" && rewardEarned() ? [{ v: "silver", l: "Silver", lv: 0 }] : [];
  const won = U.UNLOCKS.filter(u => u.kind === kind).map(u => ({ v: u.id, l: u.name, lv: u.lv, sw: u.sw }));
  const dot = o => o.sw ? `<i class="sw" style="background:${o.sw}"></i>` : "";
  const btn = o => o.lv > level
    ? `<button class="locked" data-a="lockedTap" data-lv="${o.lv}" data-n="${esc(o.l)}" aria-label="${esc(o.l)}, unlocks at note level ${o.lv}">${dot(o)}${esc(o.l)}<small>Lv ${o.lv}</small></button>`
    : `<button data-a="setPrefV" data-k="${k}" data-v="${o.v}" aria-pressed="${cur === o.v}">${dot(o)}${esc(o.l)}</button>`;
  return `<div class="setrow col" data-s="${esc((label + " " + (hint || "") + " " + (extra.kw || "")).toLowerCase())}">
    <div class="setinfo"><div class="setlabel">${esc(label)}</div>${hint ? `<div class="sethint">${esc(hint)}</div>` : ""}</div>
    <div class="seg wrapseg">${free.concat(silver, won).map(btn).join("")}</div></div>`;
}

function section(id, title, body, cur, resettable) {
  const reset = resettable ? `<div class="setrow col" data-s="reset defaults ${esc(title.toLowerCase())}"><button class="btn sm" data-a="resetSection" data-sec="${id}">Reset section</button></div>` : "";
  return `<section class="setsec${id === cur ? " on" : ""}" data-sec="${id}" aria-label="${esc(title)}"><h2 class="setttl">${esc(title)}</h2><div class="setbody">${body}${reset}</div></section>`;
}

const GROUPS = [
  ["Look", [["appearance", "Appearance", "eye"], ["custom", "Customization", "star"]]],
  ["Play", [["sheet", "Character sheet", "char"], ["play", "Play", "dice"], ["anim", "Animations", "bolt"], ["feel", "Sound and vibration", "speech"]]],
  ["App", [["data", "Data and backups", "download"], ["about", "App and help", "info"], ["experimental", "Experimental", "flask"], ["danger", "Reset and repair", "power"]]]
];

function daysAgo(ts) {
  if (!ts) return "never";
  const d = Math.floor((Date.now() - ts) / 86400000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : d + " days ago";
}

const APP_SEL = app => app.setSel || "appearance";

export function settingsBody(app) {
  const p = app.prefs || {};
  const L = app.library;
  const theme = p.theme || "auto", size = p.size || "normal";
  const sfxOn = (p.sfx || "on") !== "off";
  const vol = p.vol == null ? 70 : p.vol;
  
  const appearance =
    choice("theme", "Mode", "Auto follows your device.", [["auto", "Auto"], ["dark", "Dark Tome"], ["light", "Parchment"]], theme, { kw: "dark light mode" }) +
    choice("size", "Text size", "", [["small", "Small"], ["normal", "Normal"], ["large", "Large"], ["xl", "Extra large"]], size, { kw: "font zoom" }) +
    choice("corners", "Corners", "", [["sharp", "Sharp"], ["soft", "Soft"], ["round", "Round"]], p.corners || "soft", { kw: "radius shape panels" }) +
    choice("density", "Spacing", "", [["compact", "Compact"], ["normal", "Normal"], ["roomy", "Roomy"]], p.density || "normal", { kw: "density compact padding gap" });


  const nlv = U.noteLevel(localStorage), nxt = U.nextUnlock(nlv);
  const custom = `<div class="cu-lv"><b>Note level ${nlv} of 22</b><span>${nxt ? `Level ${nxt.lv} unlocks ${esc(nxt.items.map(i => i.name).join(", "))}` : "Everything unlocked"}. ${U.ownedCount(nlv)} of ${U.UNLOCKS.length} earned.</span><button class="btn sm" data-a="goNotes">Open notes</button></div>` +
    earned("accent", "accent", "Accent color", "Buttons, highlights and tabs.", U.safe("accent", p.accent || "blue", nlv, "blue"), nlv, { kw: "color colour highlight" }) +
    earned("font", "font", "Font", "Uses fonts already on your device.", U.safe("font", p.font || "tome", nlv, "tome"), nlv, { kw: "text style typeface dyslexia readable" }) +
    earned("skin", "skin", "Theme", "A full palette. Overrides Auto, Dark Tome and Parchment.", U.safe("skin", p.skin || "none", nlv, "none"), nlv, { kw: "palette colors skin dark light" }) +
    earned("bg", "bg", "Sheet background", "The page behind the panels.", U.safe("bg", p.bg || "none", nlv, "none"), nlv, { kw: "wallpaper pattern texture" }) +
    earned("frame", "other", "Frames", "", U.safe("other", p.frame || "none", nlv, "none"), nlv, { kw: "border gold gilded other" });

  const feel =
    choice("sfx", "Sounds", "Events: rolls, hits, healing, death saves, level-ups.", [["on", "All"], ["events", "Events only"], ["off", "Off"]], p.sfx || "on", { kw: "sound audio button tap click mute dice" }) +
    `<div class="setrow col" data-s="volume loud quiet sound">
      <div class="setinfo"><div class="setlabel">Volume</div><div class="sethint">${vol}%</div></div>
      <div class="volrow"><input type="range" min="0" max="100" step="5" value="${vol}" data-pref-range="vol" aria-label="Sound volume" ${sfxOn ? "" : "disabled"}>
      <button class="btn sm" data-a="testSound" ${sfxOn ? "" : "disabled"}>Test</button></div>
    </div>` +
    sw("haptics", "Vibration", HAS_VIBRATE ? "Taps, rolls and hits." : "Not supported on this device.", p.haptics !== "off" && HAS_VIBRATE, { disabled: !HAS_VIBRATE, kw: "buzz haptic" });

  const sheet =
    choice("startTab", "Open characters on", "Which tab shows first.", [["stats", "Character"], ["rules", "Glossary"]], p.startTab || "stats", { kw: "default start tab" }) +
    choice("width", "Laptop width", "Standard or full window.", [["standard", "Standard"], ["wide", "Wide"]], p.width || "standard", { kw: "wide layout desktop screen" }) +
    sw("swipetabs", "Swipe between tabs", "Phone: swipe the sheet left or right.", p.swipetabs !== false, { kw: "gesture sub tabs phone horizontal" }) +
    `<div class="setrow" data-s="quick menu tools button shortcuts"><div class="setinfo"><div class="setlabel">Quick tools</div><div class="sethint">Shortcuts on the Quick tools button.</div></div><button class="btn sm" data-a="quickEditOpen">Edit</button></div>` +
    `<h3 class="setgroup">Status card</h3>` +
    sw("stcompact", "Compact on phones", "Level, AC and HP stay. The rest opens from Status.", p.stcompact !== false, { kw: "status bar card phone compact header" }) +
    sw("showxp", "XP line", "Experience and the next level.", p.showxp !== false, { kw: "experience points level" }) +
    sw("showquick", "Quick stats", "Initiative, speed, proficiency, passive perception.", p.showquick !== false, { kw: "initiative speed passive perception numbers header" });

  const play =
    sw("turns", "Turn tracker", "Action, Bonus Action, Reaction pips.", p.turns !== false, { kw: "combat round action reaction" }) +
    sw("rollquick", "Quick roll", "Attack and damage in one tap.", p.rollquick === "on", { kw: "fast skip wait one tap attack damage dice" }) +
    sw("concprompt", "Concentration prompts", "Asks for the Constitution save when you are hit.", !!p.concprompt, { kw: "concentration save" }) +
    sw("keys", "Keyboard shortcuts", "Laptop Play tab: / J K Enter N 1 2 3, with a shortcut bar.", p.keys !== false, { kw: "keyboard keys hotkeys shortcuts buttons controls" }) +
    sw("wake", "Keep screen awake", HAS_WAKE ? "Screen stays on while the app is open." : "Not supported on this device.", !!p.wake && HAS_WAKE, { disabled: !HAS_WAKE, kw: "sleep screen on" });

  const anim =
    choice("motion", "Motion", "Auto follows your device's reduce-motion setting.", [["auto", "Auto"], ["reduced", "Reduced"]], p.motion || "auto", { kw: "motion reduce animation" }) +
    choice("rollfx", "Roll animation", "Dice and damage effects.", [["full", "Full"], ["crits", "Crits only"], ["off", "Off"]], p.rollfx || "full", { kw: "dice animation effects natural 20 natural 1 reduce motion damage particles" }) +
    sw("fxhp", "Hit point bar effects", "Hits, heals and the low-health pulse on the bar.", p.fxhp !== false, { kw: "animation hit heal hp bar particles shake" }) +
    sw("fxdeath", "Death save animation", "Dice tumble, slots and the final fall.", p.fxdeath !== false, { kw: "animation death saves dying veil" }) +
    sw("fxlevel", "Level-up celebration", "Confetti and fanfare when XP reaches a new level.", p.fxlevel !== false, { kw: "animation level up confetti xp" }) +
    sw("fxnote", "Note save animation", "Letters fly to the level bar.", p.fxnote !== false, { kw: "animation notes save letters" }) +
    sw("vignette", "Red edge glow at low HP", "Screen edges pulse red when nearly down.", p.vignette !== false, { kw: "vignette danger" }) +
    sw("cxfx", "Character creation effects", "Particles behind the creation screens.", p.cxfx !== false, { kw: "creation effects particles animation reduce motion" });

  const access =
    sw("contrast", "High contrast", "Brighter text and stronger borders.", p.contrast === "high", { kw: "contrast" }) +
    sw("bigtap", "Bigger buttons", "Larger tap targets for thumbs.", !!p.bigtap, { kw: "tap target large" });

  const sr = storageReport(app);
  const data =
    `<div class="setrow col" data-s="backup export save characters restore import">
      <div class="setinfo"><div class="setlabel">Backups</div><div class="sethint">Characters live only on this device. Last backup: ${esc(daysAgo(p.lastBackup))}.</div></div>
      <button class="btn block" data-a="exportAll">Export all</button>
      <button class="btn block" data-a="importPrompt">Restore backup</button>
    </div>` +
    `<div class="setrow col" data-s="storage risk device safe fragile persist lost erase explain">
      <div class="setinfo"><div class="setlabel">Storage <span class="tag risk-tag risk-${esc(sr.level)}">${esc(sr.label)}</span></div><div class="sethint">${esc(sr.line)}. ${esc(sr.short)}</div></div>
      <button class="btn block" data-a="openStorageInfo">Storage details</button>
    </div>` +
    choice("backupDays", "Backup reminder", "Banner on Home when a backup is overdue.", [["7", "7 days"], ["14", "14 days"], ["30", "30 days"], ["0", "Off"]], String(p.backupDays != null ? p.backupDays : 14), { kw: "backup banner warning" }) +
    `<div class="setrow col" data-s="settings export import copy transfer device">
      <div class="setinfo"><div class="setlabel">Settings file</div><div class="sethint">Move your settings to another device.</div></div>
      <button class="btn block" data-a="exportPrefs">Export settings</button>
      <button class="btn block" data-a="importPrefs">Import settings</button>
    </div>`;

  const danger =
    `<div class="setrow col" data-s="reset defaults settings">
      <div class="setinfo"><div class="setlabel">Reset settings</div><div class="sethint">Puts every setting above back to its default. Characters are not touched.</div></div>
      <button class="btn block danger" data-a="resetPrefs">Reset settings to defaults</button>
    </div>` +
    `<div class="setrow col" data-s="clear cache offline fix troubleshoot reload">
      <div class="setinfo"><div class="setlabel">Fix a broken install</div><div class="sethint">Characters stay. Password again.</div></div>
      <button class="btn block danger" data-a="clearOffline">Clear cache and reload</button>
    </div>` +
    `<div class="setrow col" data-s="reset app erase wipe fresh start delete everything">
      <div class="setinfo"><div class="setlabel">Reset app</div><div class="sethint">Erases everything on this device. Needs the group password.</div></div>
      <button class="btn block danger" data-a="resetAppOpen">Reset app</button>
    </div>`;

  const tourRow =
    `<div class="setrow col" data-s="silver accent reward hints unlock">
      <div class="setinfo"><div class="setlabel">Silver accent</div><div class="sethint">${rewardEarned() ? "Unlocked." : `${Math.min(10, hintsSeenCount())}/10 hints seen`}</div></div>
    </div>`;
  const experimental = choice("restRations", "Rations per long rest", "Eaten from your pack on every long rest.", [["0", "0"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]], String(p.restRations != null ? p.restRations : 1), { kw: "food supplies ration" }) +
    sw("potionmax", "Full potions", "A healing potion drunk as an Action heals its maximum. As a Bonus Action it rolls.", !!p.potionmax, { kw: "potion healing action maximum house rule drink" }) +
    sw("experimental", "Loot boxes", "Adds a Loot boxes shelf to the Shop.", !!p.experimental, { kw: "experimental beta gamble random" }) +
    sw("debug", "Debug mode", "Set sheet numbers by hand. Not for normal play.", !!p.debug, { kw: "debug override cheat edit numbers" });
  const about =
    sw("hints", "Hints", "One-time tips over parts that are new to a sheet.", hintsOn(p), { kw: "tips tutorial help bubbles" }) +
    `<div class="setrow" data-s="hints tips show again reset"><div class="setinfo"><div class="setlabel">Show hints again</div><div class="sethint">${hintsLeft()} not yet seen.</div></div><button class="btn sm" data-a="hintsShowAgain">Show</button></div>` +
    sw("updateSplash", "Update window", "Lists what changed after each update.", p.updateSplash !== false, { kw: "whats new changelog splash popup updates" }) +
    tourRow +
    `<div class="setrow col" data-s="version changelog whats new about testers">
      <div class="setinfo"><div class="setlabel">The Sheet ${esc(VERSION)} <span class="tag amber">${esc(STAGE)}</span></div><div class="sethint">Tester build: ${esc(TESTERS)}.</div></div>
      <button class="btn block" data-a="openChangelog">What's new (changelog)</button>
      ${L && updatesOf(L).length ? `<button class="btn block" data-a="openUpdate">Content update <span class="muted">${esc(updatesOf(L).slice(-1)[0].date || "")}</span></button>` : ""}
    </div>` +
    `<div class="setrow col" data-s="update rules data refresh check">
      <div class="setinfo"><div class="setlabel">Rules data</div><div class="sethint">App updates install themselves: at launch, or with an Update now bar. ${L ? esc((app.campaign && app.campaign.name) || "Campaign") + ": " + L.classes.length + " classes, " + L.species.length + " species, " + L.spells.length + " spells, " + L.items.length + " items." : ""}</div></div>
      <button class="btn block" data-a="checkUpdates">Check for updates now</button>
    </div>` +
    `<div class="setrow col" data-s="install home screen shortcut phone qr">
      <div class="setinfo"><div class="setlabel">Open with one tap</div></div>
      ${installCard(app, { inSettings: true })}
    </div>` +
    (L && L.credits ? `<div class="setrow col" data-s="credits license srd sound">${L.credits.concat("Interface sounds: Kenney (kenney.nl), CC0.").map(t => `<div class="sethint">${esc(t)}</div>`).join("")}</div>` : "");

  const NAMES = { theme: { auto: "Auto", dark: "Dark Tome", light: "Parchment" }, size: { small: "Small", normal: "Normal", large: "Large", xl: "Extra large" } };
  const nPlay = [p.turns !== false, p.rollquick === "on", !!p.concprompt, p.keys !== false, !!p.wake].filter(Boolean).length;
  const SUM = {
    appearance: (NAMES.theme[theme] || "Auto") + ", " + (NAMES.size[size] || "Normal").toLowerCase() + " text",
    custom: "Note level " + nlv + " of 22",
    sheet: "Opens on " + ((p.startTab || "stats") === "rules" ? "Glossary" : "Character"),
    play: nPlay + " of 5 on",
    anim: p.motion === "reduced" ? "Reduced motion" : "Roll animation " + ((p.rollfx || "full") === "crits" ? "crits only" : p.rollfx || "full"),
    feel: !sfxOn ? "Sound off" : (p.sfx === "events" ? "Events only, " : "All sounds, ") + vol + "%",
    data: "Last backup " + daysAgo(p.lastBackup),
    about: "Version " + VERSION,
    experimental: p.experimental || p.debug || p.potionmax ? "In use" : "Off",
    danger: ""
  };
  const cur = APP_SEL(app);
  const nav = GROUPS.map(([g, items]) => `<div class="setgrp"><h3 class="setgroup">${esc(g)}</h3><div class="bs setlist">${items.map(([id, label, ic]) =>
    sheetRow(label, "setSec", { sub: SUM[id], icon: ICONS[ic] || ICONS.settings, attrs: `data-sec="${id}" aria-current="${id === cur}"`, cls: "setnav" + (id === cur ? " on" : "") })).join("")}</div></div>`).join("");
  const panes = section("appearance", "Appearance", appearance + access, cur, true) +
    section("custom", "Customization", custom, cur, true) +
    section("sheet", "Character sheet", sheet, cur, true) +
    section("play", "Play", play, cur, true) +
    section("anim", "Animations", anim, cur, true) +
    section("feel", "Sound and vibration", feel, cur, true) +
    section("data", "Data and backups", data, cur) +
    section("about", "App and help", about, cur) +
    section("experimental", "Experimental", experimental, cur) +
    section("danger", "Reset and repair", danger, cur);
  const body = `<div class="setx" data-view="${app.setSel ? "detail" : "list"}"><div class="setx-grid">
    <div class="setx-list">
      <div class="search">${ICONS.search}<input class="f" type="search" placeholder="Search settings" aria-label="Search settings" data-set-search="1" autocomplete="off"></div>
      <div class="setgroups">${nav}</div>
    </div>
    <div class="setx-detail">
      <button class="setback" data-a="setBack"><span class="bk" aria-hidden="true">${ICONS.back}</span>Settings</button>
      <div id="set-empty" class="sethint hide">No settings match that.</div>
      ${panes}
    </div>
  </div></div>`;
  return body;
}
export function renderSettingsModal(app) {
  return modalShell("Settings", settingsBody(app), `<button class="btn pri" data-a="closeModal">Done</button>`, "setm");
}

export function renderChangelogModal() {
  const body = CHANGELOG.map(r => `<div class="clog">
    <div class="clog-head"><h3>${esc(r.v)}</h3><span class="tag amber">${esc(r.stage)}</span><span class="sub2">${esc(r.date)}</span></div>
    <p class="small muted">${esc(r.blurb)}</p>
    ${r.groups.map(g => `<div class="clog-group"><div class="clog-title">${esc(g.title)}</div><ul>${g.items.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("")}
  </div>`).join("");
  return modalShell("What's new", body, `<button class="btn" data-a="openSettings">Back to settings</button><button class="btn pri" data-a="closeModal">Done</button>`);
}
