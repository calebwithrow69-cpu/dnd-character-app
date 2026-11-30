import { spellIcon, levelEmblem } from "./spellicon.js";
import { spellNumberBits } from "../spellinfo.js";
import { scaleBlock, renderSpellPage, spellBanner, spellChips } from "./spellbrowser.js";
import { walletCp, COIN_INFO } from "../equipment.js";
import { encTier } from "../encumbrance.js";
import { purseCard } from "./shopkit.js";
import { readinessStrip, loadoutBanner, wornRows } from "./loadout.js";
import { renderLoadoutsPage } from "./loadouts.js";
import { tourCard } from "../tour.js";
import { here as navHere, top as navTop, label as navLabel, sheetPath, MAIN_SUB } from "../nav.js";
import { portraitFor } from "../portraits.js";
import { tabIsNew, markTabSeen } from "../tabsseen.js";
import { esc, topbar, ICONS, searchBox, formatText, conditionIcon, glossaryEntry, infoRow, fxIcon, hotbarToggle, kRow, kGroup, snipOf } from "../ui.js";
import { summary as spellSummary } from "../spellfx.js";
import {
  ABILITIES, ABILITY_LABEL, ABILITY_SHORT, deriveCharacter, fmtMod, weaponNumbers, CASTER_TYPE, parseList
} from "../rules.js";
import { findFeat, enabledSpells, allWeapons, allItems, enabledFeats, findByName, subclassesFor, subclassesAll } from "../data.js";
import { SLOTS, itemById, fitsOk, slotOf, slotsOf, wearKind, weaponsOf, attacksOf, attunedCount, itemCategory, categoryRank, speciesLook } from "../gear.js";
import { optionGroup, optionNames, levelUpPlan } from "../progression.js";
import { characterBody, concBanner } from "./character.js";
import { classicBody } from "./classic.js";
import { hubCell, toolIco } from "./tools.js";
import { condLine, condTag } from "../conditions.js";
import { xpForLevel } from "../rules.js";
import { grantsOf } from "../effects.js";
import { shieldSvg, armorTier } from "../shield.js";
import { unitWeight, carried, fmtLb } from "../weights.js";
import { rulesTab, renderRulesResults } from "./glossary.js";
import { renderShopPage } from "./shop.js";
import { renderLootPage } from "./lootbox.js";
import { settingsBody } from "./settings.js";
import { notesBody } from "./notes.js";
export { renderRulesResults };

const levelLabel = l => (Number(l) === 0 ? "Cantrip" : `Level ${l}`);

// Pages the sheet can show. Shop is a page but has no tab: it opens from the Gear tab.
const PAGES = ["stats", "notes", "rules", "shop", "loadouts", "spellgl", "settings"];
export function sheetTabs(app) {
  return [
    ["stats", "Character", ICONS.stats],
    ["notes", "Notes", ICONS.notes, "goNotes"],
    ["hub", "Quick tools", ""],
    ["rules", "Glossary", ICONS.book],
    ["settings", "Settings", ICONS.settings]
  ];
}

// Sheet header. Phone: one slim row (name + level line). Laptop: a banner with the name, the full
// class line, a live read-out of the numbers you check most, and labelled buttons.
function sheetBar(app, c, d, meta) {
  const sub = [c.species, c.class + (c.subclass ? " (" + c.subclass + ")" : "")].filter(Boolean).join(" \u00b7 ");
  const pill = (v, l) => `<span class="sb-pill"><b>${v}</b><i>${l}</i></span>`;
  const loc = navHere(app), path = sheetPath(c.name, loc), title = path[path.length - 1];
  const trail = path.length > 1 ? path.slice(0, -1).join(" \u203a ") : "";
  const prev = loc && loc.tab === "stats" && loc.sub && !MAIN_SUB.includes(loc.sub) ? "Character" : navLabel(navTop(app.nav || { stack: [] }));
  const home = `<button class="iconbtn" data-a="toCharacter" ${loc && loc.tab === "stats" ? 'aria-current="page"' : ""} aria-label="Home: ${esc(c.name)}, character sheet">${ICONS.home}</button>`;
  const back = `<button class="iconbtn" data-a="navBack" aria-label="Back to ${esc(prev)}">${ICONS.back}</button>`;
  return `<header class="topbar sheetbar"><div class="wrap row sb-phone">
      ${back}
      <div class="grow"><h1>${esc(title)}</h1><div class="sub">${esc(trail || meta)}</div></div>
      <button class="iconbtn jumpbtn-i" data-a="jumpOpen" aria-label="Search">${ICONS.search}</button>
      <button class="iconbtn" data-a="helpOpen" aria-label="Help">${ICONS.cap}</button>
      ${home}</div>
    <div class="wrap row sb-wide">
      <button class="btn sm" data-a="navBack">${ICONS.back}<span>${esc(prev)}</span></button>
      <div class="grow"><h1>${esc(c.name)}</h1><div class="sub">${esc(trail ? path.join(" \u203a ") : `Level ${c.level} \u00b7 ${sub}`)}</div></div>
      <div class="sb-pills sb-mini" aria-label="Hit points and armor class">${pill(c.hp.cur + "/" + c.hp.max, "HP")}${pill(d.ac, "AC")}</div>
      <button class="jumpbtn" data-a="jumpOpen" aria-label="Search">${ICONS.search}<span>Search or jump to</span><kbd>Ctrl K</kbd></button>
      <button class="iconbtn" data-a="helpOpen" aria-label="Help">${ICONS.cap}</button>
      ${home}</div></header>`;
}

export function renderSheet(app) {
  const c = app.char;
  const d = deriveCharacter(c);
  const tabs = sheetTabs(app);
  if (!PAGES.includes(app.sheetTab)) app.sheetTab = "stats";
  if (app.sheetTab === "notes" && !(app.nb && app.nb.data)) app.sheetTab = "stats";
  const tab = app.sheetTab;
  const dots = new Set(tabs.map(t => t[0]).filter(id => id !== "hub" && id !== tab && tabIsNew(id)));
  markTabSeen(tab);

  const pct = Math.max(0, Math.min(100, (c.hp.cur / Math.max(1, c.hp.max)) * 100));
  const hpState = c.hp.cur <= c.hp.max * 0.25 ? "low" : c.hp.cur <= c.hp.max * 0.6 ? "mid" : "";
  const hpLook = c.hp.cur <= 0 ? "down" : c.hp.cur <= c.hp.max * 0.1 ? "crit" : c.hp.cur <= c.hp.max * 0.25 ? "low" : c.hp.cur <= c.hp.max * 0.6 ? "mid" : "ok";
  const tempPct = c.hp.temp ? Math.min(100 - pct, (c.hp.temp / Math.max(1, c.hp.max)) * 100) : 0;
  const dying = c.hp.cur <= 0;

  const chips = [
    ...grantsOf(c, "resist").map(g => `<span class="chip"><span class="chip-main" title="${esc(g.src || "")}">Resist ${esc(g.name)}</span></span>`),
  ].join("");
  const fxChip = (cls, kind, id, icon, name, title) => `<span class="chip ${cls}"${cls === "fx" ? ` data-pop="fx:${esc(id)}"` : ""}><button class="chip-main" data-a="effectOpen" data-kind="${kind}" data-id="${esc(id)}" aria-label="${esc(name)}" title="${esc(title || name)}">${icon}<span class="fxn">${esc(name)}</span></button></span>`;
  const dyingName = c.deathSaves.fail >= 3 ? "Dead" : c.deathSaves.success >= 3 ? "Stable" : "Dying";
  const condBar = `<div class="condbar" aria-label="Active effects">${dying ? fxChip("cond", "dying", "dying", conditionIcon("Unconscious"), dyingName) : ""}${(c.active || []).map(a => fxChip("fx", "active", a.id, fxIcon("active"), a.name)).join("")}${c.concentration ? fxChip("conc", "conc", "conc", fxIcon("conc"), c.concentration, "Concentrating on " + c.concentration) : ""}${c.conditions.map(x => fxChip("cond", "cond", x, conditionIcon(x), x, condLine(x))).join("")}${c.exhaustion > 0 ? fxChip("cond", "exh", "exh", conditionIcon("Exhaustion"), "Exhaustion " + c.exhaustion) : ""}${(c.spellfx || []).map(x => fxChip("cond", "spellfx", x.id, fxIcon("spell"), x.name, spellSummary(x.effects))).join("")}${(c.custom || []).map(x => fxChip("cond", "custom", x.id, fxIcon("custom"), x.label)).join("")}<button class="chip addcond" data-a="openConditions" aria-label="Active effects">${ICONS.plus}<span class="fxn">Effects</span></button></div>`;

  const xpPct = c.level >= 20 ? 100 : Math.max(0, Math.min(100, Math.round(((c.xp || 0) - xpForLevel(c.level)) / Math.max(1, xpForLevel(c.level + 1) - xpForLevel(c.level)) * 100)));
  const xpReady = c.level < 20 && (c.xp || 0) >= xpForLevel(c.level + 1);
  const meta = `Level ${c.level} ${c.species} ${c.class}${c.subclass ? " · " + c.subclass : ""}`;

  let body;
  if (tab === "stats") body = classicBody(app, c, d);
  else if (tab === "shop") body = app.shopCat === "loot" && app.prefs && app.prefs.experimental ? renderLootPage(app) : renderShopPage(app);
  else if (tab === "loadouts") body = renderLoadoutsPage(app);
  else if (tab === "spellgl") body = renderSpellPage(app, detailFor);
  else if (tab === "settings") body = `<div class="setpage">${settingsBody(app)}</div>`;
  else if (tab === "notes") body = notesBody(app);
  else body = rulesTab(app);
  const page = tab === "shop" || tab === "loadouts" || tab === "spellgl" || tab === "settings" || tab === "notes";
  const wide = tab === "rules" || tab === "shop" || tab === "loadouts" || tab === "spellgl" || tab === "notes";

  return `<div class="sheetview" data-sheet="classic">
    ${sheetBar(app, c, d, meta)}
    <main class="wrap page ${wide ? "wide" : ""}">
      ${tab === "rules" ? "" : c.dead ? `<div class="deadbar" role="status"><span><b>${esc(c.name)} has died.</b> ${c.dead.cause ? esc(c.dead.cause) : "Cause unknown."} <button class="linkbtn" data-a="editCause">${c.dead.cause ? "Edit" : "Add cause"}</button></span><button class="btn sm" data-a="reviveAsk" data-id="${esc(c.id)}" data-name="${esc(c.name)}">Revive</button></div>` : ""}
      ${page || tab === "rules" ? "" : `<div class="statwrap"><section class="status statcard" aria-label="Status">
        <div class="vitals">
          <button class="seal" data-a="openLevelMenu" aria-label="Level ${c.level}, ${(c.xp || 0).toLocaleString()} experience points">
            <svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" class="ring-bg"/><circle cx="50" cy="50" r="45" class="ring-fg" pathLength="100" stroke-dasharray="${xpPct} 100"/></svg>
            <span class="wax"><b>${c.level}</b></span><span class="sealcap">Level</span>
            ${xpReady ? `<span class="canlevel">Level up</span>` : ""}
          </button>
          <button class="shieldbtn tier-${armorTier(d.ac).key}" data-a="openAc" aria-label="Armor class ${d.ac}, ${armorTier(d.ac).name}">${shieldSvg(d.ac)}<b>${d.ac}</b><span>AC</span></button>
          <button class="hpwrap hpbtn" data-a="openHp" aria-label="Hit points ${c.hp.cur} of ${c.hp.max}${c.hp.temp ? ", " + c.hp.temp + " temporary" : ""}">
            <span class="hpstage"><canvas id="hpc" aria-hidden="true"></canvas><span class="hpover" aria-hidden="true"><b class="hpnum">${c.hp.cur}</b><i>/ ${c.hp.max}</i><em>HP</em></span></span>
            <span class="hptext">${c.hp.temp ? `<span class="hptmp">+${c.hp.temp} temp</span>` : `<span></span>`}<span class="hpedit">${ICONS.edit}Change</span></span>
          </button>
        </div>
        <div class="statmeta">${app.prefs.showxp === false || c.levelMode === "milestone" ? "" : `<p class="xpline">${c.level >= 20 ? "" : `<span class="xpmini" aria-hidden="true"><i style="width:${xpReady ? 100 : xpPct}%"></i></span>`}${c.level >= 20 ? "Max level" : `${(c.xp || 0).toLocaleString()} XP \u00b7 ${xpReady ? "ready for level " + (c.level + 1) : (xpForLevel(c.level + 1) - (c.xp || 0)).toLocaleString() + " to level " + (c.level + 1)}`}</p>`}
        ${condBar}</div>
        ${app.prefs.showquick === false ? "" : `<div class="quick">
          <button data-a="rollInit" aria-label="Roll initiative"><b>${fmtMod(d.initiative)}</b><span>Initiative</span></button>
          <button data-a="openBreakdown" aria-label="Speed ${d.speed} feet"><b>${d.speed}</b><span>Speed</span></button>
          <div><b>${fmtMod(d.prof)}</b><span>Proficiency</span></div>
          <button data-term="Passive Perception"><b>${d.passivePerception}</b><span>Passive Perc.</span></button>
        </div>`}
        ${chips ? `<div class="chips">${chips}</div>` : ""}
        ${concBanner(app)}
      </section></div>`}
      ${tab === "stats" ? tourCard("sheet") : ""}
      ${body}
    </main>
    <nav class="tabs" aria-label="Sheet sections"><div class="in" style="grid-template-columns:repeat(${tabs.length},1fr)">
      ${tabs.map(([id, label, icon, act]) => id === "hub" ? hubCell(app) : `<button data-a="${act || "sheetTab"}"${act ? "" : ` data-tab="${id}"`} ${tab === id ? 'aria-current="page"' : ""}>${icon}<span>${label}</span>${dots.has(id) ? '<i class="newdot" aria-hidden="true"></i>' : ""}</button>`).join("")}
    </div></nav></div>`;
}

// ---- Attacks (shared by the Stats and Gear tabs) ----
// One cantrip as a weapon-style row: icon, name, category, numbers, hotbar star, Cast. Used under the weapons.
export function cantripRow(app, c, d, s, r) {
  const bits = spellNumberBits(r, c.level, d.castInfo);
  const sub = [...bits, r.range ? String(r.range).replace(/ feet?/i, " ft") : ""].filter(Boolean).join(" \u00b7 ") || [r.time, r.range].filter(Boolean).join(" \u00b7 ");
  return kRow({
    icon: spellIcon(r), tone: "blue",
    titleHtml: `<span data-a="showDetail" data-kind="spell" data-name="${esc(s.name)}" role="button" tabindex="0" style="cursor:pointer">${esc(s.name)}</span>`,
    capHtml: `Cantrip \u00b7 ${esc(r.school || "")}`, subHtml: esc(sub),
    actions: `${hotbarToggle(c, "spell", s.name, s.name, false)}<button class="btn pri sm" data-a="castCantrip" data-name="${esc(s.name)}">Cast</button>`
  });
}
export function attacksPanel(app, c, d, { head = "Attacks", extra = "" } = {}) {
  const weapons = attacksOf(c);
  const where = id => slotsOf(c, id).map(k => SLOTS.find(s => s.key === k).label).join(" + ");
  const mastered = it => (c.masteries || []).some(m => m === it.name || m === it.weapon?.base);
  return `<div class="panel"><div class="panel-head"><h2>${head}</h2></div>
      <div class="panel-body flush">
      ${weapons.length ? weapons.map(it => {
    const n = weaponNumbers(it.weapon, c);
    const w = it.weapon, k = slotOf(c, it.id);
    return kRow({
      icon: ICONS.sword, tone: "amber", titleHtml: it.virtual ? esc(it.name) : `<span data-a="openItem" data-id="${it.id}" role="button" tabindex="0" style="cursor:pointer">${esc(it.name)}</span>`,
      capHtml: it.virtual ? "Natural" : k ? esc(where(it.id)) : "In bag",
      subHtml: `${fmtMod(n.toHit)} to hit \u00b7 ${esc(n.dice)}${n.dmgMod ? (n.dmgMod > 0 ? "+" : "") + n.dmgMod : ""} ${esc(String(w.dtype || "").replace(/^./, ch => ch.toUpperCase()))}${w.mastery && mastered(it) ? ` \u00b7 <button class="tag term" style="text-decoration:none" data-term="${esc(w.mastery)}">${esc(w.mastery)}</button>` : ""}`,
      actions: `${hotbarToggle(c, "attack", it.id, it.name, false)}<button class="btn pri sm" data-a="attackRoll" data-id="${it.id}">Attack</button>`,
      extra: w.ammo ? `${esc(w.ammo.name)}: <span class="stepper"><button data-a="ammoStep" data-id="${it.id}" data-n="-1" aria-label="Spend ammo">\u2212</button><b>${w.ammo.cur}</b><button data-a="ammoStep" data-id="${it.id}" data-n="1" aria-label="Add ammo">+</button></span>` : ""
    });
  }).join("") : (extra ? "" : `<p class="muted small" style="padding:12px 0">No weapons in your bag yet.</p>`)}
      ${extra}
      </div></div>`;
}

// ---- Hotbar: a customizable action bar (attacks, spells, items, abilities) ----
const HOTBAR_MAX = 12;
export function hotbarGlyph(app, c, h) {
  if (h.kind === "attack" || (h.kind === "item" && itemById(c, h.id)?.weapon)) return ICONS.sword;
  if (h.kind === "spell") return ICONS.bolt;
  if (h.kind === "ability") return ICONS.spell;
  const it = itemById(c, h.id);
  return it ? itemGlyphIcon(it) : ICONS.flask;
}
function itemGlyphIcon(it) {
  const cat = itemCategory(it);
  return cat === "weapon" ? ICONS.sword : cat === "armor" ? ICONS.shield : cat === "shield" ? ICONS.shield
    : cat === "food" ? ICONS.ration : cat === "potion" ? ICONS.flask : cat === "scroll" ? ICONS.scroll : cat === "ring" ? ICONS.ring
    : cat === "focus" ? ICONS.bolt : ICONS.flask;
}
export function hotbarLabel(app, c, h) {
  if (h.kind === "spell" || h.kind === "ability") return h.name;
  const it = itemById(c, h.id);
  return it ? it.name : "—";
}
export function hotbar(app, c, d) {
  const edit = app.hotbarEdit;
  const slots = (c.hotbar || []).map((h, i) => {
    const label = hotbarLabel(app, c, h);
    const sub = h.kind === "attack" ? "Attack" : h.kind === "spell" ? "Cast" : h.kind === "ability" ? "Ability" : "Use";
    return `<div class="hb-slot" data-pop="hb:${esc(h.kind + ":" + (h.id || h.name))}">
      <button class="hb-btn" data-a="${edit ? "noop" : "hotbarUse"}" data-i="${i}" ${edit ? "disabled" : ""} aria-label="${esc(sub)} ${esc(label)}">
        <span class="hb-ic">${hotbarGlyph(app, c, h)}</span><span class="hb-lbl">${esc(label)}</span><span class="hb-sub">${sub}</span>
      </button>
      ${edit ? `<button class="hb-x" data-a="removeHotbar" data-i="${i}" aria-label="Remove ${esc(label)} from favorites">${ICONS.close}</button>` : ""}
    </div>`;
  }).join("");
  if (!(c.hotbar || []).length) return `<div class="hb-slim"><span class="lab">Favorites</span><span class="muted small">Empty</span><button class="btn sm" data-a="openHotbarAdd">Add</button></div>`;
  return `<div class="panel hotbar-panel"><div class="panel-head"><h2>Favorites</h2>
      <span class="btnrow">
        <button class="btn sm" data-a="openHotbarAdd">Add</button>
        <button class="btn sm ${edit ? "pri" : ""}" data-a="toggleHotbarEdit" ${(c.hotbar || []).length ? "" : "disabled"}>${edit ? "Done" : "Edit"}</button>
      </span></div>
    <div class="panel-body">
      ${(c.hotbar || []).length ? `<div class="hotbar">${slots}</div>` : `<p class="muted small" style="padding:0">No favorites yet.</p>`}
    </div></div>`;
}

export function needsFirstChoices(app, c) {
  if (c.level !== 1 || (c.levelLog || []).some(e => e.level === 1)) return false;
  return levelUpPlan(app.library, c, 1, {}, { fromCreation: true }).steps.length > 1;
}


// Spell slots: one row of level chips (tap to spend one), or the full rows with a gem per slot.
function slotsPanel(app, c, info) {
  const open = !!(app.prefs && app.prefs.slotsOpen), rows = info.slots;
  const used = r => c.spellcasting.slotsUsed[r.level - 1] || 0;
  const total = rows.reduce((t, r) => t + r.max - used(r), 0), max = rows.reduce((t, r) => t + r.max, 0);
  const head = `<div class="slp-hd"><h2 class="sec2">Spell slots</h2><span class="slp-n"><b>${total}</b>/${max}</span><button class="btn sm ghost" data-a="slotsToggle" aria-expanded="${open}">${open ? "Done" : "Adjust"}</button></div>`;
  if (!rows.length) return `<div class="sp2-side slp">${head}<p class="muted small">No spell slots at this level.</p></div>`;
  const chips = `<div class="slotchips">${rows.map(r => { const left = r.max - used(r);
    return `<button class="slotchip ${left ? "" : "empty"} ${r.pact ? "pact" : ""}" data-a="slotSpend" data-lvl="${r.level}" data-max="${r.max}" aria-label="${r.pact ? "Pact " : ""}${levelLabel(r.level)}: ${left} of ${r.max} left. Spend one">${levelEmblem(r.level, "small")}<span class="n"><b>${left}</b>/${r.max}</span></button>`; }).join("")}</div>`;
  const detail = open ? `<div class="slp-rows">${rows.map(r => `<div class="sp2-slot"><span class="lv">${r.pact ? `Pact \u00b7 level ${r.level}` : levelLabel(r.level)}</span>
      <span class="gems">${Array.from({ length: r.max }, (_, i) => `<button class="pip ${i < r.max - used(r) ? "" : "used"}" data-a="toggleSlot" data-lvl="${r.level}" data-i="${i}" data-max="${r.max}" aria-label="${levelLabel(r.level)} slot ${i + 1}, ${i < r.max - used(r) ? "available" : "used"}"></button>`).join("")}</span></div>`).join("")}
    ${rows.some(r => r.pact) ? `<p class="sub2">Pact slots come back on a short rest.</p>` : ""}</div>` : "";
  return `<div class="sp2-side slp">${head}${chips}${detail}</div>`;
}

function recentStrip(app, c, known) {
  const names = (c.recentCasts || []).filter(n => known.some(k => k.name === n && k.ref && (k.ref.level === 0 || k.prepared || k.always)));
  return names.length ? `<div class="recent"><span>Recent</span>${names.map(n => { const k = known.find(x => x.name === n); return `<button class="chipbtn" data-a="${k.ref.level === 0 ? "castCantrip" : "openCast"}" data-name="${esc(n)}">${esc(n)}</button>`; }).join("")}</div>` : "";
}
// ---------------- Spells ----------------
const ORD_SHORT = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
export function spellsTab(app, c, d) {
  const info = d.spellInfo;
  const L = app.library;
  const known = c.spellcasting.spells.map(s => ({ ...s, ref: findByName(enabledSpells(L, app.campaign), s.name) || findByName(L.spells, s.name) }));
  const prepared = known.filter(s => s.ref && s.ref.level > 0 && (s.prepared || s.always)).length;

  const lvOf = s => s.ref ? s.ref.level : 1;
  const grp = app.spGroup || "level", sq = (app.spQ || "").trim().toLowerCase(), slv = app.spLv == null ? "All" : app.spLv;
  const shownK = known.filter(s => (slv === "All" || lvOf(s) === slv) && (!app.spPrep || lvOf(s) === 0 || s.prepared || s.always) && (!app.spRit || s.ref?.ritual) && (!sq || s.name.toLowerCase().includes(sq)));
  const allLv = [...new Set(known.map(lvOf))].sort((a, b) => a - b);
  const filterBar = known.length ? `<div class="sp2-find"><div class="seg" role="group" aria-label="Spell level"><button data-a="spLv" data-lv="All" aria-pressed="${slv === "All"}">All</button>${allLv.map(l => `<button data-a="spLv" data-lv="${l}" aria-pressed="${slv === l}">${l === 0 ? "Cantrip" : ORD_SHORT[l] || l}</button>`).join("")}</div>
      <button class="btn sm ${app.spPrep ? "pri" : ""}" data-a="spPrep" aria-pressed="${!!app.spPrep}">Prepared only</button>
      <button class="btn sm ${app.spRit ? "pri" : ""}" data-a="spRit" aria-pressed="${!!app.spRit}">Rituals</button>
      <span class="seg sp2-grp" role="group" aria-label="Group by">${[["level", "Level"], ["school", "School"], ["prepared", "Prepared"]].map(([k, l]) => `<button data-a="spGroup" data-v="${k}" aria-pressed="${grp === k}">${l}</button>`).join("")}</span>
      <label class="st-q"><span class="sr">Search spells</span>${ICONS.search}<input id="sp-q" type="search" placeholder="Search" value="${esc(app.spQ || "")}" autocomplete="off"></label></div>` : "";
  const keyOf = s => grp === "school" ? (s.ref?.school || "Other") : grp === "prepared" ? (lvOf(s) === 0 ? "Cantrips" : s.always || s.prepared ? "Prepared" : "Not prepared") : levelLabel(lvOf(s));
  const byLevel = {};
  shownK.forEach(s => { const k = keyOf(s); (byLevel[k] = byLevel[k] || []).push(s); });
  const ORDER = { Cantrips: 0, Prepared: 1, "Not prepared": 2 };
  const levels = Object.keys(byLevel).sort((a, b) => grp === "prepared" ? ORDER[a] - ORDER[b] : grp === "school" ? a.localeCompare(b) : (byLevel[a][0] && lvOf(byLevel[a][0])) - (byLevel[b][0] && lvOf(byLevel[b][0])));

  return `
    ${spellBanner(app, c)}
    ${info ? `<div class="panel"><div class="panel-body">
      <div class="quick" style="margin-top:0;grid-template-columns:repeat(3,1fr)">
        <div><b>${info.dc}</b><span>Save DC</span></div>
        <button data-a="rollSpellAttack"><b>${fmtMod(info.attackBonus)}</b><span>Spell attack</span></button>
        <div><b>${prepared}</b><span>Prepared</span></div>
      </div></div></div>` : ""}

    <div class="sp2">
    ${slotsPanel(app, c, info)}
    <div class="sp2-main"><div class="sp2-head"><h2 class="sec2">Your spells</h2><span class="sp2-btns"><button class="btn sm" data-a="spPrepOpen">Prepare</button>${c.class === "Wizard" ? `<button class="btn sm" data-a="spScribeOpen">Scribe</button>` : ""}<button class="btn sm ${app.spEdit ? "pri" : ""}" data-a="spEditToggle" aria-pressed="${!!app.spEdit}">Edit list</button></span></div>
      ${recentStrip(app, c, known)}
      ${filterBar}
      ${known.some(s => s.always) ? `<p class="sub2 sp2-key">\u2726 Always prepared</p>` : ""}
      ${known.length ? (levels.length ? "" : `<p class="muted small" style="padding:12px 0">Nothing matches.</p>`) + levels.map(lv => kGroup(lv, byLevel[lv].length, { tone: lv === "Cantrip" || lv === "Cantrips" ? "faint" : "amber" }) + `<div class="k-list">` + byLevel[lv].map(s => {
        const lvn = lvOf(s);
        const r = s.ref;
        const sub = r ? [r.time, r.range].filter(Boolean).join(" \u00b7 ") : "";
        const tag = r?.conc ? "Concentration" : r?.ritual ? "Ritual" : s.always ? "Always prepared" : lvn > 0 && s.prepared ? "Prepared" : "";
        const unprep = lvn > 0 && !s.always && !s.prepared;
        return kRow({
          icon: r ? spellIcon(r) : "", glyph: (r?.school || s.name)[0], tone: lvn === 0 ? "blue" : "amber", off: unprep,
          title: s.name + (s.always ? " \u2726" : ""), capHtml: `${esc(r?.school || "")}${r ? spellChips(r) : ""}${r?.ritual ? ` <i class="spchip">Ritual</i>` : ""}${s.always ? ` <i class="spchip">Always</i>` : lvn > 0 && s.prepared ? ` <i class="spchip">Prepared</i>` : ""}`, sub, snip: snipOf(r?.text),
          mainAttrs: `data-a="showDetail" data-kind="spell" data-name="${esc(s.name)}"`,
          actions: `${c.class === "Wizard" && lvn > 0 && r?.ritual && !s.prepared && !s.always ? `<button class="btn sm" data-a="castRitual" data-name="${esc(s.name)}">Ritual</button>` : ""}${info && (lvn === 0 || s.prepared || s.always) ? `<button class="btn sm ${lvn === 0 ? "" : "pri"}" data-a="${lvn === 0 ? "castCantrip" : "openCast"}" data-name="${esc(s.name)}">Cast</button>` : ""}
            ${app.spEdit && !s.always ? `<button class="iconbtn sp2-x" data-a="askRemove" data-do="removeSpell" data-what="spell" data-name="${esc(s.name)}" aria-label="Remove ${esc(s.name)}">${ICONS.close}</button>` : ""}`
        });
      }).join("") + "</div>").join("") : `<p class="muted small" style="padding:12px 0">No spells.</p>`}
    </div></div>`;
}

export function renderSpellResults(app) {
  const c = app.char, L = app.library;
  const q = (app.pickerQuery || "").trim().toLowerCase();
  const all = enabledSpells(L, app.campaign);
  const mine = c.spellcasting.spells.map(s => s.name);
  const list = all.filter(s => (app.pickerAllClasses || !s.classes || !parseClasses(s).length || parseClasses(s).includes(c.class))
    && (!q || s.name.toLowerCase().includes(q))
    && (app.pickerLevel == null || s.level === app.pickerLevel))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  if (!list.length) return `<p class="muted small" style="padding:12px 0">No spells match.</p>`;
  return `<div class="optlist" style="margin-top:4px">` + list.slice(0, 80).map(s => {
    const has = mine.includes(s.name), key = "spell:" + s.name;
    return infoRow({ key, action: has ? "askRemove" : "addSpell", data: has ? { name: s.name, do: "removeSpell", what: "spell" } : { name: s.name }, title: s.name,
      sub: esc(spellSub(s)), snip: snipOf(s.text), pressed: has, open: app.info.has(key),
      detail: app.info.has(key) ? detailFor(app, "spell", s.name).body : "",
      badge: `<span class="tag ${has ? "amber" : ""}">${has ? "Added ✓" : "+ Add"}</span>` });
  }).join("") + `</div>` + (list.length > 80 ? `<p class="muted small" style="padding:10px 0">Showing 80 of ${list.length}. Search to narrow it down.</p>` : "");
}
function parseClasses(s) { return parseList(s.classes); }
export function spellSub(s) {
  return [s.level ? "Level " + s.level : "Cantrip", s.school, s.time, s.conc ? "Concentration" : "", s.ritual ? "Ritual" : ""].filter(Boolean).join(" · ");
}

// ---------------- Gear ----------------
const FIGURE = `<svg class="figure" viewBox="0 0 120 220" aria-hidden="true">
  <circle cx="60" cy="26" r="17"/>
  <path d="M38 52h44l10 62-11 3-7-40v66l8 66H68l-8-58-8 58H38l8-66V77l-7 40-11-3z"/>
</svg>`;

function slotTile(app, c, s) {
  const it = itemById(c, c.equipment[s.key]);
  const sel = app.selItem ? itemById(c, app.selItem) : null;
  const can = sel && fitsOk(sel, s.key, c);
  const main = itemById(c, c.equipment.main);
  const blocked = s.key === "off" && !it && main && /two-handed/i.test(main.weapon?.props || "");
  const attWarn = it && it.attune && !it.attuned;
  return `<button class="slot ${it ? "filled" : ""} ${can ? "can-drop" : ""} ${blocked ? "blocked" : ""}" style="grid-area:${s.key}"
      data-a="slotTap" data-slot="${s.key}" data-drop-slot="${s.key}" ${it ? `draggable="true" data-drag-item="${it.id}"` : ""}
      aria-label="${s.label}: ${it ? esc(it.name) : "empty"}">
    <span class="slot-lbl">${s.label}</span>
    <span class="slot-item">${it ? esc(it.name) : blocked ? "Both hands used" : "Empty"}</span>
    ${attWarn ? `<span class="slot-warn">Not attuned</span>` : ""}
  </button>`;
}

// One simple marker per equipment slot, drawn on the figure when the slot is filled.
// Later each can become real art per item (studded leather, plate, ...).
const WORN = {
  head: '<path class="worn" d="M43 26a17 17 0 0134 0z"/><path class="worn line" d="M41 27h38"/>',
  neck: '<path class="worn line" d="M51 52q9 13 18 0"/><circle class="worn" cx="60" cy="63" r="3.4"/>',
  armor: '<path class="worn" d="M46 53h28v58H46z"/><path class="worn line" d="M60 55v54"/>',
  gloves: '<circle class="worn" cx="31" cy="117" r="6"/><circle class="worn" cx="89" cy="117" r="6"/>',
  ring1: '<circle class="worn line" cx="29" cy="127" r="3.2"/>',
  ring2: '<circle class="worn line" cx="91" cy="127" r="3.2"/>',
  belt: '<path class="worn" d="M46 100h28v7H46z"/><rect class="worn" x="57" y="99" width="6" height="9"/>',
  boots: '<path class="worn" d="M34 201h19v10H32z"/><path class="worn" d="M67 201h19l2 10H67z"/>',
  main: '<path class="worn line" d="M98 70v44M92 114h12M98 114v9"/>',
  ranged: '<path class="worn line" d="M108 72q14 38 0 76M108 72v76"/>'
};
function wornMarks(c) {
  const eq = c.equipment || {};
  const has = k => !!itemById(c, eq[k]);
  let behind = "", front = "";
  if (has("cloak")) behind += '<g data-worn="cloak"><path class="worn soft" d="M36 52h48l14 98H22z"/></g>';
  Object.keys(WORN).forEach(k => { if (has(k)) front += `<g data-worn="${k}">${WORN[k]}</g>`; });
  if (has("off")) {
    const shield = wearKind(itemById(c, eq.off)) === "shield";
    front += `<g data-worn="off">${shield ? '<path class="worn" d="M6 98h22v19c0 8-6 13-11 16-5-3-11-8-11-16z"/>' : '<path class="worn line" d="M17 86v36M12 118h10"/>'}</g>`;
  }
  return { behind, front };
}

function figureFor(c) {
  const look = speciesLook(c.species, c.size);
  const tf = `translate(60,118) scale(${(look.width * look.scale).toFixed(3)},${look.scale.toFixed(3)}) translate(-60,-118)`;
  const w = wornMarks(c);
  return `<svg class="figure" viewBox="0 0 120 220" aria-hidden="true" style="grid-area:fig;--fig-tint:hsl(${look.hue} ${look.sat}% 55%)">
    <g transform="${tf}">
      ${w.behind}
      <circle cx="60" cy="26" r="${(17 * look.head).toFixed(1)}"/>
      <path d="M38 52h44l10 62-11 3-7-40v66l8 66H68l-8-58-8 58H38l8-66V77l-7 40-11-3z"/>
      ${w.front}
    </g></svg>`;
}

// The one way into the shop: a wide amber button, unlike the small buttons around it.
export function shopBanner(c) {
  const gp = (c.coins && c.coins.gp) || 0;
  return `<button class="shopban press" data-a="openShop"><span class="sb-ic">${toolIco("shop")}</span><span class="sb-t"><b>Shop</b><i>${gp.toLocaleString()} gp</i></span><span class="sb-go" aria-hidden="true">${ICONS.chev || "\u203a"}</span></button>`;
}

export function coinsPanel(c) {
  const tot = walletCp(c.coins) / 100, totTxt = tot >= 1 ? `${+tot.toFixed(2)} gp` : `${Math.round(tot * 100)} cp`;
  return `<div class="wallet"><div data-a="walOpen" role="button" tabindex="0" aria-label="Change coins, ${esc(totTxt)}">${purseCard({ label: "Coins", big: totTxt, cells: COIN_INFO.map(([k]) => ({ k, v: c.coins[k] || 0 })) })}</div>
    <div class="btnrow"><button class="btn sm pri" data-a="walOpen">Add or spend</button><button class="btn sm" data-a="walConvert">Combine coins</button></div></div>`;
}

// Advanced sheet gear: status strip, loadouts, worn gear as rows, then the bag and coins.
export function loadoutGearTab(app, c, d) {
  const sel = app.selItem ? itemById(c, app.selItem) : null;
  return `<div class="ld-page">${shopBanner(c)}${loadoutBanner(c)}${readinessStrip(app, c, d)}
    ${sel ? `<div class="selbar"><span>Tap a slot to equip <b>${esc(sel.name)}</b></span><button class="btn sm" data-a="clearSel">Cancel</button></div>` : ""}
    <div class="ld-cols"><div>${wornRows(app, c)}</div><div>${bagGrid(app, c)}${coinsPanel(c)}</div></div></div>`;
}

export function gearTab(app, c, d, { attacks = true } = {}) {
  const sel = app.selItem ? itemById(c, app.selItem) : null;
  const ac = d.acInfo;
  return `${shopBanner(c)}<div class="gear-grid"><div class="doll-col">
    <div class="panel"><div class="panel-head"><h2>Equipment</h2>
      <span class="sub2">${attunedCount(c)}/3 attuned</span></div>
      ${sel ? `<div class="selbar"><span>Tap a glowing slot to equip <b>${esc(sel.name)}</b></span><button class="btn sm" data-a="clearSel">Cancel</button></div>` : ""}
      <div class="panel-body">
        <div class="doll">${figureFor(c)}${SLOTS.map(s => slotTile(app, c, s)).join("")}</div>
        <p class="sub2" style="margin-top:10px">${matchMedia("(pointer:fine)").matches ? "Drag items between your bag and the slots, or click an item then a slot." : "Tap an item in your bag, then tap a glowing slot. Tap a slot to change it."}</p>
      </div></div></div><div class="gear-side">

    ${attacks ? attacksPanel(app, c, d) : ""}

    <div class="panel"><div class="panel-head"><h2>Armor class ${d.ac}</h2>${ac.stealthDis ? `<span class="tag">Stealth disadvantage</span>` : ""}</div>
      <div class="panel-body stack">${acBody(c, d)}
      </div></div>

    ${bagGrid(app, c)}

    ${coinsPanel(c)}
    </div></div>`;
}


export function acBody(c, d) {
  const ac = d.acInfo;
  return `
        <div class="small">${ac.parts.map(([k, v]) => `<div class="rowline" style="min-height:34px;padding:4px 0"><span class="nm">${esc(k)}</span><span class="val">${k === ac.parts[0][0] ? v : fmtMod(v)}</span></div>`).join("")}</div>
        ${ac.warn ? `<p class="small" style="color:var(--red)">${esc(ac.warn)}</p>` : ""}
        ${ac.mode === "manual" ? `<p class="sub2">Nothing worn. AC from the values below.</p>
          <div class="grid3">
            <div class="field"><label>Base AC</label><input class="f num" type="number" inputmode="numeric" data-ac="base" value="${c.ac.base ?? 10}"></div>
            <div class="field"><label>Max Dex</label><input class="f num" type="number" inputmode="numeric" data-ac="dexCap" value="${c.ac.dexCap ?? ""}" placeholder="none"></div>
            <label class="field"><span class="lab">Shield</span><span class="row" style="min-height:44px"><input type="checkbox" data-a="toggleShield" ${c.ac.shield ? "checked" : ""}> +2</span></label>
          </div>` : ""}
        <div class="grid2">
          <div class="field"><label>Other AC bonus</label><input class="f num" type="number" inputmode="numeric" data-ac="bonus" value="${c.ac.bonus ?? 0}"></div>
          <div class="field"><label>Override AC</label><input class="f num" type="number" inputmode="numeric" data-ac="override" value="${c.ac.override ?? ""}" placeholder="auto"></div>
        </div>`;
}

// ---- the bag: a BG3-style icon grid, sortable, with right-click / long-press menus ----
export const CAT_GLYPH = { weapon: "sword", armor: "shield", shield: "shield", potion: "flask", food: "ration", scroll: "scroll", ring: "ring", wondrous: "spell", ammo: "bolt", focus: "bolt", tool: "gear", gear: "flask" };
export const SORTS = [["type", "Type"], ["name", "Name"], ["weight", "Weight"], ["recent", "Recent"]];
export function sortedInventory(app, c) {
  const inv = c.inventory.map((it, i) => ({ it, i }));
  const mode = app.bagSort || "type";
  if (mode === "name") inv.sort((a, b) => a.it.name.localeCompare(b.it.name));
  else if (mode === "weight") inv.sort((a, b) => ((unitWeight(b.it) ?? -1) * (b.it.qty ?? 1)) - ((unitWeight(a.it) ?? -1) * (a.it.qty ?? 1)) || a.it.name.localeCompare(b.it.name));
  else if (mode === "type") inv.sort((a, b) => categoryRank(itemCategory(a.it)) - categoryRank(itemCategory(b.it)) || a.it.name.localeCompare(b.it.name));
  // "recent" keeps insertion order
  return inv.map(x => x.it);
}
export function weightBar(c) {
  const w = carried(c), t = encTier(c), cap = w.capacity, pct = Math.min(100, Math.round(w.total / cap * 100));
  const mk = t.marks.slice(0, 2).map(m => `<u style="left:${Math.round(m / cap * 100)}%"></u>`).join("");
  return `<div class="wbar tier${t.i}"><div class="wl"><span>Carrying <b>${fmtLb(w.total)}</b> of ${cap} lb</span><span class="enc-tag">${esc(t.label)}</span></div>
    <div class="track" aria-label="Carrying ${fmtLb(w.total)} of ${cap} pounds, ${esc(t.label)}"><i style="width:${pct}%"></i>${mk}</div>
    <div class="wl sub2"><span>${c.encumbrance ? esc(t.note) : "Penalties off"}${w.coins ? ` \u00b7 coins ${fmtLb(w.coins)}` : ""}</span><button class="chipbtn sm" data-a="encToggle" aria-pressed="${!!c.encumbrance}">Apply</button></div>
    ${w.unknown ? `<p class="sub2">${w.unknown} item${w.unknown === 1 ? "" : "s"} with no weight listed.</p>` : ""}</div>`;
}
const BAG_CATS = [["All", "All"], ["weapon", "Weapons"], ["armor", "Armor"], ["potion", "Potions"], ["gear", "Gear"]];
function bagGrid(app, c) {
  const bq = (app.bagQ || "").trim().toLowerCase(), bc = app.bagCat || "All";
  const inCat = it => { const k = itemCategory(it); return bc === "All" || (bc === "armor" ? (k === "armor" || k === "shield") : bc === "gear" ? !["weapon", "armor", "shield", "potion"].includes(k) : k === bc); };
  const items = sortedInventory(app, c).filter(it => inCat(it) && (!bq || it.name.toLowerCase().includes(bq)));
  const where = id => slotsOf(c, id).map(k => SLOTS.find(s => s.key === k).label).join(" + ");
  return `<div class="panel" data-drop-bag="1"><div class="panel-head"><h2>Bag <span class="sub2">${c.inventory.length}</span></h2>
      <span class="btnrow">
        <select class="f sortsel" data-a="bagSort" aria-label="Sort bag">${SORTS.map(([v, l]) => `<option value="${v}" ${(app.bagSort || "type") === v ? "selected" : ""}>Sort: ${l}</option>`).join("")}</select>
        <button class="btn sm" data-a="openPicker" data-picker="items">Add</button>
      </span></div>
    <div class="panel-body">
      ${c.inventory.length > 5 ? `<div class="st-find"><div class="seg" role="group" aria-label="Bag category">${BAG_CATS.map(([k, l]) => `<button data-a="bagCat" data-k="${k}" aria-pressed="${bc === k}">${l}</button>`).join("")}</div>
        <label class="st-q"><span class="sr">Search bag</span>${ICONS.search}<input id="bag-q" type="search" placeholder="Search" value="${esc(app.bagQ || "")}" autocomplete="off"></label></div>` : ""}
      ${items.length ? `<div class="bag-list" role="list"><div class="bl-head" aria-hidden="true"><span></span><span>Item</span><span class="q">Qty</span><span class="w">Weight</span><span></span></div>${items.map(it => {
    const k = slotOf(c, it.id), cat = itemCategory(it), u = unitWeight(it), q = it.qty == null ? 1 : it.qty;
    return `<div class="bl-row ${k ? "equipped" : ""} ${app.selItem === it.id ? "selected" : ""} ${it.qty ? "" : "empty"} cat-${cat}" role="listitem"
        draggable="true" data-drag-item="${it.id}" data-a="itemCell" data-id="${it.id}"
        data-ctx-item="${it.id}" tabindex="0" aria-label="${esc(it.name)}${k ? ", " + esc(where(it.id)) : ""}${it.attuned ? ", attuned" : ""}">
        <span class="bag-ic">${ICONS[CAT_GLYPH[cat] || "flask"]}</span>
        <span class="bl-nm"><b>${esc(it.name)}</b>${k ? `<span class="tag amber">${esc(where(it.id))}</span>` : ""}${it.attuned ? `<span class="tag blue">Attuned</span>` : ""}</span>
        <span class="q">${q !== 1 ? "×" + q : ""}</span>
        <span class="w">${u == null ? "–" : fmtLb(u * q)}${u != null && q !== 1 ? `<small>${fmtLb(u)} each</small>` : ""}</span>
        <button class="bag-menu" data-a="itemMenu" data-id="${it.id}" aria-label="${esc(it.name)} actions">${ICONS.grip}</button>
      </div>`;
  }).join("")}</div>
      ${weightBar(c)}
      `
      : `<p class="muted small" style="padding:12px 0">${c.inventory.length ? "Nothing matches." : "Your bag is empty."}</p>`}
    </div></div>`;
}

export function renderGearResults(app, kind) {
  const q = (app.pickerQuery || "").trim().toLowerCase();
  const L = app.library, C = app.campaign;
  let source;
  if (kind === "feats") source = enabledFeats(L, C).map(x => ({ x, sub: (x.type || "").replace(/\s*\(.*$/, ""), detail: "feat" }));
  else {
    const seen = new Set();
    source = [...allWeapons(L, C).map(x => ({ x, sub: `Weapon · ${x.dice} ${x.dtype || ""}`, detail: "libWeapon" })),
              ...allItems(L, C).map(x => ({ x, sub: x.type || "", detail: "libItem" }))]
      .filter(r => (seen.has(r.x.name) ? false : seen.add(r.x.name)))
      .sort((a, b) => a.x.name.localeCompare(b.x.name));
  }
  const owned = kind === "feats" ? app.char.feats : [];
  const list = source.filter(r => !q || r.x.name.toLowerCase().includes(q)).slice(0, 80);
  const custom = q && !source.some(r => r.x.name.toLowerCase() === q)
    ? `<div class="rowline"><span class="nm">Add "${esc(app.pickerQuery.trim())}" as your own</span><button class="btn sm pri" data-a="pickCustom" data-picker="${kind}">Add</button></div>` : "";
  return custom + (list.length ? `<div class="optlist" style="margin-top:4px">` + list.map(({ x, sub, detail }) => {
    const has = owned.includes(x.name), key = detail + ":" + x.name;
    return infoRow({ key, action: "pickFrom", data: { picker: kind, name: x.name }, title: x.name, sub: esc(sub), snip: snipOf(x.text),
      pressed: has, disabled: has, open: app.info.has(key),
      detail: app.info.has(key) ? detailFor(app, detail, x.name).body : "",
      badge: `<span class="tag ${has ? "amber" : ""}">${has ? "Added ✓" : "+ Add"}</span>` });
  }).join("") + `</div>` : (custom ? "" : `<p class="muted small" style="padding:12px 0">Nothing matches.</p>`));
}

// ---------------- Dice ----------------
export function diceTab(app) {
  return `
    <div class="panel"><div class="panel-head"><h2>Roll dice</h2></div><div class="panel-body">
      <div class="diegrid">
        ${[4, 6, 8, 10, 12, 20, 100].map(n => `<button class="diebtn" data-a="quickRoll" data-sides="${n}" data-hold="egg"><b>d${n}</b></button>`).join("")}
        <button class="diebtn" data-a="quickRoll" data-sides="20" data-count="2"><b>2d20</b></button>
      </div>
      <form data-form="customRoll" class="field" style="margin-top:14px">
        <label for="f-formula">Formula, e.g. 2d6+3</label>
        <div class="row"><input class="f grow" id="f-formula" value="${esc(app.diceFormula || "")}" placeholder="1d20+5" autocomplete="off" enterkeyhint="go">
          <button class="btn pri" type="submit">Roll</button></div>
      </form>
    </div></div>
    <div class="panel history"><div class="panel-head"><h2>Recent rolls</h2>${app.history.length ? `<button class="btn sm ghost" data-a="clearHistory">Clear</button>` : ""}</div>
      <div class="panel-body flush">
      ${app.history.length ? app.history.map(h => `<div class="rowline"><span class="nm">${esc(h.title)}</span><span class="val">${esc(h.summary)}</span></div>`).join("")
        : `<p class="muted small" style="padding:12px 0">Rolls from anywhere on the sheet show up here.</p>`}
      </div></div>`;
}

// ---------------- Detail lookup (shared by every "tap to read") ----------------
export function detailFor(app, kind, name, i, from) {
  const L = app.library, C = app.campaign, c = app.char;
  const kv = rows => `<dl class="kv">${rows.filter(r => r[1] !== undefined && r[1] !== "" && r[1] !== null).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  if (kind === "spell") {
    const s = findByName(enabledSpells(L, C), name) || findByName(L.spells, name);
    if (!s) return { title: name, body: formatText("") };
    return { title: s.name, body: `<p class="sub2" style="margin-bottom:10px">${s.level ? "Level " + s.level : "Cantrip"} ${esc(s.school || "")}${s.ritual ? " · ritual" : ""}</p>` +
      kv([["Casting time", s.time], ["Range", s.range], ["Components", s.comp], ["Duration", (s.conc && !/^concentration/i.test(s.dur || "") ? "Concentration, " : "") + (s.dur || "")], ["Classes", parseList(s.classes).join(", ")]]) + formatText(s.text, { areas: true }) + scaleBlock(s) };
  }
  if (kind === "feat") {
    const f = findFeat(enabledFeats(L, C), name) || findFeat(L.feats, name);
    return { title: name, body: (f?.type ? `<p class="sub2" style="margin-bottom:10px">${esc(f.type)}</p>` : "") + formatText(f?.text), removeFeat: c && c.feats.includes(name) ? c.feats.indexOf(name) : null };
  }
  if (kind === "weapon" || kind === "libWeapon") {
    const w = findByName(allWeapons(L, C), name);
    if (!w) return { title: name, body: formatText("") };
    const n = c ? weaponNumbers(w, c) : null;
    const mastery = w.mastery ? findByName(L.rules, w.mastery) : null;
    return { title: w.name, body: kv([
      ["Damage", `${w.dice}${n && n.dmgMod ? (n.dmgMod > 0 ? "+" : "") + n.dmgMod : ""} ${w.dtype || ""}`], ["To hit", n ? fmtMod(n.toHit) : ""],
      ["Type", [w.cat, w.kind].filter(Boolean).join(" ")], ["Properties", w.props], ["Mastery", w.mastery], ["Range", w.range],
      ["Magic bonus", w.magic ? fmtMod(w.magic) : ""]]) + (w.text ? formatText(w.text) : "") + (mastery ? `<h3 style="margin:12px 0 4px;font-size:.95rem">${esc(mastery.name)}</h3>${formatText(mastery.text)}` : "") };
  }
  if (kind === "item" || kind === "libItem") {
    const it = null;
    const ref = findByName(allItems(L, C), it ? it.name : name);
    return { title: it ? it.name : name, removeItem: it ? i : null, itemIndex: it ? i : null,
      body: (ref ? kv([["Type", ref.type], ["Price", ref.priceTxt ? ref.priceTxt + " gp" : ""]]) + formatText(ref.text) : `<p class="muted">Custom item</p>`)
        + (it ? `<div class="field" style="margin-top:12px"><label>Your notes</label><textarea class="f" data-item-notes="${i}" style="min-height:70px">${esc(it.notes || "")}</textarea></div>` : "") };
  }
  if (kind === "species") { const s = findByName(L.species, name); return { title: name, body: formatText(s ? (s.desc ? s.desc + "\n\n" : "") + s.traits : "") }; }
  if (kind === "class") { const s = findByName(L.classes, name); return { title: name, body: formatText(s ? (s.desc || "") + "\n\n" + (s.core || "") : "") }; }
  if (kind === "background") { const s = findByName(L.backgrounds, name); return { title: name, body: formatText(s ? (s.desc || "") + "\n\n" + (s.effect || "") : "") }; }
  if (kind === "rule" || kind === "condition") { const r = findByName(L.rules, name) || glossaryEntry(name); return { title: name, body: formatText(r?.text || (kind === "condition" ? "This condition isn't in the rules glossary yet." : "")) }; }
  if (kind === "classFeature" || kind === "subclassFeature") {
    const src = kind === "classFeature" ? findByName(L.classes, from) : findByName(L.subclasses, from);
    const f = (src?.features || []).find(x => x.name === name);
    return { title: name, body: `<p class="sub2" style="margin-bottom:10px">${esc(from)}${f ? " · level " + f.lv : ""}</p>` + formatText(f?.text) };
  }
  return { title: name, body: formatText("") };
}
