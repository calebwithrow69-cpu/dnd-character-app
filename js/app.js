import { resumeStudio } from "./studiostore.js";
import { loadData, checkForUpdates, findByName, enabledSpells, allWeapons, allItems, LockedError, unlockWithPassword, verifyPassword, normalizeSubclass, setSubclassAllow, findFeat } from "./data.js";
import * as store from "./store.js";
import { rollPhys, applyRoll, ROLL_KEYS } from "./phys.js";
import { parseSpecies } from "./species.js";
import { generateName } from "./namegen.js";
import { die, sign, undoDeath, revive as reviveChar, hitWhileDown } from "./lifestate.js";
import { reducedMotion } from "./motion.js";
import { feedback, sfx, buzz, setSfxMode, setHaptics, setVolume, preloadSamples } from "./sfx.js";
import { mountHp, unmountHp, applyHp as hpFx } from "./hpbar.js";
import { findTile } from "./views/character.js";
import { trayFormula } from "./views/stats.js";
import { newStats, recordRoll, summaryTiles } from "./combatstats.js";
import { startTimers, clearTimers, arm, tick, parseRounds, parseAbilityRounds, live, isOn } from "./duration.js";
import { staysOn, RAGE } from "./combat.js";
import { modeId, modeEntries } from "./interactions.js";
import { drinkWays } from "./views/usewin.js";
import { attacksPerAction } from "./attackctx.js";
import { playRollStage, rollStageOpen } from "./rollstage.js";
import { startRoll, rollCardOpen } from "./rollcard.js";
import { inferType, typesIn } from "./damagetypes.js";
import { tLabel } from "./views/effects.js";
import { swipeDir, swipeOk, hasHScroll } from "./swipe.js";
import { wieldedId, playShow, playEntries, healingFormula, strikeOptions, drawWeapon, attackChoices, SOURCES } from "./play.js";
import { captureLevel, diffLevel, deLevel } from "./levelfix.js";
import { ridersFor, rerollsFor, ensureLuck, shortRestRefill } from "./riders.js";
import { VERSION, CHANGELOG } from "./changelog.js";
import { splashPlan } from "./whatsnew.js";
import { here as navHere, step as navStep, blank as navBlank, top as navTop, MAIN_SUB } from "./nav.js";
import { loadPortraits, savePortrait, removePortrait, importPortraits } from "./portraits.js";
import { importImages, loadImages, onImagesChanged } from "./dmimages.js";
import { runTvFx } from "./tvstage.js";
import { spUiDefault, favKey } from "./views/codex.js";
import { renderDm, dmActions, dmListHtml } from "./views/dm.js";
import { renderDmMode, dmUiDefault } from "./views/dmmode.js";
import { renderDmView } from "./views/dmview.js";
import { dmModeActions } from "./dmactions.js";
import { summonActions } from "./summonactions.js";
import * as sumn from "./summons.js";
import * as dmData from "./dmmode.js";
import { renderRulesets, rsActions } from "./views/rulesets.js";
import { applyPatch, loadPatch } from "./dm.js";
import { exportSettings, cleanSettings, resetKeys } from "./prefsdata.js";
import { toast, platform, dateStamp, setGlossary, glossaryEntry, formatText, esc, ICONS, conditionIcon } from "./ui.js";
import { renderRoster, renderUnlock } from "./views/roster.js";
import { renderHome, renderRulesPage, lastCharacter, homeGrid, libBar, libBarOn, libSide, libSideOn } from "./views/home.js";
import { promptInstall, downloadShortcut, appUrl, installInfo } from "./install.js";
import { trashAdd, trashTake, trashList } from "./trash.js";
import { cxPrimary, renderCreate, renderWizardResults, listItems, chapterId, reachIndex, prepareChoiceContext, cxAfterRender, cxRefreshSheet, openChoiceTraits, cxFlagNeed, flagEl } from "./views/create.js";
import { cxStop } from "./cxfx.js";
import { loadoutPlan, loadoutsOf, namesOfWorn } from "./views/loadout.js";
import { loadoutFor, priceFn, kitLoadouts } from "./views/loadouts.js";
import * as LD from "./loadouts.js";
import { CHAPTERS, ALIGNMENTS, blankDraft, saveDraft, loadDraft, clearDraft, pruneDraftToLibrary, cleanName, cartAdd, cartRemove, pruneCart, validateChapter, validateAll, buildCharacter, classSkillOptions, takenSkills, gearChoices, finalAbilities, choicePlan, startRolling, rollOne, swapRolled, applyStandardArray, generateRandom, randomizeStep, startPointBuy, pointBuyStep, PB_BUDGET, pbSpent, pickSpecies as mPickSpecies, pickClass as mPickClass, pickBackground as mPickBackground } from "./creation.js";
import { rollMods } from "./effects.js";
import { autoFailBy } from "./conditions.js";
import { calcPress, TOOLS, quickIds, QUICK_MAX } from "./views/tools.js";
import { syncSubclassSpells } from "./subclassspells.js";
import { loadSets, activeSet, effectiveCampaign, setSrdNames } from "./rulesets.js";
import { boxById } from "./lootbox.js";
import { showLoot, rollLoot, boxCount } from "./views/lootbox.js";
import { xpPreview } from "./xpprev.js";
import { levelUpFx } from "./levelfx.js";
import { moveHint, nextHint, showHint, clearHint, hintShownId, hintStale, hintMark, hintsOn, hintsReset, forceHint, hintScreenGetter } from "./hints.js";
import { startTour, tourGo, skipTour, tourMark, tourUnseen, tourActive, tourHooks, tourReady } from "./tour.js";
import { startMenu, randomScreen, loadScreen, rndDefault, loadDefault } from "./views/start.js";
import { templatePayload, templateCode, readShared } from "./templates.js";
import { castDefault, castVia } from "./views/castflow.js";
import { flowOf, skillChoices } from "./stdactions.js";
import { deathBar, dsMods } from "./views/deathbar.js";
import { resolve as dsResolve, pick as dsPick, modeOf as dsModeOf, diceFor as dsDice, fresh as dsFresh, rerollOptions as dsRerolls, timing as dsTiming } from "./deathsave.js";
import { rationsNeed, rationsHave, restPlan, spendRations, applyRestPicks, isRation, hitDiceBack, restAutoGains, refillCounters } from "./rest.js";
import { variantDef, draftChoices, randomize, optionsFor, syncLineageSpells } from "./choices.js";
import { jumpResults } from "./views/jump.js";
import { renderBrowseResults, prepResults, preparedNames, sbState, scribeResults, scribeCost, canPay, maxSpellLevel } from "./views/spellbrowser.js";
import { listsFor, listPlan } from "./spelllists.js";
import { matCost } from "./spellinfo.js";
import { renderSheet, renderGearResults, detailFor } from "./views/sheet.js";
import { glState, glEntries, glTabs, glFilters, glPane, renderRulesResults, marksOf, effCat, recentOf } from "./views/glossary.js";
import { saveMarks, toggleMark, saveRecent, pushRecent } from "./glossary.js";
import { openKv, idbBackend, estimate } from "./kv.js";
import { nbDirty, readHtml, editHtml } from "./views/notes.js";
import { templateById } from "./notetemplates.js";
import * as rich from "./richedit.js";
import * as RD from "./richdoc.js";
import { cuState } from "./views/contentupdate.js";
import { pendingUpdate, shouldShow, seenId, markSeen } from "./contentupdate.js";
import * as notes from "./notes.js";
import * as unl from "./unlocks.js";
import { flyLetters } from "./notefx.js";
import { downloadNotesPdf } from "./notespdf.js";
import { nbVisible, renderNotes, nbState, nbCats, nbList, nbStats, nbFoot, nbEdit, nbScope } from "./views/notes.js";
import { subList as scList } from "./views/subclass.js";
import { setSpellNames } from "./ui.js";
import { renderModal, renderRollCard } from "./views/modals.js";
import { renderShopResults, shopPrice, shopRows, shopCtx, shopRowMap } from "./views/shop.js";
import { layoutOf, presetBlocks, moveBlock, toggleBlock } from "./sheetlayout.js";
import { layoutActions, bindLayoutEditor } from "./layoutdrag.js";
import { ftState, ftResults } from "./views/features.js";
import * as fpk from "./featpicks.js";
import * as elx from "./elixirs.js";
import { featureEntries, ftDefault } from "./featurelist.js";
import * as SD from "./shopdata.js";
import { renderCxShopResults } from "./views/cxshop.js";
import { pay, fmtPrice, walletCp, applyDeltas, netCp } from "./equipment.js";
import { renderLevelUp, renderLevelResults, newLevelDraft, plan as levelPlan, fullPlan, stepValid, featDef } from "./views/levelup.js";
import { syncCustom, loadCustom, saveCustom, blankCustom, customValid } from "./custombg.js";
import { featAbilityIncrease, ASI_FEAT } from "./featfx.js";
import { commitLevel } from "./levelcommit.js";
import { levelPrefill, PLAN_FIELDS, STEP_FIELDS, trim as trimPlan, planEmpty, projectTo, draftFor, settleFeat, stepSet, cleanPlan, setLevel, clearStep } from "./buildplan.js";
import { plannerEnv, planSource } from "./views/planner.js";
import { buildsOf, findBuild } from "./views/builds.js";
import * as BLD from "./builds.js";
import { osOn, osFind, renderOneshot } from "./views/oneshot.js"; // temporary
import { openPack, topUpPack } from "./dmpack.js";
import { itemActions, hasPowers } from "./itemactions.js";
import { keepCharges, settleFx } from "./magic.js";
import { collectExtra, restoreExtra, hasMore, restoredText } from "./backup.js";
import { setEffectsSource, syncHp, abilScore, collectEffects } from "./effects.js";
import { setCapacityHooks } from "./capacity.js";
import { fxList as fxListHtml, SPELL_FX } from "./views/effects.js";
import { hasFx, makeEntry, tempAt } from "./spellfx.js";
import { stepValidFor } from "./progression.js";
import { downloadSheetPdf } from "./pdf.js";
import { featUiDefault } from "./views/feats.js";
import { parsePack, packable } from "./packs.js";
import { put as stashPutRaw, take as stashTake, stashOf, checkPut, kindOf } from "./containers.js";
import { qtyOf } from "./weights.js";
import { SLOTS, itemById, fits, fitsOk, slotOf, slotsOf, wearKind, attunedCount, makeItem } from "./gear.js";
import { rollFormula, describeGroups, spin, maxOf } from "./dice.js";
import { analyzeSpell, castRoll, plural } from "./spells.js";
import { deriveCharacter, weaponNumbers, abilityMod, fmtMod, ABILITY_LABEL, slotRows, standardArray, hpAverageGain, rollDie, ABILITIES, xpForLevel, speciesSize } from "./rules.js";

const LS_PREFS = "dnd-prefs-v1";
const LS_INSTALL = "dnd-install-dismissed";

const APP = {
  info: new Set(), spUi: spUiDefault(), featUi: featUiDefault(),
  screen: "loading", library: null, campaign: null,
  char: null, sheetTab: "stats", charSub: "play", classicSub: "sheet",
  turn: { on: false, round: 0, spent: {}, once: {} }, gwm: false, concPrompt: null, createDraft: null, seedGandork: null, seedRylan: null,
  roll: null, history: [], diceFormula: "",
  modal: null, pickerQuery: "", pickerLevel: null, pickerAllClasses: false, rulesQuery: "", sheetQuery: "",
  gl: null, marks: null,
  setSel: null,
  prefs: readPrefs(), installDismissed: readFlag(LS_INSTALL), persisted: false
};
window.APP = APP; // handy from the browser console

const mount = document.getElementById("app");
const modalRoot = document.getElementById("modal-root");
const rollRoot = document.getElementById("roll-root");

function readPrefs() { try { const p = JSON.parse(localStorage.getItem(LS_PREFS) || "{}"); if (p && typeof p === "object" && !Array.isArray(p)) { delete p.sheetStyle; return p; } return {}; } catch (e) { return {}; } }
function readFlag(k) { try { return localStorage.getItem(k) === "1"; } catch (e) { return false; } }
const recordCast = (c, n) => { if (inCombat() && APP.turn.stats) APP.turn.stats.casts += 1;
   c.recentCasts = [n, ...(c.recentCasts || []).filter(x => x !== n)].slice(0, 6); };
function keepModalY(fn) { const b = modalRoot.querySelector(".modal-body"), y = b ? b.scrollTop : 0; fn(); const n = modalRoot.querySelector(".modal-body"); if (n) n.scrollTop = y; }
function savePrefs() { try { localStorage.setItem(LS_PREFS, JSON.stringify(APP.prefs)); } catch (e) { } }
let wakeLock = null;
async function syncWake() {
  try {
    if (APP.prefs.wake && "wakeLock" in navigator && !document.hidden) {
      if (!wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); }
    } else if (wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
  } catch (e) { wakeLock = null; }
}
function applyPrefs() {
  const root = document.documentElement;
  APP.turn.on = APP.prefs.turns !== false;
  const setAttr = (n, on, v) => { if (on) root.setAttribute(n, v); else root.removeAttribute(n); };
  setAttr("data-contrast", APP.prefs.contrast === "high", "high");
  const nlv = unl.noteLevel(localStorage), uf = unl.safe("font", APP.prefs.font || "tome", nlv, "tome");
  setAttr("data-font", uf !== "tome", uf);
  setAttr("data-motion", APP.prefs.motion === "reduced", "reduced");
  setAttr("data-tap", !!APP.prefs.bigtap, "big");
  const accent = unl.safe("accent", APP.prefs.accent || "blue", nlv, "blue");
  setAttr("data-accent", accent !== "oxblood", accent);
  setAttr("data-corners", APP.prefs.corners && APP.prefs.corners !== "soft", APP.prefs.corners);
  setAttr("data-density", APP.prefs.density && APP.prefs.density !== "normal", APP.prefs.density);
  setAttr("data-width", APP.prefs.width === "wide", "wide");
  setHaptics(APP.prefs.haptics !== "off");
  setVolume(APP.prefs.vol == null ? 70 : APP.prefs.vol);
  syncWake();
  const skin = unl.safe("skin", APP.prefs.skin || "none", nlv, "none");
  setAttr("data-skin", skin !== "none", skin);
  const bg = unl.safe("bg", APP.prefs.bg || "none", nlv, "none"); setAttr("data-bg", bg !== "none", bg);
  const fr = unl.safe("other", APP.prefs.frame || "none", nlv, "none"); setAttr("data-frame", fr !== "none", fr);
  const t = skin !== "none" ? unl.MODE[skin] : APP.prefs.theme;
  if (t === "light" || t === "dark") root.setAttribute("data-theme", t); else root.removeAttribute("data-theme");
  { const mq = matchMedia("(prefers-color-scheme: light)"), mode = () => root.getAttribute("data-theme") || (mq.matches ? "light" : "dark");
    root.setAttribute("data-mode", mode());
    if (!APP._mq) { APP._mq = mq; mq.addEventListener && mq.addEventListener("change", () => root.setAttribute("data-mode", mode())); } }
  if (APP.prefs.size && APP.prefs.size !== "normal") root.setAttribute("data-size", APP.prefs.size); else root.removeAttribute("data-size");
  setSfxMode(APP.prefs.sfx || "on");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(root).getPropertyValue("--panel").trim() || "#1E1816";
}

// ---------------- boot ----------------
async function init() {
  applyPrefs();
  window.__booted = true;
  window.__boot && window.__boot(15, "Starting up");
  try {
  window.__boot && window.__boot(30, "Loading the rules");
    const { library, campaign, pendingLock } = await loadData();
  window.__boot && window.__boot(70, "Reading the rules");

    try { const sr = await fetch("data/srd-names.json"); if (sr.ok) setSrdNames(await sr.json()); } catch (e) { /* offline and not cached: the base game list is unavailable */ }
    APP.rawLibrary = library; APP.rawCampaign = campaign; setRules();
    loadPortraits().then(() => { if (APP.screen === "create") spRefresh(); else if (APP.screen === "dmview") render(); });
    loadImages().then(() => { if (APP.screen === "dmview" || APP.screen === "dmmode") render(); });
    onImagesChanged(() => { if (APP.screen === "dmview" || APP.screen === "dmmode") render(); });
    if (pendingLock) { APP.lockErr = pendingLock; APP.needsNewPassword = true; }
    window.__boot && window.__boot(82, "Building the glossary");
    await rebuildGlossary();
    window.__boot && window.__boot(94, "Opening your characters");
  } catch (e) {
    if (e instanceof LockedError) {
      APP.lockErr = e; APP.screen = "locked";
  if (!APP._eventsBound) { bindEvents(); bindDrag(); bindTerms(); bindContext(); APP._eventsBound = true; }
      render(); setTimeout(() => document.getElementById("f-pass")?.focus(), 50);
      return;
    }
    mount.innerHTML = `<div class="empty"><h3>Can't load the rules yet</h3><p>First load needs a connection.</p><p style="margin-top:14px"><button class="btn pri" onclick="location.reload()">Try again</button></p></div>`;
    return;
  }

  APP._prevVersion = APP.prefs.seenVersion || "";
  if (APP.prefs.seenVersion !== VERSION) {
    const first = !APP.prefs.seenVersion;
    APP.prefs.seenVersion = VERSION; savePrefs();
    if (!first && APP.prefs.updateSplash === false) setTimeout(() => toast("Updated to " + VERSION), 800);
  }

  fetch("data/seed-gandork.json").then(r => (r.ok ? r.json() : null)).then(d => { APP.seedGandork = d; if (APP.screen === "roster" || APP.screen === "home") render(); }).catch(() => { });
  fetch("data/oneshot.json").then(r => (r.ok ? r.json() : null)).then(d => { APP.oneshot = d; if (d && d.dm && !APP.dmm) topUpPack(d.dm); if (APP.screen === "home" || (APP.screen === "sheet" && !APP.modal && !APP.roll)) render(); }).catch(() => { }); // temporary: ready-made characters
  fetch("data/seed-rylan.json").then(r => (r.ok ? r.json() : null)).then(d => { APP.seedRylan = d; if (APP.screen === "roster" || APP.screen === "home") render(); }).catch(() => { });

  APP.screen = "home";
  // Resume a draft left in progress (saved on this device, kept for 24 hours). A damaged or outdated draft is rebuilt or dropped, never crashes the start.
  { let dr = null; try { dr = loadDraft(); } catch (e) { clearDraft(); }
    if (dr && (dr.class || dr.species || dr.background || cleanName(dr.name))) {
      try { APP.createDraft = pruneDraftToLibrary(dr, APP); pruneCart(APP, APP.createDraft); APP.createDraft.chapter = Math.min(APP.createDraft.chapter, reachIndex(APP, APP.createDraft)); APP.screen = "create"; history.pushState({ cx: 1 }, ""); } catch (e) { APP.createDraft = null; APP.screen = "home"; clearDraft(); }
    } }

  // A second window opened from DM mode shows the table screen and follows the DM's window through storage.
  if (location.hash === "#dmview" && APP.screen === "home") { APP.dmm = { d: dmData.load(), ui: dmUiDefault() }; APP.screen = "dmview"; APP._dmViewWindow = true; }
  if (APP.screen !== "create") restoreLevelUp();
  // A reload while creating or editing in Studio goes back to it, with the work kept (js/studiostore.js).
  if (APP.screen === "home" && resumeStudio()) { APP.dmm = { d: dmData.load(), ui: { ...dmUiDefault(), tab: "studio" } }; APP.screen = "dmmode"; }
  APP._lvlChecked = true;
  if (!APP._eventsBound) { bindEvents(); bindDrag(); bindTerms(); bindContext(); APP._eventsBound = true; }
  render();
  maybeShowUpdate();

  const recheck = (manual) => checkForUpdates({ library: APP.rawLibrary, campaign: APP.rawCampaign }, (fresh) => {
    APP.rawLibrary = fresh.library; APP.rawCampaign = fresh.campaign; setRules(); rebuildGlossary();
    toast(fresh.changed.includes("campaign") ? "Your DM updated the campaign rules" : "Rules data updated");
    render(); maybeShowUpdate();
  }, (err) => { APP.lockErr = err; APP.needsNewPassword = true; render(); }).then(() => { if (manual === true) toast(navigator.onLine ? "Checked \u2014 you're up to date" : "You're offline right now"); });
  APP.recheck = recheck;
  if (!APP._listening) {
    APP._listening = true;
    window.addEventListener("online", () => APP.recheck());
    window.addEventListener("storage", e => { if (e.key && e.key.startsWith(dmData.KEY) || e.key === dmData.INDEX_KEY) if (APP.dmm && (APP.screen === "dmview" || APP.screen === "dmmode")) { APP.dmm.d = dmData.load(); if (APP.screen === "dmview") render(); else queueRender(); } });
    window.addEventListener("cr-install-change", () => render());
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { APP.recheck(); syncWake(); } else save(); });
    window.addEventListener("pagehide", save);
  }
  recheck();
  APP.kvReady = openKv([notes.KEY], localStorage, idbBackend(), { pick: notes.newer, onError: () => toast("Notes not saved") }).then(kv => {
    notesStore = kv; APP.kv = kv.status; if (!inNotes()) APP.nb = null;
    syncNoteLevel(notes.load(notesStore));
  }).catch(() => { });
  if (storageAcked()) store.requestPersistence().then(p => { APP.persisted = !!p; }).catch(() => { });
  if (navigator.storage?.persisted) navigator.storage.persisted().then(p => { APP.persisted = p; }).catch(() => { });
}

// ---------------- storage explainer ----------------
const LS_STORAGE_INTRO = "dnd-storage-intro-v1";
function storageAcked() { try { return !!localStorage.getItem(LS_STORAGE_INTRO); } catch (e) { return false; } }
const LS_INSTALL_INTRO = "dnd-install-intro-v1";
function installAcked() { try { return !!localStorage.getItem(LS_INSTALL_INTRO); } catch (e) { return true; } }
// First visit: install steps for this device, then the storage notice. Skipped when already installed.
function needsInstallIntro() {
  const i = installInfo();
  return !installAcked() && !i.standalone && !window.__memStore;
}
function maybeStorageIntro() {
  if (APP.screen !== "home" || APP.modal || APP._storagePending || APP._introShown || storageAcked() || navigator.webdriver) return;
  APP._storagePending = true;
  setTimeout(() => {
    APP._storagePending = false;
    if (APP.modal || APP.screen !== "home" || storageAcked()) return;
    APP._introShown = true; // closing with X ends it for this launch; it comes back next launch until acknowledged
    openModal(needsInstallIntro() ? { type: "install" } : { type: "storage", first: true });
  }, 350);
}

// First-run help: a note about the ? button, then each tour starts by itself the first time its screen opens.
const LS_HELP_INTRO = "dnd-help-intro-v1";
const helpSeen = () => { try { return !!localStorage.getItem(LS_HELP_INTRO); } catch (e) { return true; } };
// One-time hints: only on a quiet sheet, after the tours, one at a time with a pause between them.
let hintPause = 0, hintCool = null;
// After a tour ends, hints wait 15 seconds or until the player moves to another tab or subtab.
const hintPlace = () => [APP.screen, APP.sheetTab, APP.charSub, APP.classicSub].join("|");
document.addEventListener("tour-end", () => { hintPause = Date.now() + 15000; hintCool = "pending"; setTimeout(() => render(), 15100); });
const hintScreen = () => APP.screen === "dmmode" ? "dm" : APP.screen === "sheet" && APP.sheetTab === "spellgl" ? "spgl" : APP.screen === "home" ? "home" : (APP.screen === "notes" || (APP.screen === "sheet" && APP.sheetTab === "notes")) ? "notes"
  : (APP.screen === "rules" || (APP.screen === "sheet" && APP.sheetTab === "rules")) ? "rules" : APP.screen === "sheet" ? "sheet" : "";
hintScreenGetter(() => hintModal() || hintScreen());
const hintModal = () => !APP.modal ? "" : APP.modal.type === "detail" && APP.modal.kind === "spell" ? "spdetail" : "";
function syncHint() {
  if (hintCool === "pending") hintCool = hintPlace();
  if (hintCool && (hintPlace() !== hintCool || Date.now() > hintPause)) { if (hintPlace() !== hintCool) hintPause = 0; hintCool = null; }
  const ms = hintModal(), quiet = !navigator.webdriver && hintsOn(APP.prefs) && (!APP.modal || !!ms) && !tourActive()
    && !!(ms || hintScreen()) && (APP.screen !== "sheet" || (APP.char && !APP.char.dead && !APP.hubOpen)) && Date.now() > hintPause;
  if (hintShownId() && hintStale(ms || hintScreen())) clearHint();
  const n = quiet ? nextHint(ms || hintScreen()) : null;
  if (!n) { if (hintShownId()) clearHint(); return; }
  if (hintShownId() === n.hint.id) { moveHint(); return; }
  if (hintShownId()) return;
  showHint(n);
}
// A character made before physical traits existed is asked once when its sheet opens.
// Age/height/weight roll (phys.js). Fills empty fields; a reroll replaces only values that are still the last roll, otherwise it asks first.
function physRollGo(o, mode) {
  if (!o) return;
  const sp = (APP.library.species || []).concat((APP.campaign && APP.campaign.homebrew && APP.campaign.homebrew.species) || []).find(x => x.name === (o.species || ""));
  const src = mode === "draft" ? o : (o.phys || {}), cur = Object.fromEntries(ROLL_KEYS.map(k => [k, src[k]]));
  const key = (mode === "draft" ? "d" : o.id) + "|" + (o.species || ""); APP._physSeed = APP._physSeed || {};
  const last = APP._physLast && APP._physLast[key], same = last && ROLL_KEYS.every(k => (cur[k] || "") === last[k]);
  const filled = ROLL_KEYS.every(k => (cur[k] || "").trim());
  const seed = filled ? (APP._physSeed[key] = (APP._physSeed[key] || 0) + 1) : (APP._physSeed[key] || 0);
  const base = mode === "draft" ? { name: o.name, species: o.species, class: o.class, size: sp ? speciesSize(sp.traits) : "", abilities: { str: (o.base || {}).str, con: (o.base || {}).con } }
    : { name: o.name, id: o.id, species: o.species, class: o.class, size: o.size, abilities: { str: abilScore(o, "str"), con: abilScore(o, "con") } };
  const rolled = rollPhys(base, sp ? { ...parseSpecies(sp), desc: sp.desc } : null, seed);
  const run = replace => {
    const next = applyRoll(cur, rolled, replace);
    if (mode === "draft") Object.assign(o, next); else { o.phys = { ...(o.phys || {}), ...next }; save(); }
    APP._physLast = { ...(APP._physLast || {}), [key]: Object.fromEntries(ROLL_KEYS.map(k => [k, next[k] || ""])) };
    closeModalIfConfirm(); render();
  };
  if (filled && !same) { APP._ask = { title: "Replace physical traits?", body: "Typed values are replaced.", yes: "Replace", no: "Keep mine", run: () => run(true) }; openModal({ type: "confirmAsk" }); return; }
  run(filled);
}
function closeModalIfConfirm() { if (APP.modal && APP.modal.type === "confirmAsk") closeModal(); }

function maybePhys() {
  const c = APP.char;
  if (navigator.webdriver || APP.screen !== "sheet" || !c || c.dead || c.physAsked || APP.modal || tourActive() || !storageAcked()) return;
  c.physAsked = true; save();
  openModal({ type: "phys" });
}
function maybeAutoTour() {
  return; // hints replaced the first-run tours; the function stays for the play mode tour
  if (navigator.webdriver || APP._tourPending || APP.modal || tourActive() || !storageAcked()) return;
  const sc = APP.screen;
  let id = null;
  if (sc === "home") id = !helpSeen() ? "intro" : tourUnseen("home") ? "home" : null;
  else if (sc === "dmmode" && APP.dmm && tourUnseen("dm")) id = "dm";
  else if (sc === "sheet" && APP.char && !APP.char.dead && APP.sheetTab === "stats" && tourUnseen("sheet") && document.querySelector(".status .vitals, .sheetbar")) id = "sheet";
  if (!id) return;
  APP._tourPending = true;
  // The tour starts only on a quiet screen: no window or page over it, and its first target in view. Otherwise it waits and retries.
  const quiet = () => {
    if (APP.modal || tourActive() || APP.screen !== sc) return false;
    if (id === "intro") return true;
    if (id === "sheet" && (APP.sheetTab !== "stats" || APP.shopAfterChoices)) return false;
    return tourReady(id);
  };
  const attempt = n => setTimeout(() => {
    if (APP.screen !== sc || tourActive()) { APP._tourPending = false; return; }
    if (!quiet()) { if (n < 8) attempt(n + 1); else APP._tourPending = false; return; }
    APP._tourPending = false;
    if (id === "intro") { if (!helpSeen()) openModal({ type: "helpIntro" }); }
    else if (tourUnseen(id)) startTour(id);
  }, n ? 800 : id === "intro" ? 60 : 900);
  attempt(0);
}
// The ? button lives in each screen's header (topbar, sheet bar, Home, Characters). No floating copy.
function syncBarHeight() {
  const b = document.querySelector(".stickybar");
  document.documentElement.style.setProperty("--sbar-h", b ? b.offsetHeight + "px" : "0px");
  const t = document.querySelector(".topbar");
  document.documentElement.style.setProperty("--top-h", t ? t.offsetHeight + "px" : "0px");
  const n = document.querySelector("nav.tabs");
  document.documentElement.style.setProperty("--nav-h", n ? n.offsetHeight + "px" : "0px");
}
function syncHelpBtn() {
  const old = document.getElementById("help-btn");
  if (old) old.remove();
}

// ---------------- render ----------------
const FOCUS_KEYS = ["itemField", "weaponField", "edit", "editAbility", "ac", "coin", "field", "itemNotes", "nb", "modal", "query", "draft", "draftAbility"];
function focusSelector(el) {
  if (!isTextish(el) && el?.tagName !== "SELECT") return null;
  if (el.id) return "#" + CSS.escape(el.id);
  for (const k of FOCUS_KEYS) if (el.dataset[k] != null) return `[data-${k.replace(/[A-Z]/g, m => "-" + m.toLowerCase())}="${CSS.escape(el.dataset[k])}"]`;
  return null;
}
// The rules everyone gets, plus this device's DM edits (if any) on top.
function setRules() {
  const r = applyPatch(APP.rawLibrary, APP.rawCampaign, loadPatch());
  APP.library = { ...r.library, subclasses: (r.library.subclasses || []).map(sc => ({ ...sc, features: normalizeSubclass(sc) })) };
  APP.rulesets = loadSets(); APP.campaignRaw = r.campaign;
  APP.campaign = effectiveCampaign(r.campaign, APP.library, activeSet(APP.rulesets, r.campaign, APP.library)); APP._rulesIndex = null;
  setSubclassAllow(APP.campaign._subAllow);
  syncCustom(APP.library);
  setCapacityHooks({ score: c => abilScore(c, "str"), species: c => APP.library && (((APP.library.species || []).concat((APP.campaign && APP.campaign.homebrew && APP.campaign.homebrew.species) || [])).find(x => x.name === c.species) || null) });
  const items = allItems(APP.library, APP.campaign); // one list for as long as these rules are loaded (js/effects.js indexes it)
  setEffectsSource(() => APP.library ? { items, feats: [...APP.library.feats, ...((APP.campaign && APP.campaign.homebrew && APP.campaign.homebrew.feats) || [])],
    classes: APP.library.classes, subclasses: APP.library.subclasses, species: APP.library.species, effectsV: APP.library.effectsV || 0 } : null);
  syncAllChars();
}
// Max HP and other effect-driven numbers follow the rules data: bring every saved character up to date.
function syncAllChars() {
  try {
    store.listCharacters().forEach(c => { if (syncHp(c)) store.saveCharacter(c); });
    if (APP.char && syncHp(APP.char)) save();
  } catch (e) { }
}
// One-shot "pop" feedback: an action queues keys, the next draw plays the animation on [data-pop=key] once.
function queuePop(...keys) { APP._pop = (APP._pop || []).concat(keys); }
function applyPops() {
  const keys = APP._pop; APP._pop = null;
  if (!keys || !keys.length) return;
  document.querySelectorAll("[data-pop]").forEach(el => {
    if (!keys.includes(el.dataset.pop)) return;
    el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
    el.addEventListener("animationend", () => el.classList.remove("pop"), { once: true });
  });
}
// A level-up in progress survives a reload (a swipe that refreshes the page, switching apps): kept 24 hours, only for the same character and level.
const LS_LVL = "dnd-levelup-draft-v1";
function persistLevelUp() {
  if (!APP._lvlChecked) return; // not before the saved one has been looked at
  try {
    if (APP.screen === "levelup" && APP.lvl && APP.char) localStorage.setItem(LS_LVL, JSON.stringify({ id: APP.char.id, level: APP.char.level, lvl: APP.lvl, savedAt: Date.now() }));
    else localStorage.removeItem(LS_LVL);
  } catch (e) { /* quota or blocked */ }
}
function restoreLevelUp() {
  try {
    const d = JSON.parse(localStorage.getItem(LS_LVL) || "null");
    if (!d || !d.lvl || Date.now() - d.savedAt > 24 * 3600 * 1000) { localStorage.removeItem(LS_LVL); return false; }
    const raw = store.getCharacter(d.id);
    if (!raw || raw.dead) { localStorage.removeItem(LS_LVL); return false; }
    const c = store.normalize(raw, APP.library);
    if (c.level !== d.level || !Number.isFinite(d.lvl.next) || d.lvl.next !== (d.lvl.fromCreation ? c.level : c.level + 1)) { localStorage.removeItem(LS_LVL); return false; }
    APP.char = c; APP.lvl = d.lvl; APP.screen = "levelup"; return true;
  } catch (e) { try { localStorage.removeItem(LS_LVL); } catch (e2) { } return false; }
}

// After an update (app version or waiting rule changes) one window lists what changed. A device with no characters
// and no marker is new and starts at the current version. Settings > About turns it off.
function maybeShowUpdate() {
  if (!APP.library || APP.modal || APP.screen === "create" || APP.screen === "locked") return;
  const seen = seenId(), automated = !!navigator.webdriver, hasCharacters = store.listCharacters().length > 0, u = pendingUpdate(APP.library, seen);
  if (u && !automated && !seen && !hasCharacters) { markSeen(u.id); return; }
  const pc = u && shouldShow(u, { seen, hasCharacters, automated }) ? u : null;
  const p = splashPlan({ prev: APP._prevVersion, version: VERSION, enabled: APP.prefs.updateSplash !== false, automated, hasContent: !!pc, changelog: CHANGELOG });
  if (!p.show) return;
  APP._prevVersion = VERSION;
  APP.wn = { list: p.list, more: p.more, content: pc }; APP.cu = null; openModal({ type: "whatsNew" });
}

// The Rules screen updates in pieces so the list keeps its scroll and the search box its focus.
function glRefresh(o) {
  const set = (id, html) => { const n = document.getElementById(id); if (n) n.innerHTML = html; };
  if (o.tabs) set("gl-tabs", glTabs(APP));
  if (o.filters) set("gl-filters", glFilters(APP));
  if (o.list) set("results-rules", renderRulesResults(APP));
  if (o.pane) set("gl-pane", glPane(APP));
  const root = document.getElementById("gl"); if (root) root.dataset.sel = APP.gl && APP.gl.sel ? "1" : "0";
}

let rendering = false;
function render() {
  if (APP._planReal && APP.screen !== "levelup") { APP.char = APP._planReal; APP._planReal = null; }
  // Removing a focused input fires its blur/change handlers; a render started from there waits its turn.
  if (rendering) { queueRender(); return; }
  rendering = true;
  try { renderOnce(); } finally { rendering = false; }
}
// Inside the app = anything the header Back can still step out of. One guard history entry keeps system Back inside the app until Home.
const BACKABLE = ["sheet", "roster", "notes", "rules", "rulesets"];
function inApp() { return !APP.modal && BACKABLE.includes(APP.screen) && !!(APP.char || APP.screen !== "sheet"); }
function syncHistory() {
  try {
    const guarded = !!(history.state && history.state.ar);
    if (inApp() && !guarded) history.pushState({ ar: 1 }, "");
    else if (!inApp() && !APP.modal && guarded && APP.screen === "home") ownBack();
  } catch (e) { }
}
// Panes that scroll by themselves stay where they were. data-keep names the content, so new content starts at the top.
function keepScroll() {
  const at = [".sw-list", ".sw-bench", ".sw-insp", ".sw-tray"].map(q => { const el = document.querySelector(q); return el && el.scrollTop ? [q, el.dataset.keep || "", el.scrollTop] : null; }).filter(Boolean);
  return () => at.forEach(([q, key, top]) => { const el = document.querySelector(q); if (el && (el.dataset.keep || "") === key) el.scrollTop = top; });
}
function renderOnce() {
  APP.nav = navStep(APP.nav || navBlank(), navHere(APP), APP._navBack); APP._navBack = false;
  persistLevelUp();
  dropConcFx(); endLapsedSummons();
  const ae = document.activeElement, fsel = focusSelector(ae);
  const caret = fsel && isTextish(ae) ? [ae.selectionStart, ae.selectionEnd] : null;
  pendingRender = false;
  const scrolled = keepScroll();
  renderNow();
  scrolled();
  maybeStorageIntro();
  maybeAutoTour();
  maybePhys();
  syncHint(); syncVitals(); syncCondbar(); syncHistory(); syncLibBar();
  if (APP.dmm && (APP.screen === "dmview" || APP.screen === "dmmode")) runTvFx(APP.dmm.d.combat ? APP.dmm.d.combat.hit : APP.dmm.d.walk.hit);
  syncHelpBtn();
  syncBarHeight();
  if (fsel) {
    const el = document.querySelector(fsel);
    if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); if (caret && el.setSelectionRange) try { el.setSelectionRange(caret[0], caret[1]); } catch (e) { } }
  }
}
// Spell effects that need concentration end with it.
function dropConcFx() {
  const c = APP.char;
  if (c && c.spellfx && live(c.spellfx).some(x => x.conc && !x.other) && !c.concentration) { c.spellfx = c.spellfx.filter(x => !x.conc || x.other); syncHp(c); save(); }
}
// A summon bound to a spell ends when you stop concentrating on it.
function endLapsedSummons() {
  const c = APP.char; if (!c || !c.summons || !c.summons.length) return;
  const rows = sumn.endLapsed(c); if (!rows.length) return; save();
  if (APP.modal && (APP.modal.type === "summon" || APP.modal.type === "summons")) APP.modal = null;
  toast(rows.length > 1 ? "Summons ended" : `${rows[0].name} ended`, { action: "Undo", onAction: () => { c.summons.push(...rows); c.concentration = rows[0].spell; save(); render(); } });
}
function killCharacter(c, cause = "", words = "") { die(c, { cause, words }); save(); }
// A third failed death save is death at once: the character is marked dead and saved, then the certificate (cause, last words) opens.
function checkDeath(c) {
  if (c && !c.dead && c.deathSaves && c.deathSaves.fail >= 3) { die(c); APP._diedFresh = c.id; return true; }
  return false;
}
// A dead character's sheet can be looked at, not used: everything but the banner (Revive) is inert.
function lockDead() {
  if (["settings", "notes"].includes(APP.sheetTab)) { mount.querySelectorAll(".sheetview [data-a=openEdit]").forEach(el => el.setAttribute("inert", "")); return; }
  mount.querySelectorAll(".sheetview main.page > :not(.deadbar), .sheetview [data-a=openEdit], .sheetview nav").forEach(el => el.setAttribute("inert", ""));
}
const DEAD_OK = new Set(["hintDone", "hintsOff", "hintsShowAgain", "helpOpen", "tourAsk", "tourConfirm", "tourStart", "tourNext", "tourBack", "tourSkip", "tourLater", "tourNoop", "reviveAsk", "reviveGo", "closeModal", "closeModalBackdrop", "confirmDead", "backToRoster", "navBack", "toCharacter", "goRoster", "editCause", "notDead", "goNotes"]);
const inNotes = () => APP.screen === "notes" || (APP.screen === "sheet" && APP.sheetTab === "notes");
// Sheet pages (Notes, Shop, Settings) open inside the sheet frame like Rules does.
// Notes and Glossary are the same two screens everywhere; from a character they keep it open and Back returns to the sheet.
function toGlobal(screen) { closeModal(); APP.hubOpen = false; APP.selItem = null; APP.screen = screen; render(); window.scrollTo(0, 0); }
function openPage(tab) { closeModal(); APP.selItem = null; APP.hubOpen = false; if (tab !== "planner") APP.plSrc = null; APP.sheetTab = tab; render(); window.scrollTo(0, 0); }
// The bottom bar of the top-level screens lives outside #app, so every screen gets the same one and none can lose it.
function syncLibBar() {
  let r = document.getElementById("lib-root");
  if (!r) { r = document.createElement("div"); r.id = "lib-root"; document.body.appendChild(r); }
  const on = libBarOn(APP), html = on ? libBar(APP) : "";
  if (r.innerHTML !== html) r.innerHTML = html;
  document.body.classList.toggle("hasbar", on);
  let s = document.getElementById("lib-side");
  if (!s) { s = document.createElement("div"); s.id = "lib-side"; document.body.appendChild(s); }
  const so = libSideOn(APP), sh = so ? libSide(APP) : "";
  if (s.innerHTML !== sh) s.innerHTML = sh;
  document.body.classList.toggle("hasside", so);
}
function renderNow() {
  if (window.__boot) window.__boot(100);
  const mb = modalRoot.querySelector(".modal-body"), rs = document.querySelector(".results");
  const keep = { modal: mb ? mb.scrollTop : 0, results: rs ? rs.scrollTop : 0, modalType: APP._lastModalType };

  if (APP.screen === "locked") { cxStop(); mount.innerHTML = renderUnlock(APP); modalRoot.innerHTML = ""; rollRoot.innerHTML = ""; return; }
  if (APP.screen === "home") mount.innerHTML = renderHome(APP);
  else if (APP.screen === "oneshot" && osOn(APP)) mount.innerHTML = renderOneshot(APP);
  else if (APP.screen === "rules") mount.innerHTML = renderRulesPage(APP);
  else if (APP.screen === "roster") mount.innerHTML = renderRoster(APP);
  else if (APP.screen === "dm" && APP.dm) mount.innerHTML = renderDm(APP);
  else if (APP.screen === "dmmode" && APP.dmm) mount.innerHTML = renderDmMode(APP);
  else if (APP.screen === "dmview" && APP.dmm) mount.innerHTML = renderDmView(APP);
  else if (APP.screen === "rulesets" && APP.rs) mount.innerHTML = renderRulesets(APP);
  else if (APP.screen === "notes" && APP.nb && APP.nb.data) mount.innerHTML = renderNotes(APP);
  else if (APP.screen === "start") mount.innerHTML = startMenu(APP);
  else if (APP.screen === "random" && APP.createDraft && APP.rnd) mount.innerHTML = randomScreen(APP);
  else if (APP.screen === "load" && APP.load) mount.innerHTML = loadScreen(APP);
  else if (APP.screen === "create") { prepareChoiceContext(APP); mount.innerHTML = renderCreate(APP); if (APP.createDraft) saveDraft(APP.createDraft); }
  else if (APP.screen === "sheet" && APP.char) {
    const ch = APP.char;
    // death is already recorded (checkDeath); the certificate opens once for a fresh death
    if (ch.dead && APP._diedFresh === ch.id && !rollStageOpen() && !rollCardOpen() && !APP.modal) {
      APP._diedFresh = null;
      setTimeout(() => { if (APP.char === ch && ch.dead && !APP.modal) openModal({ type: "died", fresh: true }); }, 700);
    }
    if (syncHp(ch)) save(); mount.innerHTML = renderSheet(APP);
    if (ch.dead) lockDead();
  }
  else if (APP.screen === "levelup" && APP.char && APP.lvl) mount.innerHTML = renderLevelUp(APP);

  // Entrance animations (modal drop-in, roll card, tab pop, chip pop) belong to a NEW view/modal/roll only.
  // Every action redraws the page, so repeat draws of the same thing are marked "still" and skip them.
  const viewKey = APP.screen + "|" + (APP.sheetTab || "") + "|" + (APP.char ? APP.char.id : "");
  document.documentElement.classList.toggle("dead", APP.screen === "sheet" && !!(APP.char && APP.char.dead));
  mount.classList.toggle("still", viewKey === APP._viewKey); APP._viewKey = viewKey;
  document.documentElement.style.setProperty("--phase", (performance.now() / 1000).toFixed(2) + "s"); // keeps looping glints in step across redraws
  const nextType = APP.modal ? APP.modal.type + (APP.modal.picker || "") : null;
  const sameModal = !!nextType && nextType === keep.modalType;
  const rollOld = rollRoot.querySelector(".rollcard .in");
  const rollOldKey = rollOld ? rollOld.textContent : null;
  if (APP.modal && !document.body.classList.contains("modal-open")) document.documentElement.style.setProperty("--sbw", Math.max(0, window.innerWidth - document.documentElement.clientWidth) + "px"); // no sideways shift when the page scrollbar hides
  modalRoot.innerHTML = renderModal(APP);
  if (sameModal && modalRoot.firstElementChild) modalRoot.firstElementChild.classList.add("still");
  rollRoot.innerHTML = APP.screen === "sheet" ? renderRollCard(APP) : "";
  const rollNew = rollRoot.querySelector(".rollcard .in");
  if (rollNew && rollOldKey != null && rollNew.textContent === rollOldKey) rollRoot.classList.add("still"); else rollRoot.classList.remove("still");
  document.body.classList.toggle("modal-open", !!APP.modal);
  // keep toasts clear of whatever is pinned to the bottom (tab bar, roll card, wizard button)
  const card = rollRoot.querySelector(".rollcard .in"), bar = mount.querySelector("nav.tabs, .stickybar");
  const go = mount.querySelector(".dmgo");
  const lift = (bar && bar.offsetWidth >= 200 ? bar.offsetHeight : 0) + (go ? go.offsetHeight : 0) + (card ? card.offsetHeight + 8 : 0) + 12;
  document.documentElement.style.setProperty("--toast-lift", lift + "px");
  document.documentElement.style.setProperty("--page-lift", Math.max(96, lift + 24) + "px");

  const type = APP.modal ? APP.modal.type + (APP.modal.picker || "") : null;
  if (type && type === keep.modalType) {
    const nmb = modalRoot.querySelector(".modal-body"); if (nmb) nmb.scrollTop = keep.modal;
    const nrs = modalRoot.querySelector(".results"); if (nrs) nrs.scrollTop = keep.results;
  }
  APP._lastModalType = type;
  if (APP.screen === "create") cxAfterRender(APP); else cxStop();
  animateHp();
  applyPops();
}

let persistAsked = false;
function save() {
  if (!APP.char || APP.screen === "create" || APP._planReal) return; // during creation or planning APP.char is only a preview
  keepCharges(APP.char); syncHp(APP.char); // an item put on or taken off can change the Hit Point maximum
  if (!store.saveCharacter(APP.char)) toast("Couldn't save \u2014 this device's storage is full or blocked");
  if (!persistAsked) { persistAsked = true; store.requestPersistence().then(p => { if (p) APP.persisted = true; }); }
}
function saveAndRender() { save(); render(); }
function packEnsure(c, it) {
  if (Array.isArray(it.contents)) return it.contents;
  const ref = findByName(allItems(APP.library, APP.campaign), it.name), list = ref ? parsePack(ref.text) : null;
  if (!list) return null; it.contents = list; return it.contents;
}
// Stash helpers: move a bag stack into a container, return a taken-out item to the bag, and destroy a container (Undo restores).
function stashLoose(c, back) {
  const same = back.weapon || back.notes || back.attune || Array.isArray(back.contents) || Array.isArray(back.stash) ? null : c.inventory.find(y => !y.weapon && !y.notes && !y.attune && !Array.isArray(y.contents) && !Array.isArray(y.stash) && y.name.toLowerCase() === back.name.toLowerCase());
  if (same) same.qty = qtyOf(same) + qtyOf(back); else c.inventory.push(back);
}
function stashMove(c, it, x, n, comp) {
  stashPutRaw(it, x, n, comp, store.newId);
  const left = qtyOf(x) - n;
  if (left > 0) x.qty = left; else { c.inventory = c.inventory.filter(y => y.id !== x.id); c.hotbar = (c.hotbar || []).filter(h => h.id !== x.id); if (APP.gearSel === x.id) APP.gearSel = null; }
}
function stashDestroy(it, x) {
  const c = APP.char, snap = JSON.stringify({ inv: c.inventory, eq: c.equipment, hot: c.hotbar || [] }), label = it.name;
  [it.id, x.id].forEach(id => { unequip(id, true); c.inventory = c.inventory.filter(y => y.id !== id); c.hotbar = (c.hotbar || []).filter(h => h.id !== id); if (APP.gearSel === id) APP.gearSel = null; });
  closeModal(); save(); render();
  toast(`${label} destroyed`, { action: "Undo", onAction: () => {
    const cur = APP.char; if (!cur || cur.id !== c.id) return;
    const o = JSON.parse(snap); cur.inventory = o.inv; cur.equipment = o.eq; cur.hotbar = o.hot; recheckEquipped(); save(); render(); toast(`${label} restored`);
  } });
}
function packLoose(c, name, qty) {
  const same = c.inventory.find(y => !y.weapon && !y.notes && !y.attune && !Array.isArray(y.contents) && y.name.toLowerCase() === name.toLowerCase());
  if (same) { same.qty = (same.qty || 0) + qty; return; }
  const it = makeItem(name, { weapons: allWeapons(APP.library, APP.campaign), items: allItems(APP.library, APP.campaign) }, store.newId); it.qty = qty; c.inventory.push(it);
}

// Anything that replaces an existing class asks first. A first pick (no class yet) does not.
function classGuard(info, run) {
  const d = APP.createDraft;
  if (APP._clsOk || !d || !d.class) { run(); return; }
  APP._cls = { from: d.class, ...info, run }; openModal({ type: "confirmClass" });
}
// history.back() that the app itself asked for; its popstate must not read as the player pressing Back.
function ownBack() { (APP._own = APP._own || []).push(Date.now() + 700); history.back(); }
function openModal(m) {
  const wasOpen = !!APP.modal;
  APP.modal = m; APP._modalAt = Date.now();
  if (!wasOpen) { try { history.pushState({ modal: true }, ""); } catch (e) { } }
  render();
  const first = modalRoot.querySelector("input[type=search], input.f:not([type=number])");
  if (first && (m.type === "picker")) setTimeout(() => first.focus({ preventScroll: true }), 30);
  if (m.type === "hp") setTimeout(() => document.getElementById("hp-amt")?.focus({ preventScroll: true }), 60);
}
function closeModal() {
  if (!APP.modal) return;
  if (APP.modal.type === "castFlow") APP._castFor = null;
  if (APP._regDel && APP.modal.type === "confirmDelete") { APP._regDel = false; APP.char = null; }
  if (APP._under) {
    APP.modal = APP._under; APP._under = null; render();
    const b = modalRoot.querySelector(".modal-body"); if (b) b.scrollTop = APP._underScroll || 0;
    return;
  }
  APP.modal = null;
  render();
  if (history.state && history.state.modal) ownBack();
}

// ---------------- rolls ----------------
function pushHistory(title, summary) {
  APP.history.unshift({ title, summary });
  APP.history = APP.history.slice(0, 20);
}
function showRoll(title, parts, alt) {
  APP.roll = { title, parts, alt };
  pushHistory(title, parts.map(p => (parts.length > 1 ? p.label + " " : "") + p.total).join(" \u00b7 "));
  render();
  try { playRollStage(title, parts, APP.prefs.rollfx || "full"); } catch (e) { /* the roll card still shows */ }
}
// Every interactive roll goes through here: the stage waits for a tap, lets you pick
// advantage or disadvantage, then offers add-ons (Lucky, Primal Strike...) you can ignore.
function commitRoll(title, parts, alt) {
  APP.roll = { title, parts, alt };
  if (inCombat() && APP.turn.stats) { try { recordRoll(APP.turn.stats, title, parts); } catch (e) { /* stats are optional */ } }
  pushHistory(title, parts.map(p => (parts.length > 1 ? p.label + " " : "") + p.total).join(" \u00b7 "));
  render();
}
function rollSpec(spec, hooks = {}) {
  const c = APP.char;
  spec.rerolls = spec.rerolls || rerollsFor(c, { weapon: !!spec.weapon, piercing: /pierc/i.test((spec.dmg && spec.dmg.type) || ""), hasD20: !!spec.d20, hasDmg: !!spec.dmg });
  startRoll(spec, {
    mode: APP.prefs.rollfx || "full",
    quick: APP.prefs.rollquick === "on",
    commit: (parts, alt) => { commitRoll(spec.title, parts, alt); if (hooks.onCommit) { try { hooks.onCommit(parts); } catch (e) { /* ignore */ } } },
    spend: (name, n = 1) => {
      if (name.startsWith("slot:")) { const u = c.spellcasting.slotsUsed, k = +name.slice(5) - 1; u[k] = (u[k] || 0) + 1; save(); return; }
      const r = c.resources.find(x => x.name === name); if (r && r.max - r.used > 0) { r.used = Math.min(r.max, r.used + (n || 1)); save(); }
    },
    consume: id => { const r = (spec.rerolls || []).find(x => x.id === id); if (!r) return; if (r.insp) c.inspiration = false; if (r.once) { APP.turn.once = APP.turn.once || {}; APP.turn.once[r.id] = true; } save(); },
    markOnce: id => { APP.turn.once = APP.turn.once || {}; APP.turn.once[id] = true; },
    onceUsed: id => !!(APP.turn.once && APP.turn.once[id]),
    onRoll: hooks.onRoll,
    swap: hooks.swap,
    gainTemp: hooks.gainTemp
  });
}
// Concentration check after damage: a Constitution save at the DC, rolled on its own card; a miss ends the concentration.
function autoConcCheck(dc) {
  const c = APP.char; if (!c || !c.concentration || c.hp.cur <= 0 || rollCardOpen() || rollStageOpen()) return;
  const name = c.concentration, ab = "con", af = autoFailBy(c, ab);
  d20Test(`Concentration: ${name}`, deriveCharacter(c).saves[ab], ["save." + ab, "save.all"], `DC ${dc}${af.length ? " \u00b7 " + af.join(", ") + ": fails automatically" : ""}`, {
    onCommit: parts => {
      const total = parts && parts[0] ? Number(parts[0].total) : 0, cc = APP.char;
      if (!cc || cc.concentration !== name) return;
      if (af.length || total < dc) { cc.concentration = null; dropConcFx(); toast(`Lost concentration on ${name}`); } else toast(`Kept concentration on ${name}`);
      saveAndRender();
    }
  });
}
function d20Test(title, mod, targets = [], extra = "", hooks = {}) {
  const c = APP.char, d = deriveCharacter(c);
  const exh = c.exhaustion * 2;
  const adv = [], dis = [], riders = ridersFor(APP, c, d, { kind: "check" });
  const dice = [];
  targets.forEach(t => { const m = rollMods(c, t); adv.push(...m.adv); dis.push(...m.dis); dice.push(...m.dice);
    m.opts.forEach((o, i) => riders.pre.push({ id: `w:${t}:${i}`, label: o.src, note: o.note, adv: true })); // the player says when it applies
    m.riders.forEach((r, i) => riders.attack.push({ id: `f:${t}:${i}`, label: r.src, note: r.note, dice: r.dice || undefined, flat: r.flat || undefined })); });
  const mode = adv.length && !dis.length ? "adv" : dis.length && !adv.length ? "dis" : null;
  const fx = mode ? `${[...new Set(mode === "adv" ? adv : dis)].join(", ")}: ${mode === "adv" ? "advantage" : "disadvantage"}` : "";
  rollSpec({ title, d20: { mod: mod - exh, label: "Result", adv: mode, dice }, riders, notes: [exh ? `includes \u2212${exh} exhaustion` : "", fx, extra].filter(Boolean).join(" \u00b7 ") }, hooks);
}

// ---------------- settings toggles ----------------
const PREF_TOGGLES = {
  rollquick: { get: p => p.rollquick === "on", set: (p, v) => { p.rollquick = v ? "on" : "off"; } },
  haptics: { get: p => p.haptics !== "off", set: (p, v) => { p.haptics = v ? "on" : "off"; } },
  wake: { get: p => !!p.wake, set: (p, v) => { p.wake = v; } },
  vignette: { get: p => p.vignette !== false, set: (p, v) => { p.vignette = v; } },
  fxhp: { get: p => p.fxhp !== false, set: (p, v) => { p.fxhp = v; } },
  fxlevel: { get: p => p.fxlevel !== false, set: (p, v) => { p.fxlevel = v; } },
  fxdeath: { get: p => p.fxdeath !== false, set: (p, v) => { p.fxdeath = v; } },
  fxnote: { get: p => p.fxnote !== false, set: (p, v) => { p.fxnote = v; } },
  contrast: { get: p => p.contrast === "high", set: (p, v) => { p.contrast = v ? "high" : "normal"; } },
  bigtap: { get: p => !!p.bigtap, set: (p, v) => { p.bigtap = v; } },
  showxp: { get: p => p.showxp !== false, set: (p, v) => { p.showxp = v; } },
  stcompact: { get: p => p.stcompact !== false, set: (p, v) => { p.stcompact = v; } },
  swipetabs: { get: p => p.swipetabs !== false, set: (p, v) => { p.swipetabs = v; } },
  showquick: { get: p => p.showquick !== false, set: (p, v) => { p.showquick = v; } },
  turns: { get: p => p.turns !== false, set: (p, v) => { p.turns = v; } },
  keys: { get: p => p.keys !== false, set: (p, v) => { p.keys = v; } },
  cxfx: { get: p => p.cxfx !== false, set: (p, v) => { p.cxfx = v; } },
  concprompt: { get: p => !!p.concprompt, set: (p, v) => { p.concprompt = v; if (!v) APP.concPrompt = null; } },
  updateSplash: { get: p => p.updateSplash !== false, set: (p, v) => { p.updateSplash = v; } },
  hints: { get: p => hintsOn(p), set: (p, v) => { p.hints = v; if (!v) clearHint(); } },
  debug: { get: p => !!p.debug, set: (p, v) => { p.debug = v; } },
  experimental: { get: p => !!p.experimental, set: (p, v) => { p.experimental = v; if (!v && APP.shopCat === "loot") APP.shopCat = "All"; } },
  potionmax: { get: p => !!p.potionmax, set: (p, v) => { p.potionmax = v; } },
  gwm: { get: () => !!APP.gwm, set: (p, v) => { APP.gwm = v; } }
};

// ---------------- play mode helpers ----------------
// An attack uses one swing of the Attack action; when the swings run out the Action is spent.
// The off-hand attack with a second Light weapon is a Bonus Action instead, and an attack given by an ability
// (`spend`: Opportunity Attack, War Priest) uses what that ability costs.
const inCombat = () => !!(APP.turn.on && APP.turn.round > 0);
function attackSpent(c, offhand, spend) {
  const t = APP.turn; if (!inCombat()) return;
  if (spend) { if (spend !== "free") t.spent[spend] = true; return; }
  if (offhand) { t.spent.Bonus = true; return; }
  if (t.spent.Action === true) return;
  t.attacks = (t.attacks || 0) + 1;
  t.spent.Action = t.attacks >= attacksPerAction(c) ? true : "attack";
}
function markSpent(e) {
  if (e.swing) { attackSpent(APP.char); return; }
  if (inCombat() && ["Action", "Bonus", "Reaction"].includes(e.cost) && e.act?.a !== "attackRoll") APP.turn.spent[e.cost] = true;
}
const spendRes = e => { if (e.act && e.act.a === "useRes") ACTIONS.useRes({ dataset: { i: e.act.i, n: e.act.n } }); };
// The entry that keeps an ability switched on. `next` ends with your next attack roll (Feinting Attack), the rest with their rounds.
const switchOf = e => ({ id: e.id, name: e.name, src: e.src, rounds: parseAbilityRounds(e.text) || e.rounds || undefined, ...(e.next ? { next: true } : {}) });
function resetTurn() { const t = APP.turn; t.spent = {}; t.attacks = 0; t.once = {}; t.free = null; }
// Healing you give yourself: wakes you from 0 HP and counts in the combat summary. Returns what was really regained.
function healSelf(amt) {
  const c = APP.char, before = c.hp.cur;
  if (c.hp.cur <= 0) c.deathSaves = { success: 0, fail: 0 };
  c.hp.cur = Math.min(c.hp.max, c.hp.cur + amt);
  if (inCombat() && APP.turn.stats) APP.turn.stats.healed += Math.max(0, c.hp.cur - before);
  return c.hp.cur - before;
}
// Temporary Hit Points an ability gives you on use. They do not stack: the higher amount stays.
function gainTemp(e) {
  const g = e.temp, c = APP.char; if (!g) return "";
  const r = g.dice ? rollFormula(g.dice) : null, per = g.per === "pb" ? deriveCharacter(c).prof : c.level || 1;
  const mod = g.abil ? Math.floor((abilScore(c, g.abil) - 10) / 2) : 0, flat = Math.floor((g.times || 0) * per) + mod;
  const n = Math.max(1, (r ? r.total : 0) + flat);
  if (r) showRoll(e.name, [{ label: "Temporary HP", total: n, bd: `${g.dice} [${r.rolls.join(", ")}]${flat ? ` + ${flat}` : ""}` }]);
  if (n <= c.hp.temp) return `Temp HP stays at ${c.hp.temp}`;
  c.hp.temp = n; return `${n} temp HP`;
}
// Attacks given by an ability. One weapon to pick from and nothing limited to spend: straight to the dice.
function startStrike(e) {
  const opts = strikeOptions(APP.char, e.strikes);
  if (!opts.length) { toast("No weapon in hand"); return; }
  if (e.more || (opts.length === 1 && !(e.res && e.res.max != null))) { strikeWith(e, opts[0].id); return; }
  openModal({ type: "strike", id: e.id });
}
function strikeWith(e, itemId) {
  const s = e.strikes, first = !e.more, left = (e.more || s.n) - 1;
  if (APP.modal) closeModal();
  ACTIONS.attackRoll({ dataset: { id: itemId, spend: first && e.cost !== "Other" ? e.cost : "free", title: e.name, dice: s.dice, dtype: s.dtype, dual: s.kind === "dual" ? "1" : "", plus: s.plus }, after: () => {
    if (first) spendRes(e);
    if (e.nick && inCombat()) { APP.turn.once = APP.turn.once || {}; APP.turn.once[e.id] = true; }
    APP.turn.free = left > 0 ? { id: e.id, n: left } : null;
    if (left > 0) toast(`${e.name}: ${left} attack${left === 1 ? "" : "s"} left`);
  } });
}
function useEntry(e) {
  if (e.strikes) { startStrike(e); return; }
  if (e.std && e.std.length) { openModal({ type: "stdFlow", id: "std:" + e.std[0], ids: e.std, as: e.id, skill: null }); return; }
  if (e.type === "std" && flowOf(e.id)) { openModal({ type: "stdFlow", id: e.id, skill: null }); return; }
  if (e.type === "std") {
    markSpent(e);
    toast(`${e.name}: ${e.cost === "Bonus" ? "Bonus Action" : e.cost} used`);
    render(); return;
  }
  if (e.type === "spell") { APP._castFor = e; openCastFlow(e.name, null); return; }
  if (e.magic) { ACTIONS.itemUse({ dataset: { id: e.itemId, cost: e.act.cost || "" } }); return; }
  if (e.type === "item" && healingFormula(e.name)) { openModal({ type: "drink", id: e.itemId }); return; }
  markSpent(e);
  if (e.apply) { // several standard actions in one go
    const c = APP.char, d = deriveCharacter(c);
    e.apply.forEach(id => { const x = flowOf(id), fx = x && x.effect ? x.effect(c, d) : null; if (fx) { c.spellfx = [...(c.spellfx || []).filter(y => y.name !== fx.name), arm({ id: store.newId(), name: fx.name, conc: false, effects: fx.effects, rounds: 1 }, inCombat())]; } });
    spendRes(e); toast([`${e.name} used`, gainTemp(e)].filter(Boolean).join(", ")); saveAndRender(); return;
  }
  if (e.fx) { // the roll is a bonus until your next turn
    const c = APP.char, r = rollFormula(e.fx.dice); spendRes(e);
    c.spellfx = [...(c.spellfx || []).filter(y => y.name !== e.name), arm({ id: store.newId(), name: e.name, conc: false, effects: [{ t: e.fx.t, v: r.total }], rounds: 1 }, inCombat())];
    showRoll(e.name, [{ label: `${tLabel(e.fx.t)} bonus`, total: r.total, bd: `${e.fx.dice} [${r.rolls.join(", ")}]` }]);
    toast(`${e.name}: +${r.total} ${tLabel(e.fx.t)}`); saveAndRender(); return;
  }
  if (e.heal) {
    const c = APP.char, hd = c.hitDice, f = e.heal.hd ? "1d" + hd.die : e.heal.dice, r = rollFormula(f), mod = e.heal.abil ? Math.floor((abilScore(c, e.heal.abil) - 10) / 2) : 0;
    if (e.heal.hd) { if (hd.total - hd.spent <= 0) { toast("No Hit Dice left"); return; } hd.spent += 1; }
    const amt = Math.max(1, r.total + mod), got = healSelf(amt), over = e.heal.over ? amt - got : 0;
    if (over > c.hp.temp) c.hp.temp = over;
    showRoll(e.name, [{ label: "Healing", total: amt, bd: `${f} [${r.rolls.join(", ")}]${mod ? ` + ${mod}` : ""}` }]);
    toast(`${e.name}: +${got} HP${over > 0 ? `, ${c.hp.temp} temp HP` : ""}`); saveAndRender(); return;
  }
  if (e.type === "feature" && /^Second Wind$/i.test(e.name) && APP.char) {
    spendRes(e);
    const c = APP.char, r = rollFormula("1d10"), amt = r.total + (c.level || 1), got = healSelf(amt);
    showRoll("Second Wind", [{ label: "Healing", total: amt, bd: `1d10 [${r.rolls.join(", ")}] + ${c.level}` }]);
    toast(`Second Wind: +${got} HP`); saveAndRender(); return;
  }
  if (e.act && ACTIONS[e.act.a]) {
    if (e.act.a === "useRes") {
      spendRes(e);
      if (e.refill && inCombat()) { delete APP.turn.spent.Action; APP.turn.attacks = 0; toast(`${e.name}: Action back`); }
      else toast([`Used ${e.name}`, gainTemp(e)].filter(Boolean).join(", "));
      saveAndRender();
    }
    else if (e.act.a === "rollBoon") ACTIONS.rollBoon({ dataset: { ...e.act } });
    else ACTIONS[e.act.a]({ dataset: { id: e.act.id, name: e.act.name, close: "1" } });
  } else { toast([`Used ${e.name}`, gainTemp(e)].filter(Boolean).join(", ")); saveAndRender(); }
}
// One entry point for an ability's button: Activate/Use, or End when it is already on. One window at most:
// it names the cost and holds any choice (a weapon, a standard action, what the Rage brings), then the dice.
function activateEntry(e, confirmed, picks) {
  const c = APP.char;
  if (isOn(c, e.id)) { doToggle(e); return; }
  if (e.block) { toast(e.block); return; }
  if (e.strikes || (e.std && e.std.length)) { useEntry(e); return; }
  const modes = e.modes || [];
  if (!confirmed && ((e.res && e.res.max != null) || modes.length)) {
    const on = live(c.active).map(a => a.id), last = (APP.lastModes || {})[c.id] || {};
    const pre = Object.fromEntries(modes.map(m => [m.key, (m.options.find(o => on.includes(modeId(m.key, o.name))) || m.options.find(o => o.name === last[m.key]) || m.options[0]).name]));
    openModal({ type: modes.length ? "usePick" : "confirmUse", id: e.id, modes: pre }); return;
  }
  if (modes.length) {
    APP.lastModes = { ...(APP.lastModes || {}), [c.id]: picks };
    const keys = modes.map(m => modeId(m.key, "")), chosen = modeEntries(modes, picks, RAGE);
    c.active = live(c.active).filter(a => !keys.some(k => a.id.startsWith(k)));
    if (e.swapMode) { markSpent(e); c.active.push(...chosen); chosen.forEach(a => queuePop("fx:" + a.id)); toast(`${chosen.map(a => a.name).join(", ")} on`); saveAndRender(); return; }
    e.then = chosen;
  }
  if (staysOn(e)) {
    spendRes(e);
    doToggle(e); return;
  }
  useEntry(e);
}
function doToggle(e) {
  const c = APP.char, on = isOn(c, e.id);
  c.active = live((c.active || []).filter(a => a.id !== e.id));
  if (on) { toast(`${e.name} off`); saveAndRender(); return true; }
  if (e.block) { toast(e.block); return false; }
  markSpent(e);
  c.active.push(arm(switchOf(e), inCombat()), ...(e.then || []));
  queuePop("fx:" + e.id);
  toast([`${[e.name, ...(e.then || []).map(a => a.name)].join(", ")} on`, gainTemp(e)].filter(Boolean).join(", ")); saveAndRender();
  return true;
}

// ---------------- death saves ----------------
// The roll runs in the death bar: tumble, land (two dice with advantage), an optional reroll, then the slots fill.
// Each step repaints only #dbar from APP.ds, so the rest of the page is not redrawn mid-animation.
function dsPaint() {
  const el = document.getElementById("dbar"), c = APP.char;
  if (!el || !c) { render(); return; }
  el.outerHTML = deathBar(APP, c);
}
function dsSet(p) { APP.ds = { ...(APP.ds || {}), ...p }; dsPaint(); }
const dsWait = ms => new Promise(r => setTimeout(r, ms));
async function dsRun() {
  const c = APP.char;
  if (!c || c.dead || c.hp.cur > 0 || (APP.ds && APP.ds.busy) || c.deathSaves.fail >= 3 || c.deathSaves.success >= 3) return;
  const d = deriveCharacter(c), m = dsMods(c), s0 = APP.ds || {};
  const calm = reducedMotion() || APP.prefs.fxdeath === false || APP.prefs.rollquick === "on";
  const T = dsTiming(calm), alive = () => APP.char === c && !c.dead && c.hp.cur <= 0;
  const luck = ridersFor(APP, c, d, { kind: "check" }).pre.find(r => r.id === "lucky");
  let mode = dsModeOf(m.adv, m.dis, s0.mode);
  if (s0.lucky && luck && mode !== "adv") { mode = mode === "dis" ? "none" : "adv"; const r = c.resources.find(x => x.name === "Luck Points"); if (r && r.max - r.used > 0) r.used += 1; }
  const bonusDice = m.dice.map(x => ({ src: x.src, v: rollFormula(x.dice).total }));
  const bonus = m.flat + bonusDice.reduce((t, x) => t + x.v, 0);
  let rolls = Array.from({ length: dsDice(mode) }, () => rollDie(20)), usedHlf = false, timer = null;
  const tumble = async ms => {
    sfx("dsroll"); buzz([20, 40, 20]);
    dsSet({ busy: true, step: "tumble", runMode: mode, rolls, nat: null, res: null, fresh: [], bonus });
    timer = setInterval(() => document.querySelectorAll("#dbar .dsd b").forEach(b => { b.textContent = 1 + Math.floor(Math.random() * 20); }), 70);
    await dsWait(ms); clearInterval(timer);
  };
  try {
    await tumble(T.tumble);
    for (;;) {
      if (!alive()) return;
      const nat = dsPick(rolls, mode);
      sfx(nat === 20 ? "dsnat20" : nat === 1 ? "dsnat1" : "dsland"); if (nat === 20 || nat === 1) buzz([60, 40, 90]);
      dsSet({ step: "land", rolls, nat, bonus });
      await dsWait(T.land);
      const opts = dsRerolls(rerollsFor(c, { hasD20: true }), nat).filter(o => !(o.id === "hlf" && usedHlf));
      if (!opts.length) break;
      dsSet({ step: "choose", opts });
      const pickId = await new Promise(r => { APP._dsChoice = r; });
      if (pickId === "keep" || !alive()) break;
      if (pickId === "insp") { c.inspiration = false; save(); } else if (pickId === "hlf") usedHlf = true;
      rolls = rolls.map((v, i) => (i === rolls.indexOf(nat) ? rollDie(20) : v));
      await tumble(Math.round(T.tumble * 0.6));
    }
    if (!alive()) return;
    const nat = dsPick(rolls, mode), before = { ...c.deathSaves }, res = dsResolve(before, nat, bonus), fr = dsFresh(before, res);
    c.deathSaves = { success: res.success, fail: res.fail };
    save();
    dsSet({ step: "slot", res: res.kind, fresh: fr, nat, bonus });
    if (res.kind === "pass") sfx("dspass");
    fr.filter(f => f.side === "fail").forEach((f, i) => setTimeout(() => { sfx("dsskull"); buzz(80); }, i * T.gap * 1.0));
    if (res.kind === "fail") sfx("dsfail");
    await dsWait(T.slot + Math.max(0, fr.length - 1) * T.gap);
    if (!alive()) return;
    if (res.end === "dead") {
      sfx("gong"); buzz([200, 80, 300]);
      dsSet({ step: "end", end: "dead" });
      const veil = document.createElement("div"); veil.className = "dsveil"; document.body.appendChild(veil);
      await dsWait(T.end);
      checkDeath(c); save();
      setTimeout(() => veil.remove(), 600);
    } else if (res.end === "stable") {
      sfx("dsstable"); dsSet({ step: "end", end: "stable" }); await dsWait(T.end * 0.5);
    } else if (res.end === "revived") {
      sfx("dsrise"); dsSet({ step: "rise", end: "revived" }); await dsWait(calm ? 300 : 1200);
      if (!alive()) return;
      c.hp.cur = 1; c.deathSaves = { success: 0, fail: 0 }; save(); toast("Back up with 1 HP");
    }
  } finally {
    clearInterval(timer);
    if (checkDeath(c)) save();
    if (APP.char === c) { APP.ds = { mode: (APP.ds || {}).mode }; render(); } else APP.ds = {};
  }
}

// ---------------- HP ----------------
function hpDamageFor(amt) {
  const r = APP.hpRes;
  return r === "resist" ? Math.floor(amt / 2) : r === "vuln" ? amt * 2 : amt;
}
function updateHpPreview() {
  const p = document.getElementById("hp-preview"), input = document.getElementById("hp-amt");
  if (!p || !input) return;
  const amt = parseInt(input.value, 10);
  p.textContent = amt > 0 && APP.hpRes && APP.hpRes !== "normal" ? `Damage taken: ${amt} becomes ${hpDamageFor(amt)}` : "";
}
function applyHp(mode) {
  const input = document.getElementById("hp-amt");
  let amt = parseInt(input && input.value, 10);
  if (!amt || amt < 0) { toast("Type an amount first"); input && input.focus(); return; }
  amt = Math.min(amt, 9999);
  const c = APP.char, hp = c.hp;
  if (mode === "damage" && APP.hpRes && APP.hpRes !== "normal") {
    const taken = hpDamageFor(amt);
    if (taken <= 0) { toast(`Resistance cut ${amt} to 0 damage`); if (APP.modal && APP.modal.type === "hp") closeModal(); return; }
    toast(`${APP.hpRes === "resist" ? "Resisted" : "Vulnerable"}: ${amt} became ${taken}`);
    amt = taken;
  }
  APP._hpEvent = null;
  const hp0 = hp.cur + hp.temp, cur0 = hp.cur;
  if (mode === "damage") {
    APP._hpEvent = { dealt: amt, tempSoaked: Math.min(hp.temp, hp.cur > 0 ? amt : 0) };
    if (hp.cur <= 0) {
      const dead = hitWhileDown(c, amt);
      toast(amt >= hp.max ? "Massive damage: dead" : dead ? "Third failure: dead" : "Damage while down: one death save failure");
    } else {
      const fromTemp = Math.min(hp.temp, amt);
      hp.temp -= fromTemp;
      const rest = amt - fromTemp;
      const overflow = rest - hp.cur;
      hp.cur = Math.max(0, hp.cur - rest);
      if (hp.cur === 0) {
        c.concentration = null; APP.concPrompt = null;
        if (overflow >= hp.max) { c.deathSaves.fail = 3; toast("Massive damage: dead"); }
        else toast("0 HP: death saves");
      } else if (c.concentration && rest > 0) {
        const dc = Math.min(30, Math.max(10, Math.floor(amt / 2)));
        if (APP.prefs.concprompt) setTimeout(() => autoConcCheck(dc), 350);
        else toast(`Concentration check: Con save DC ${dc}`);
      }
    }
  } else if (mode === "heal") {
    if (hp.cur <= 0) c.deathSaves = { success: 0, fail: 0 };
    hp.cur = Math.min(hp.max, hp.cur + amt);
  } else {
    hp.temp = Math.max(hp.temp, amt);
    if (amt < hp.temp) toast("Temp HP don't stack \u2014 kept the higher amount");
  }
  if (inCombat() && APP.turn.stats) { if (mode === "damage") APP.turn.stats.taken += Math.max(0, hp0 - (hp.cur + hp.temp)) || 0; else if (mode === "heal") APP.turn.stats.healed += Math.max(0, hp.cur - cur0); }
  if (input) input.value = "";
  checkDeath(c);
  if (APP.modal && APP.modal.type === "hp") { save(); closeModal(); } else saveAndRender();
}

// ---------------- notes ledger ----------------
// After a save: the bar steps up from where it was, and letters fly to it from the note.
function nbSaveFx(body, oldPct, leveled) {
  const calm = reducedMotion() || APP.prefs.fxnote === false;
  const vis = el => el && el.getClientRects().length > 0;
  const fill = [...document.querySelectorAll(".nb-level .nb-bar i")].find(vis), bar = fill && fill.parentElement;
  const newW = fill ? fill.style.width : "";
  if (fill) { fill.classList.remove("grow"); fill.style.width = oldPct.toFixed(1) + "%"; void fill.offsetWidth; }
  const raise = () => { if (!fill) return; fill.classList.add("grow"); fill.style.width = leveled ? "100%" : newW; if (bar) { bar.classList.remove("pulse"); void bar.offsetWidth; bar.classList.add("pulse"); } };
  const settle = () => { if (fill && leveled) { fill.classList.remove("grow"); fill.style.width = newW; } };
  const from = document.getElementById("nb-md"), to = bar || document.getElementById("nb-foot");
  return flyLetters({ from, to, text: body, calm }).then(drew => {
    raise();
    return new Promise(r => setTimeout(r, calm ? 0 : 350)).then(() => { settle(); return drew; });
  });
}

let notesStore = localStorage; // swapped for the IndexedDB cache once it has opened
const nbCurrent = () => { const s = APP.nb; return s && s.data ? s.data.notes.find(n => n.id === s.sel) || null : null; };
function nbSave() { if (APP.nb && APP.nb.data && !notes.save(APP.nb.data, notesStore)) toast("Storage full"); }
// Levels come from saved notes only. Returns the badges this call earned.
function nbAward() {
  const s = APP.nb; if (!s || !s.data) return [];
  const chars = notes.stats(s.data.notes).chars, won = notes.awardBadges(s.data, chars);
  if (won.length) { nbSave(); s.levelUp = { won: won.map(b => b.id), last: won[won.length - 1].id, chars }; }
  syncNoteLevel(s.data);
  return won;
}
// The highest note level reached is kept on this device; it decides which looks are open.
function syncNoteLevel(data) {
  try { if (unl.noteLevelSet(localStorage, notes.levelInfo(data, notes.stats(data.notes).chars).level)) applyPrefs(); } catch (e) { /* level stays */ }
}
async function pdfNotes(list, name, label) {
  toast("Making PDF...");
  try { const r = await downloadNotesPdf(list, name, label); toast(r.lost ? "PDF saved. Some characters became ?" : list.length > 1 ? list.length + " notes saved as PDF" : "Note saved as PDF"); }
  catch (e) { console.error(e); toast("PDF failed. Check your connection"); }
}
// Leaving the editor for another note: a clean draft just closes, a changed one has to be saved or discarded first.
function nbLeaveEdit() { const s = APP.nb; if (!s || !s.edit) return true; if (nbDirty(s.edit)) { toast("Save or discard first"); return false; } s.edit = null; return true; }
function nbRefresh(parts) {
  const s = APP.nb; if (!s || !s.data || !inNotes()) return;
  const put = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  const n = nbCurrent();
  if (parts.cats) put("nb-cats", nbCats(APP));
  if (parts.list) put("nb-list", nbList(APP));
  if (parts.stats) put("nb-stats", nbStats(APP));
  if (parts.edit) put("nb-edit", nbEdit(APP));
  if (parts.foot) put("nb-foot", nbFoot(APP));
  const root = document.getElementById("nb"); if (root) root.dataset.sel = s.edit || n ? "1" : "0";
}

function nbPalRefresh() {
  const s = nbState(APP), tb = document.querySelector(".nb-rtb"); if (!tb) return;
  const old = document.querySelector(".nb-pal"); if (old) old.remove();
  tb.querySelectorAll("[data-a=nbPalette]").forEach(b => b.setAttribute("aria-expanded", b.dataset.k === s.pal ? "true" : "false"));
  if (s.pal) { const t = document.createElement("div"); t.innerHTML = nbEdit(APP).match(/<div class="nb-pal"[\s\S]*?<\/div>/)[0]; tb.after(t.firstChild); }
}
rich.init();
rich.hooks.edited = doc => { const e = APP.nb && APP.nb.edit; if (!e || !doc) return; e.draft.html = doc.innerHTML; e.touched = true; const f = document.getElementById("nb-foot"); if (f) f.textContent = nbFoot(APP); };
rich.hooks.checked = root => { const n = nbCurrent(); if (!n) return; const html = RD.sanitize(root.innerHTML); notes.edit(n, { html, body: RD.toMarkdown(html), n: RD.plainLen(html) }); nbSave(); };

// ---------------- backups ----------------
async function shareOrDownload(filename, text) {
  const mime = /\.md$/.test(filename) ? "text/markdown" : "application/json";
  const blob = new Blob([text], { type: mime });
  const p = platform();
  if ((p.ios || p.android) && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: mime });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: filename }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast("Backup saved to your downloads");
}
// File-name label for a full backup: character names that fit in 40 characters, then "+N" for the rest.
function backupLabel(chars) {
  const names = chars.map(c => String(c.name || "").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "")).filter(Boolean);
  if (!names.length) return "backup";
  let out = "", used = 0;
  for (const n of names) {
    const next = out ? out + "-" + n : n;
    if (next.length > 40) break;
    out = next; used++;
  }
  if (!used) { out = names[0].slice(0, 40); used = 1; }
  const more = names.length - used;
  return more > 0 ? (out ? out + "-" : "") + "+" + more : out;
}
function exportChars(ids, label) {
  const stamp = dateStamp();
  const safe = (label || "characters").replace(/[^\w-]+/g, "-").slice(0, 40);
  const payload = store.backupPayload(ids);
  if (!ids) { const d = notes.load(notesStore); if (d.notes.length) payload.notes = notes.exportData(d); }
  if (!ids) { const all = dmData.exportAll(); if (all.length) { payload.dmc = all; const m = all.find(c => c.id === "main"); if (m) payload.dm = { party: m.party, creatures: m.creatures }; } }
  if (!ids) { const x = collectExtra(); if (Object.keys(x).length) payload.extra = x; }
  shareOrDownload(`character-runner-${safe}-${stamp}.json`, JSON.stringify(payload, null, 1));
}
function importPrompt() {
  const fromGuide = !!(APP.modal && APP.modal.type === "restoreGuide");
  const input = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json,text/plain" });
  input.onchange = async () => {
    const f = input.files && input.files[0];
    if (!f) return;
    try {
      const text = await f.text();
      let chars = [];
      try { chars = store.parseImport(text); } catch (err) { if (!hasMore(text)) throw err; }
      chars.forEach(c => store.saveCharacter(store.normalize(c, APP.library)));
      try { const j = JSON.parse(text); if (j && j.notes) { const d = notes.load(notesStore); notes.mergeImport(d, j.notes); notes.save(d, notesStore); APP.nb = null; syncNoteLevel(d); } } catch (err) { /* notes are optional */ }
      const got = { characters: chars.length, campaigns: 0 };
      try { const j = JSON.parse(text); if (j && j.extra) { Object.assign(got, restoreExtra(j.extra)); APP.builds = BLD.load(); APP.marks = null; setRules(); } } catch (err) { /* builds and rulesets are optional */ }
      try { const j = JSON.parse(text); if (j && j.dmc) { got.campaigns = dmData.mergeAll(j.dmc); APP.dmm = null; } else if (j && j.dm) { const d = dmData.load(localStorage, "main"); dmData.mergeImport(d, j.dm); dmData.save(d, localStorage, "main"); } } catch (err) { /* DM data is optional */ }
      const pics = await importPortraits(store.parsePortraits(text)); await importImages(store.parseDmImages(text));
      toast(restoredText({ ...got, portraits: pics }));
      APP.modal = null; APP.screen = fromGuide ? "home" : "roster"; APP.char = null; store.setActiveId(null);
      render();
    } catch (e) { toast(e.message || "Couldn't read that file"); }
  };
  input.click();
}

// Redraw just the species list (keeps your place on the page) and the Next button
function spRefresh() {
  const r = document.getElementById("wizard-results");
  if (r && APP.createDraft) r.innerHTML = renderWizardResults(APP);
  if (APP.createDraft) refreshWizardChrome();
  applyPops();
}

// The moment a major choice is committed: scale + amber glow + sparks + chime + buzz (about 1.2s).
// With reduced motion it is a static outline instead of movement.
function celebrate() {
  requestAnimationFrame(() => {
    const calm = reducedMotion();
    mount.querySelectorAll(".sp-row.on .sp-thumb").forEach(el => {
      el.classList.add("achieve");
      if (!calm) for (let i = 0; i < 12; i++) {
        const sp = document.createElement("span"); sp.className = "spark";
        const a = i / 12 * 6.283, dist = 36 + Math.random() * 40;
        sp.style.setProperty("--x", Math.cos(a) * dist + "px"); sp.style.setProperty("--y", Math.sin(a) * dist + "px");
        el.appendChild(sp);
      }
      setTimeout(() => { el.classList.remove("achieve"); el.querySelectorAll(".spark").forEach(x => x.remove()); }, 1250);
    });
    sfx("confirm");
    if (APP.prefs.haptics !== "off" && navigator.vibrate) { try { navigator.vibrate([12, 40, 18]); } catch (e) { } }
  });
}

// ---------------- events ----------------
function bindEvents() {
  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  document.addEventListener("input", onInput);
  document.addEventListener("submit", onSubmit);
  document.addEventListener("keydown", playKeys);
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && APP.screen === "sheet" && APP.char && !APP.modal) { e.preventDefault(); ACTIONS.jumpOpen(); return; }
    if (!(APP.modal && APP.modal.type === "jump")) return;
    const n = (APP._jumpItems || []).length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); APP.jumpSel = n ? (APP.jumpSel + (e.key === "ArrowDown" ? 1 : n - 1)) % n : 0; const r = document.getElementById("results-jump"); if (r) { r.innerHTML = jumpResults(APP); const on = r.querySelector(".on"); if (on) on.scrollIntoView({ block: "nearest" }); } }
    else if (e.key === "Enter" && n) { e.preventDefault(); ACTIONS.jumpGo({ dataset: { i: String(APP.jumpSel) } }); }
  });
  document.addEventListener("scroll", e => { const t = e.target; if (t && t.classList && t.classList.contains("scscroll")) t.classList.toggle("past", t.scrollTop > 150); }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && APP.mobileSheetOpen) { APP.mobileSheetOpen = false; render(); } else if (e.key === "Escape" && APP.progressOpen) { APP.progressOpen = false; render(); } else if (e.key === "Escape" && APP.featUi && APP.featUi.open) { APP.featUi.open = null; render(); } else if (e.key === "Escape" && APP.hubOpen) { APP.hubOpen = false; render(); } else if (e.key === "Escape" && APP.modal) closeModal();
    else if (e.key === "Escape" && ["sheet", "roster", "notes", "rules", "rulesets"].includes(APP.screen) && !e.defaultPrevented && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "") && !(document.activeElement && document.activeElement.isContentEditable) && !document.getElementById("rcard") && !document.querySelector("#tour-root .tour, #tour-root [role=dialog]")) ACTIONS.navBack(); });
  window.addEventListener("popstate", () => {
    // Our own history.back() calls (ownBack) each leave a token; a popstate uses one up instead of acting as the Back button.
    const now = Date.now(); APP._own = (APP._own || []).filter(t => t > now);
    if (APP._own.length) { APP._own.shift(); return; }
    // A popup that opened a moment ago is not closed by a stray event (Android can deliver one late): put its history entry back.
    if (APP.modal && now - (APP._modalAt || 0) < 400) { try { history.pushState({ modal: true }, ""); } catch (e) { } return; }
    if (APP.modal) { APP.modal = null; render(); return; }
    // Back during character creation steps back one chapter instead of leaving the app
    if (APP.screen === "create" && APP.createDraft) { if (APP.createDraft.chapter > 0) ACTIONS.prevStep(); else toast("Your character is saved. Press Back again to leave."); return; }
    // System, browser and Android Back act like the header Back: one layer per press (see navBack).
    if (inApp()) ACTIONS.navBack();
  });

  // Phone: a horizontal swipe on the sheet moves to the next or previous sub-tab (see swipeTarget in swipe.js).
  let sw0 = null;
  document.addEventListener("touchstart", e => {
    const t = e.touches[0];
    sw0 = e.touches.length === 1 && swipeOk(APP, e.target) ? { x: t.clientX, y: t.clientY, at: Date.now(), target: e.target } : null;
  }, { passive: true });
  document.addEventListener("touchend", e => {
    const s = sw0; sw0 = null; if (!s || !e.changedTouches.length) return;
    const t = e.changedTouches[0], dir = swipeDir(t.clientX - s.x, t.clientY - s.y, Date.now() - s.at, s.x, innerWidth, hasHScroll(s.target));
    if (!dir) return;
    const tabs = [...document.querySelectorAll(".subtabs button[data-sub]")];
    const i = tabs.findIndex(b => b.getAttribute("aria-pressed") === "true"), next = tabs[i + dir];
    if (i >= 0 && next) next.click();
  }, { passive: true });
  document.addEventListener("touchcancel", () => { sw0 = null; }, { passive: true });

  // Hidden: hold a die for about a second.
  let holdTimer = null;
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest('[data-hold="egg"]');
    if (!b) return;
    holdTimer = setTimeout(() => { APP._suppressClick = true; openModal({ type: "slots" }); }, 900);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => document.addEventListener(ev, () => clearTimeout(holdTimer)));
  document.addEventListener("contextmenu", e => { if (e.target.closest(".diebtn")) e.preventDefault(); });
}

function onClick(e) {
  if (APP.playShowMenu && !(e.target.closest && e.target.closest(".psm"))) { APP.playShowMenu = false; render(); }
  const el = e.target.closest("[data-a]");
  if (!el) return;
  if (el.tagName === "SELECT") return; // a dropdown acts when its value changes, not when it is tapped open
  if (APP._suppressClick && el.dataset.hold === "egg") { APP._suppressClick = false; return; }
  const a = el.dataset.a;
  if (APP.screen === "sheet" && APP.char && APP.char.dead && !DEAD_OK.has(a)) { toast(`${APP.char.name} is dead. Revive them first.`); return; }
  if ((a === "closeModalBackdrop" || a === "closeProgressBackdrop" || a === "featCloseBackdrop") && e.target !== el) return;
  if (APP.prefs.wake && !wakeLock) syncWake();
  if (a !== "closeModalBackdrop" && a !== "closeProgressBackdrop" && a !== "featCloseBackdrop") feedback(el);
  if (GUARD[a] && el.dataset.sure !== "1") { const g = GUARD[a](el); if (g) { APP._rm = { act: a, data: { ...el.dataset, sure: "1" }, what: g.what, name: g.name, note: g.note }; APP._rmUnder = APP.modal || null; openModal({ type: "confirmRemove" }); return; } }
  const fn = ACTIONS[a];
  if (fn) fn(el, e);
}
// Destructive actions that ask first: each returns what to name, or null to go ahead.
const GUARD = {
  debugClear: () => ({ what: "debug", name: "debug changes", note: "AC, speed and other numbers return to the rules." }),
  deleteResource: () => { const r = APP.char.resources[APP.modal && APP.modal.i]; return r && { what: "counter", name: r.name || "this counter", note: "Its uses are lost." }; },
  dropFormula: el => ({ what: "formula", name: el.dataset.f, note: "" }),
  cbDelete: el => ({ what: "background", name: el.dataset.name, note: "Characters using it keep their copy." }),
  clearHistory: () => (APP.history || []).length > 3 ? { what: "history", name: "roll history", note: "" } : null
};

// DM tour steps name where to be ("dm:<tab>" or "dm:screen"); the mover redraws before the tour looks for its target.
tourHooks.go = spec => {
  if (!APP.dmm || APP.screen !== "dmmode" || !/^dm:/.test(spec)) return;
  const w = spec.slice(3), u = APP.dmm.ui;
  if (w !== "screen" && APP.modal && APP.modal.type === "dmScreen") closeModal();
  if (w === "screen") { u.tab = "combat"; if (!APP.modal || APP.modal.type !== "dmScreen") { render(); openModal({ type: "dmScreen" }); } return; } else u.tab = w === "bestiary" || w === "studio" ? w : "combat";
  render();
};
document.addEventListener("tour-end", e => { if (e.detail.fresh) toast("Silver accent unlocked"); render(); });

function onSubmit(e) {
  const form = e.target.closest("[data-form]");
  if (!form) return;
  e.preventDefault();
  if (form.dataset.form === "customRoll") ACTIONS.customRoll();
  if (form.dataset.form === "nbLink") ACTIONS.nbLinkGo();
  if (form.dataset.form === "unlock") tryUnlock(document.getElementById("f-pass").value);
}

function bindContext() {
  document.addEventListener("contextmenu", e => {
    const el = e.target.closest && e.target.closest("[data-ctx-item]");
    if (el) { e.preventDefault(); openModal({ type: "itemMenu", id: el.dataset.ctxItem }); }
  });
  let t = 0, startEl = null;
  document.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") return;
    const el = e.target.closest && e.target.closest("[data-ctx-item]");
    if (!el || (e.target.closest && e.target.closest(".bag-menu"))) return;
    startEl = el; APP._lpFired = false;
    t = setTimeout(() => { APP._lpFired = true; try { navigator.vibrate && navigator.vibrate(12); } catch (x) {} openModal({ type: "itemMenu", id: el.dataset.ctxItem }); }, 450);
  }, true);
  const cancel = () => { if (t) { clearTimeout(t); t = 0; } startEl = null; };
  ["pointerup", "pointermove", "pointercancel"].forEach(ev => document.addEventListener(ev, cancel, true));
  // swallow the click that follows a long-press so it doesn't also open the menu
}


function randomGear(d) {
  for (const g of gearChoices(APP, d)) if (!g.fixed && !d.picks[g.id]) d.picks[g.id] = g.options[Math.floor(Math.random() * g.options.length)];
}
function clearPicks(d, prefix) { Object.keys(d.picks || {}).forEach(k => { if (k.startsWith(prefix)) delete d.picks[k]; }); }
// A whole random draft: class, species, background, scores, and the details nobody wants to type. Anything the player already
// typed (and `keep`) stays. `constraints` pins class/species/background.
function randomFill(d, gen, constraints = {}, keep = {}) {
  const any = l => l[Math.floor(Math.random() * l.length)];
  const typed = { name: keep.name === false ? "" : cleanName(d.name), alignment: d.alignment, appearance: (d.appearance || "").trim(), backstory: (d.backstory || "").trim() };
  gen(d, APP, constraints);
  d.name = typed.name || randomName(d);
  d.alignment = typed.alignment || randomAlign();
  d.appearance = typed.appearance || randomLook();
  d.backstory = typed.backstory || randomStory(d);
  d.query = "";
}
// The random screen: roll everything not locked (or only one part), then apply the chosen way of setting scores.
function rndRun(only) {
  const d = APP.createDraft, r = APP.rnd, c = {};
  ["class", "species", "background"].forEach(k => { if (only ? k !== only : r.lock[k]) c[k] = d[k]; });
  randomFill(d, generateRandom, c, { name: r.lock.name });
  if (r.scores === "roll") rollAndLock(d); else if (r.scores === "standard") applyStandardArray(d, APP);
  d.mode = "generate";
}
function openBuilderWith(d, chapter) {
  APP.createDraft = d; APP.spUi = spUiDefault(); APP.featUi = featUiDefault(); APP.progressOpen = false; APP.mobileSheetOpen = false; APP.screen = "create";
  d.chapter = Math.max(0, Math.min(chapter, reachIndex(APP, d)));
  try { history.pushState({ cx: 1 }, ""); } catch (e) { }
  render(); window.scrollTo(0, 0);
}
function loadText(text) {
  try { APP.load.preview = readShared(text, APP, store.parseImport); APP.load.error = ""; }
  catch (e) { APP.load.preview = null; APP.load.error = e.message || "Could not read that."; APP.load.text = String(text || "").length < 4000 ? text : ""; }
  render(); window.scrollTo(0, 0);
}
function templateFile(d) { const p = templatePayload(d, cleanName(d.name) || `${d.species || ""} ${d.class || "character"}`.trim()); const safe = p.name.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "template"; return { p, safe }; }

const anyOf = l => l[Math.floor(Math.random() * l.length)];
const randomAlign = () => anyOf(ALIGNMENTS);
const randomLook = () => `${anyOf(["Tall and lean", "Short and sturdy", "Broad-shouldered", "Slight and quick", "Weathered and wiry"])}, with ${anyOf(["close-cropped", "braided", "wild", "silver-streaked", "dark and tied-back"])} hair and ${anyOf(["a scar across one brow", "ink-stained fingers", "a crooked grin", "calloused hands", "mismatched eyes"])}.`;
const randomStory = d => `A ${String(d.background || "wanderer").toLowerCase()} turned adventurer, ${(d.name || "they").split(" ")[0]} left home ${anyOf(["after a debt came due", "chasing a rumor", "to keep a promise", "when the harvest failed", "with nothing left to lose"])}. ${anyOf(["Blunt and loyal", "Curious to a fault", "Wary of strangers but fiercely protective of friends", "Cheerful, even when it is unwise", "Quiet, watchful and slow to trust"])}.`;
// Species-aware name (namegen.js). The seed counter starts random per session and steps on every roll; the same seed always gives the same name.
function randomName(d) {
  d = d || APP.createDraft || {};
  const sp = (APP.library.species || []).find(x => x.name === d.species), vd = sp && variantDef(sp, APP.library, APP.campaign);
  const variant = vd ? [].concat((d.picks || {})[vd.id] || [])[0] : "";
  APP._nameSeed = (APP._nameSeed == null ? Math.floor(Math.random() * 2147483647) : APP._nameSeed) + 1;
  return APP._nameLast = generateName(d.species || "", { seed: APP._nameSeed, variant });
}
// Roll a name into the draft; a name the player typed is only replaced after asking.
function rollNameInto(d) {
  const typed = cleanName(d.name), mine = typed && typed !== APP._nameLast;
  const run = () => { d.name = randomName(d); render(); };
  if (mine) { APP._ask = { title: "Replace name?", body: "The typed name is replaced.", yes: "Replace", no: "Keep mine", run }; openModal({ type: "confirmAsk" }); } else run();
}

const RND_FIELDS = ["subclass", "style", "order", "language", "expertise", "mastery", "options", "cantrips", "spells"];
function refreshWizardChrome() {
  const d = APP.createDraft;
  const v = validateChapter(chapterId(d), d, APP), id = chapterId(d), last = d.chapter === CHAPTERS.length - 1;
  const btn = mount.querySelector(".stickybar .btnrow .pri");
  const prim = cxPrimary(APP, d, id, v, last);
  if (btn) { const tmp = document.createElement("div"); tmp.innerHTML = prim; const nb = tmp.firstElementChild; if (nb && (btn.dataset.a !== nb.dataset.a || btn.dataset.name !== nb.dataset.name || btn.className !== nb.className || btn.textContent !== nb.textContent)) btn.replaceWith(nb); }
  const why = document.getElementById("wizard-why");
  if (why) why.textContent = v.valid || prim.includes("cxChoose") ? "" : v.reasons.join(" ");
  const fin = finalAbilities(APP, d);
  ABILITIES.forEach(a => {
    const s = mount.querySelector(`[data-final="${a}"]`);
    if (s) s.textContent = `${fin[a] !== d.base[a] ? "\u2192 " + fin[a] + " " : ""}(${fmtMod(abilityMod(fin[a]))})`;
  });
  const left = document.getElementById("cx-pbleft"); if (left) left.textContent = PB_BUDGET - pbSpent(d);
  const nm = document.getElementById("cx-name"); if (nm) { nm.textContent = d.name.trim() || "Unnamed adventurer"; nm.classList.toggle("empty", !d.name.trim()); }
  cxRefreshSheet(APP);
  saveDraft(d);
}

// Play Mode keyboard shortcuts (laptop). Settings > Keyboard shortcuts turns them off.
function playKeys(e) {
  if (APP.char && APP.char.dead) return;
  if (APP.screen !== "sheet" || APP.prefs.keys === false || APP.modal || rollStageOpen() || rollCardOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (APP.sheetTab !== "stats" || APP.classicSub !== "play") return;
  const t = e.target, typing = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
  if (typing) { if (e.key === "Escape" && t.id === "pm-q") { t.blur(); } return; }
  const k = e.key;
  const ids = () => [...document.querySelectorAll(".pm-list [data-row]")].map(r => r.dataset.row);
  if (k === "/") { e.preventDefault(); const q = document.getElementById("pm-q"); if (q) q.focus(); return; }
  if (k === "j" || k === "k") {
    const list = ids(); if (!list.length) return;
    const cur = document.querySelector(".pm-list .row.sel"), i = cur ? list.indexOf(cur.dataset.row) : -1;
    APP.playSel = list[Math.max(0, Math.min(list.length - 1, i + (k === "j" ? 1 : -1)))]; e.preventDefault(); render();
    const row = document.querySelector(".pm-list .row.sel"); if (row) row.scrollIntoView({ block: "nearest" }); return;
  }
  if (k === "Enter" && t && !/^(BUTTON|A)$/.test(t.tagName)) {
    const cur = document.querySelector(".pm-list .row.sel"); if (cur) { e.preventDefault(); ACTIONS.playUse({ dataset: { id: cur.dataset.row } }); } return;
  }
  if (k === "n") { ACTIONS.turnNext(); return; }
  if (k === "1" || k === "2" || k === "3") { ACTIONS.turnPip({ dataset: { k: { 1: "Action", 2: "Bonus", 3: "Reaction" }[k] } }); }
}
// The header shows HP and AC only while the status card is off screen (or not on this page).
// A crowded effect bar keeps only the icons.
function syncCondbar() {
  document.querySelectorAll(".condbar").forEach(el => {
    el.classList.remove("compact");
    const first = el.querySelector(".chip"); if (!first) return;
    if (el.scrollWidth > el.clientWidth + 1 || el.offsetHeight > first.offsetHeight * 1.8) el.classList.add("compact");
  });
}
// The dashboard row pins under the sheet bar once it would scroll away: the same card collapses to AC and HP.
// `.statsent` (zero height, before the card) marks where the card would sit; the margin keeps the page from jumping.
const PIN_H = 56;
function syncVitals() {
  const bar = document.querySelector(".sheetbar"), wrap = document.querySelector(".statwrap"), sent = document.querySelector(".statsent");
  if (!bar || !wrap || !sent) return;
  // App text size is a CSS zoom on body: rects come back in screen px, CSS values are scaled again, so offsets are divided by it.
  const zm = parseFloat(getComputedStyle(document.body).zoom) || 1;
  const top = Math.floor(bar.getBoundingClientRect().bottom);
  const topCss = Math.floor(top / zm);
  if (wrap.style.getPropertyValue("--sbt") !== topCss + "px") wrap.style.setProperty("--sbt", topCss + "px");
  const nat = sent.getBoundingClientRect().top + (parseFloat(getComputedStyle(wrap).marginTop) || 0);
  // Collapses after 80px of scrolling past the header, and expands again as soon as the card is back under it.
  const want = nat < top - (wrap.classList.contains("pinned") ? 0 : 80) && !wrap.querySelector("#dbar");
  if (want === wrap.classList.contains("pinned")) return;
  if (want) { wrap.style.setProperty("--sdelta", Math.max(0, Math.round(wrap.getBoundingClientRect().height / zm) - PIN_H) + "px"); wrap.classList.add("pinned"); }
  else { wrap.classList.remove("pinned"); wrap.style.removeProperty("--sdelta"); }
}
// Typing an XP amount previews it on the bar (nothing is stored until Add).
function xpPreviewDom() {
  const c = APP.char, bar = document.getElementById("xp-bar"), inp = document.getElementById("xp-add");
  if (!c || !bar || !inp) return;
  const p = xpPreview(c.level, c.xp || 0, inp.value), gain = document.getElementById("xp-gain"), lab = document.getElementById("xp-lab");
  if (!p.gain) { gain.style.width = "0"; lab.hidden = true; bar.classList.remove("lvl"); return; }
  gain.style.left = p.startPct + "%"; gain.style.width = Math.max(0, p.endPct - p.startPct) + "%";
  lab.hidden = false; lab.textContent = "+" + p.gain.toLocaleString() + " XP" + (p.crosses ? " \u00b7 Level " + p.reached : "");
  lab.style.left = Math.max(14, Math.min(86, (p.startPct + p.endPct) / 2)) + "%";
  bar.classList.toggle("lvl", p.crosses);
}
function onInput(e) {
  const el = e.target, ds = el.dataset;
  if (el.id === "xp-add") { xpPreviewDom(); return; }
  if (el.id === "f-name" && APP.createDraft) { APP.createDraft.name = el.value; refreshWizardChrome(); return; }
  if (el.id === "del-name") { const go = document.getElementById("del-go"); if (go) go.disabled = el.value.trim().toLowerCase() !== String(APP.char && APP.char.name || "Unnamed").trim().toLowerCase(); return; }
  if ((ds.dmf === "rwxp" || ds.dmf === "rwgp") && APP.dmm) { ACTIONS.dmRwLive(el); return; }
  if (el.id === "dm-q" && APP.dmm) { APP.dmm.ui.q = el.value; APP.dmm.ui.limit = 40; render(); return; }
  if (ds.fpq && APP.modal && APP.modal.type === "featPick") { APP.modal.q = el.value; render(); const f = document.getElementById("fp-q"); if (f) { f.focus(); f.setSelectionRange(el.value.length, el.value.length); } return; }
  if (el.id === "pm-q") { APP.playQ = el.value; render(); return; }
  if (el.id === "st-q") { APP.stQ = el.value; render(); return; }
  if (el.id === "sp-q") { APP.spQ = el.value; render(); return; }
  if (el.dataset.wal) { if (APP.modal && APP.modal.type === "wallet") { const v = el.value.replace(/[^\d-]/g, "").replace(/(?!^)-/g, "").slice(0, 9); APP.modal.d[el.dataset.wal] = v; render(); } return; }
  if (el.id === "bag-q") { APP.bagQ = el.value; render(); return; }
  if (el.id === "f-formula") { APP.diceFormula = el.value; return; }
  if (el.id === "hp-amt") { updateHpPreview(); return; }
  if (ds.prefRange) {
    APP.prefs[ds.prefRange] = parseInt(el.value, 10) || 0; savePrefs(); setVolume(APP.prefs.vol);
    const h = el.closest(".setrow") && el.closest(".setrow").querySelector(".sethint");
    if (h) h.textContent = APP.prefs.vol + "%";
    return;
  }
  if (ds.rndName != null && APP.createDraft && APP.rnd) { APP.createDraft.name = el.value; APP.rnd.lock.name = !!cleanName(el.value); return; }
  if (ds.loadName != null && APP.load && APP.load.preview && APP.load.preview.draft) { APP.load.preview.draft.name = el.value; return; }
  if (ds.rsName != null && APP.rs) { ACTIONS.rsRename(el.value); return; }
  if (ds.query === "rsq" && APP.rs) { APP.rs.q = el.value; render(); return; }
  if (ds.query === "homeq") { APP.homeQ = el.value; const g = document.getElementById("home-grid"); if (g) g.innerHTML = homeGrid(APP); return; }
  if (ds.query === "dmq" && APP.dm) { APP.dm.q = el.value; const l = document.getElementById("dm-list"); if (l) l.innerHTML = dmListHtml(APP); else render(); return; }
  if (ds.setSearch) {
    const q = el.value.trim().toLowerCase();
    const x = document.querySelector(".setx"); if (!x) return;
    let any = false;
    x.querySelectorAll(".setsec").forEach(sec => {
      let n = 0;
      sec.querySelectorAll(".setrow").forEach(r => { const hit = !q || (r.dataset.s || "").includes(q); r.classList.toggle("hide", !hit); if (hit) n++; });
      sec.classList.toggle("hit", !!q && n > 0);
      if (n) any = true;
    });
    x.classList.toggle("searching", !!q);
    const em = document.getElementById("set-empty"); if (em) em.classList.toggle("hide", any || !q);
    return;
  }
  if (ds.draftAbility && APP.createDraft) {
    const v = parseInt(el.value, 10);
    if (!isNaN(v)) { APP.createDraft.base[ds.draftAbility] = Math.max(1, Math.min(30, v)); APP.createDraft.scoresSet = true; }
    if (APP.createDraft.pointBuy) { APP.createDraft.pointBuy = false; document.querySelectorAll(".cx-pb, .cx-budget").forEach(e => e.remove()); }
    refreshWizardChrome(); return;
  }
  if (ds.phys && APP.char) { APP.char.phys = { ...(APP.char.phys || {}), [ds.phys]: el.value.slice(0, 40) }; save(); return; }
  if (ds.draftText && APP.createDraft) { APP.createDraft[ds.draftText] = el.value; refreshWizardChrome(); return; }
  if (ds.pickText && APP.createDraft) { APP.createDraft.picks[ds.pickText] = el.value; refreshWizardChrome(); return; }
  if (ds.query === "wizard") { APP.createDraft.query = el.value; const r = document.getElementById("wizard-results"); if (r) r.innerHTML = renderWizardResults(APP); return; }
  if (ds.query === "picker") {
    APP.pickerQuery = el.value;
    const r = document.getElementById("results-picker");
    if (r) r.innerHTML = (APP.modal ? APP.modal.picker === "spells" : APP.sheetTab === "spellgl") ? renderBrowseResults(APP, detailFor) : renderGearResults(APP, APP.modal.picker);
    return;
  }
  if (ds.query === "scribe") { APP.scQ = el.value; const r = document.getElementById("results-scribe"); if (r) r.innerHTML = scribeResults(APP); return; }
  if (ds.query === "spprep") { APP.spPQ = el.value; const r = document.getElementById("results-spprep"); if (r) r.innerHTML = prepResults(APP); return; }
  if (ds.query === "fx") { APP.fxQ = el.value; const r = document.getElementById("fx-list"); if (r && APP.char) r.innerHTML = fxListHtml(APP, APP.char); return; }
  if (ds.query === "cxshop") { APP.cxShopQuery = el.value; const r = document.getElementById("results-cxshop"); if (r) r.innerHTML = renderCxShopResults(APP); return; }
  if (ds.query === "ft") { ftState(APP).q = el.value; const r = document.getElementById("results-ft"); if (r) r.innerHTML = ftResults(APP, APP.char); return; }
  if (ds.query === "shop") { APP.shopQuery = el.value; const r = document.getElementById("results-shop"); if (r) r.innerHTML = renderShopResults(APP); return; }
  if (ds.query === "lvl" && APP.lvl) { APP.lvl.query = el.value; const r = document.getElementById("lvl-results"); if (r) r.innerHTML = renderLevelResults(APP); return; }
  if (el.id === "jump-q") { APP.jumpQ = el.value; APP.jumpSel = 0; const r = document.getElementById("results-jump"); if (r) r.innerHTML = jumpResults(APP); return; }
  if (ds.query === "rules") { APP.rulesQuery = el.value; glState(APP).limit = 150; glRefresh({ tabs: 1, filters: 1, list: 1 }); return; }
  if (ds.query === "notes") { nbState(APP).q = el.value; nbRefresh({ list: 1 }); return; }
  if (ds.nb === "title" && inNotes()) {
    const e = APP.nb && APP.nb.edit; if (!e) return;
    e.draft.title = el.value; nbRefresh({ foot: 1 }); return;
  }
  if (ds.nb === "camp" && inNotes()) { const e = APP.nb && APP.nb.edit; if (e) e.draft.camp = el.value; return; }
  // Text on the sheet saves on every keystroke, so closing the app mid-sentence loses nothing.
  if (ds.field && APP.char && ["notes", "profsText", "languages", "classFeatureNotes", "alignment", "appearance", "backstory", "allies"].includes(ds.field)) { APP.char[ds.field] = el.value; save(); return; }
  if (ds.itemNotes != null && APP.char) { const it = APP.char.inventory[+ds.itemNotes]; if (it) { it.notes = el.value; save(); } return; }
  if (ds.modal && APP.modal) { APP.modal[ds.modal] = el.value; return; }
}

function onChange(e) {
  const el = e.target, ds = el.dataset, c = APP.char;
  if (ds.nbstyle != null && inNotes()) { rich.run(el.value); return; }
  if (ds.nb === "cat" && inNotes()) { const e = APP.nb && APP.nb.edit; if (e) e.draft.cat = el.value; return; }
  if (ds.nb === "campsel" && inNotes()) { nbState(APP).campSel = el.value; render(); return; }
  if (ds.nb === "sort" && inNotes()) { nbState(APP).sort = el.value; nbRefresh({ list: 1 }); return; }
  if (ds.spFile != null && el.files && el.files[0]) {
    const f = el.files[0], name = ds.spFile;
    savePortrait(name, f).then(saved => { spRefresh(); toast(saved ? `Image saved for ${name}` : `Showing for now, but this browser would not save it`); },
      err => toast(err.message || "Couldn't use that image"));
    return;
  }
  if (ds.dmcFile != null && el.files && el.files[0]) { ACTIONS.dmImportFile(el.files[0]); el.value = ""; return; }
  if (ds.dmf != null) { ACTIONS.dmField(el); return; }
  if (ds.dmFile != null && el.files && el.files[0]) { ACTIONS.dmImportFile(el.files[0]); el.value = ""; return; }
  if (ds.bFile != null && el.files && el.files[0]) { el.files[0].text().then(t => { const ta = document.getElementById("b-imp"); if (ta) ta.value = t.slice(0, 60000); }); el.value = ""; return; }
  if (ds.ldFile != null && el.files && el.files[0]) { el.files[0].text().then(t => { const ta = document.getElementById("ld-imp"); if (ta) ta.value = t.slice(0, 60000); }); el.value = ""; return; }
  if (ds.loadFile != null && el.files && el.files[0]) { el.files[0].text().then(t => loadText(t), () => { APP.load.error = "Could not open that file."; render(); }); el.value = ""; return; }
  if (ds.dmPick != null) { const inp = el.parentElement && el.parentElement.querySelector("input"); if (inp && el.value) { inp.value = el.value; } el.value = ""; return; }
  if (ds.dmBulk != null && APP.dm) { ACTIONS.dmBulkSet(ds.kind, ds.key, el.value); return; }
  // a <select> that names an action (e.g. Sort) runs it on change
  if (el.tagName === "SELECT" && ds.a && ACTIONS[ds.a]) { ACTIONS[ds.a](el); return; }
  if (ds.cb != null && APP.customBg) {
    const cb = APP.customBg, k = ds.cb, v = el.value;
    if (/^ab\d$/.test(k)) cb.abilities[+k[2]] = v; else if (/^sk\d$/.test(k)) cb.skills[+k[2]] = v; else cb[k] = v;
    render(); return;
  }
  if (ds.gearPick && APP.createDraft) { if (el.value) APP.createDraft.picks[ds.gearPick] = el.value; else delete APP.createDraft.picks[ds.gearPick]; render(); return; }
  if (ds.draft && APP.createDraft) { APP.createDraft[ds.draft] = el.value; if (ds.draft === "plus2" && APP.createDraft.plus1 === el.value) APP.createDraft.plus1 = ""; render(); return; }
  if (ds.draftAbility) { render(); return; }
  if (!c) return;
  if (ds.ac) {
    const v = el.value.trim();
    if (ds.ac === "armorName") c.ac.armorName = v;
    else if (ds.ac === "dexCap") c.ac.dexCap = v === "" ? null : Number(v);
    else c.ac[ds.ac] = Number(v) || 0;
    save(); afterFieldChange(el); return;
  }
  if (ds.itemField && APP.modal && APP.modal.type === "item") {
    const it = itemById(c, APP.modal.id), v = el.value, f = ds.itemField;
    if (f === "name") it.name = v.trim() || it.name;
    else if (f === "qty") it.qty = Math.max(0, parseInt(v, 10) || 0);
    else if (f === "weight") { const w = parseFloat(v); if (v.trim() === "" || !Number.isFinite(w) || w < 0) { delete it.weight; delete it.wset; } else { it.weight = Math.round(Math.min(w, 99999) * 100) / 100; it.wset = true; } }
    else if (f === "slot") { if (v === "none") it.slot = "none"; else it.slot = v; }
    else if (f === "armorType") { if (v) it.armor = { type: v }; else delete it.armor; }
    else it[f] = parseInt(v, 10) || 0;
    recheckEquipped(); save(); afterFieldChange(el); return;
  }
  if (ds.weaponField && APP.modal && APP.modal.type === "item") {
    const w = itemById(c, APP.modal.id).weapon, f = ds.weaponField, v = el.value;
    w[f] = f === "magic" ? parseInt(v, 10) || 0 : f === "ability" ? (v || null) : v;
    recheckEquipped(); save(); afterFieldChange(el); return;
  }
  if (ds.dbg) {
    const t = ds.dbg, d = deriveCharacter(c), want = parseInt(el.value, 10); if (!Number.isFinite(want)) return;
    const cur = { ac: d.ac, speed: d.speed, init: d.initiative, pp: d.passivePerception, "hp.max": c.hp.max, "spell.dc": d.spellInfo && d.spellInfo.dc, "spell.atk": d.spellInfo && d.spellInfo.attackBonus }[t];
    if (cur == null) return;
    const old = (c.custom || []).filter(x => x.kind === "debug" && x.t === t), base = cur - old.reduce((s, x) => s + x.v, 0);
    c.custom = (c.custom || []).filter(x => !(x.kind === "debug" && x.t === t));
    if (want !== base) c.custom.push({ id: store.newId(), t, v: want - base, label: "Debug", kind: "debug" });
    syncHp(c); c.hp.cur = Math.min(c.hp.cur, c.hp.max); saveAndRender(); return;
  }
  if (ds.coin) { c.coins[ds.coin] = Math.max(0, parseInt(el.value, 10) || 0); save(); return; }
  if (ds.editAbility) { c.abilities[ds.editAbility] = Math.max(1, Math.min(30, parseInt(el.value, 10) || 10)); save(); afterFieldChange(el); return; }
  if (ds.edit) {
    const v = el.value;
    if (ds.edit === "name") c.name = v.trim() || c.name;
    else if (ds.edit === "maxhp") { const want = Math.max(1, parseInt(v, 10) || c.hp.max); c.hp.adjust = (c.hp.adjust || 0) + (want - c.hp.max); syncHp(c); c.hp.cur = Math.min(c.hp.cur, c.hp.max); }
    else if (ds.edit === "speed" || ds.edit === "initBonus") c[ds.edit] = parseInt(v, 10) || 0;
    else c[ds.edit] = v;
    save(); afterFieldChange(el); return;
  }
  if (ds.modalSel && APP.modal) { (APP.modal.sel = APP.modal.sel || {})[ds.modalSel] = el.value; return; }
  if (ds.modal && APP.modal) { APP.modal[ds.modal] = el.value; return; }
}

// After a typed field changes, redraw without destroying the box the person
// is clicking into next (that swallowed their click and felt like a freeze).
const isTextish = el => el && ((el.tagName === "INPUT" && !["checkbox", "radio", "button", "submit"].includes(el.type)) || el.tagName === "TEXTAREA");
function afterFieldChange(el) {
  if (modalRoot.contains(el)) {
    if (isTextish(el)) {
      renderBehind();
      const h = modalRoot.querySelector(".modal-head h2");
      if (h && APP.modal?.type === "item") { const it = itemById(APP.char, APP.modal.id); if (it) h.textContent = it.name; }
    } else render();
    return;
  }
  if (isTextish(el)) queueRender(); else render();
}
function renderBehind() {
  if (APP.screen === "sheet" && APP.char) mount.innerHTML = renderSheet(APP);
  rollRoot.innerHTML = APP.screen === "sheet" ? renderRollCard(APP) : "";
}
let pendingRender = false;
function queueRender() { pendingRender = true; setTimeout(flushRender, 0); }
function flushRender() {
  if (!pendingRender) return;
  const ae = document.activeElement;
  if (isTextish(ae) && mount.contains(ae)) return; // still typing somewhere on the page; wait
  pendingRender = false; render();
}
document.addEventListener("focusout", () => setTimeout(flushRender, 0));

// ---------------- actions ----------------
// Shop helpers: give the character a shop row (a kit gives every part), snapshot/restore for Undo.
function grantRow(c, row, qty) {
  const L = APP.library, C = APP.campaign, refs = { weapons: allWeapons(L, C), items: allItems(L, C) };
  const give = (name, q, magic) => {
    const same = c.inventory.find(i => i.name === name && !i.notes && !slotOf(c, i.id));
    if (same && !magic) same.qty += q;
    else if (magic) for (let k = 0; k < q; k++) c.inventory.push(makeItem(name, refs, store.newId));
    else { const it = makeItem(name, refs, store.newId); it.qty = q; c.inventory.push(it); }
  };
  if (row.kit) row.parts.forEach(p => give(p.name, p.qty * qty, p.row.magic)); else give(row.name, qty, row.magic);
}
const shopSnap = c => ({ coins: { ...c.coins }, inv: c.inventory.map(i => ({ ...i })), shop: JSON.parse(JSON.stringify(SD.shopOf(c))) });
function shopRestore(c, b) { c.coins = b.coins; c.inventory = b.inv; c.shop = b.shop; saveAndRender(); }
function keepY(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }

// Save a shop kit into the character's loadouts (once); worn slots are guessed from what each piece fits.
function saveKit(kitId) {
  const c = APP.char, kit = kitLoadouts(APP).find(k => k.from === "kit:" + kitId); if (!kit) return null;
  const have = loadoutsOf(c), same = have.find(l => l.from === kit.from); if (same) return same;
  if (have.length >= LD.MAX_LOADOUTS) { toast(`${LD.MAX_LOADOUTS} loadouts max`); return null; }
  const L = APP.library, C = APP.campaign, refs = { weapons: allWeapons(L, C), items: allItems(L, C) }, ghost = { equipment: {}, inventory: [] };
  const fitsFn = (name, slot) => { if (slot === "ranged" && !/bow|sling|blowgun/i.test(name)) return false; try { return fitsOk(makeItem(name, refs, store.newId), slot, ghost); } catch (e) { return false; } };
  const names = LD.autoSlots(kit.items.map(x => x.name), fitsFn);
  const l = { id: "ld" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: kit.name, blurb: kit.blurb, src: "mine", from: kit.from, names, items: kit.items, eq: {} };
  c.loadouts = [...have, l]; return l;
}

const ACTIONS = {
  // roster
  newCharHome() { APP.startFrom = "home"; ACTIONS.newChar(); },
  newChar() { APP.screen = "start"; render(); window.scrollTo(0, 0); },
  startBack() { APP.screen = APP.startFrom === "home" ? "home" : "roster"; APP.startFrom = null; render(); window.scrollTo(0, 0); },
  startMenu() { APP.screen = "start"; APP.load = null; render(); window.scrollTo(0, 0); },
  startManual() { clearDraft(); APP.createDraft = blankDraft(); APP.spUi = spUiDefault(); APP.featUi = featUiDefault(); APP.progressOpen = false; APP.mobileSheetOpen = false; APP.screen = "create"; try { history.pushState({ cx: 1 }, ""); } catch (e) { } render(); window.scrollTo(0, 0); },
  startRandom() { clearDraft(); APP.createDraft = blankDraft(); APP.rnd = rndDefault(); APP.spUi = spUiDefault(); APP.featUi = featUiDefault(); rndRun(); APP.screen = "random"; render(); window.scrollTo(0, 0); },
  startLoad() { clearDraft(); APP.load = loadDefault(); APP.screen = "load"; render(); window.scrollTo(0, 0); },
  rndPick(el) { const d = APP.createDraft, k = el.dataset.k; if (!el.value) return; d[k] = el.value; APP.rnd.lock[k] = true; rndRun(); render(); },
  rndLock(el) { const r = APP.rnd, k = el.dataset.k; r.lock[k] = !r.lock[k]; render(); },
  rndReroll(el) { rndRun(el.dataset.k); render(); },
  rndAgain() { rndRun(); render(); toast("Rolled again. Locked parts stayed"); },
  rndName() { rollNameInto(APP.createDraft); },
  rndScores(el) {
    const d = APP.createDraft; APP.rnd.scores = el.dataset.v;
    if (el.dataset.v === "roll") rollAndLock(d); else if (el.dataset.v === "standard") applyStandardArray(d, APP); else if (!applySuggestedArray(d, APP)) applyStandardArray(d, APP);
    render();
  },
  rndBuilder() { openBuilderWith(APP.createDraft, CHAPTERS.length - 1); },
  async tplSave() {
    const d = APP.createDraft; if (!d) return;
    const { p, safe } = templateFile(d); await shareOrDownload(`template-${safe}-${dateStamp()}.json`, JSON.stringify(p, null, 1)); toast("Template saved");
  },
  async tplCopy() {
    const d = APP.createDraft; if (!d) return;
    try { await navigator.clipboard.writeText(templateCode(templateFile(d).p)); toast("Code copied"); } catch (e) { toast("Copy failed. Use Save"); }
  },
  loadCode() { loadText((document.getElementById("load-code") || {}).value); },
  loadBack() { APP.load = loadDefault(); render(); },
  loadEdit() { const p = APP.load.preview; if (p && p.type === "template") openBuilderWith(p.draft, p.draft.chapter); },
  loadCreate() { const p = APP.load.preview; if (!p || p.type !== "template") return; APP.createDraft = p.draft; APP.spUi = spUiDefault(); APP.featUi = featUiDefault(); ACTIONS.finishCreate(); },
  loadAdd() {
    const p = APP.load.preview; if (!p || p.type !== "characters") return;
    p.chars.forEach(c => store.saveCharacter(store.normalize({ ...c, id: store.newId() }, APP.library)));
    toast(`Added ${p.chars.length} character${p.chars.length === 1 ? "" : "s"}`);
    APP.load = null; APP.screen = "roster"; render(); window.scrollTo(0, 0);
  },
  importGandork() {
    if (!APP.seedGandork) return;
    const c = store.normalize(APP.seedGandork, APP.library);
    if (store.listCharacters().some(x => x.id === c.id)) c.id = store.newId(); // never overwrite a saved Gandork
    store.saveCharacter(c);
    toast("Added Gandork"); render();
  },
  importRylan() {
    if (!APP.seedRylan) return;
    const c = store.normalize(APP.seedRylan, APP.library); store.saveCharacter(c);
    toast("Added Rylan"); ACTIONS.openChar({ dataset: { id: c.id } });
  },
  helpOpen() {
    if (APP.roll || tourActive()) return;
    const sc = (hintModal() || hintScreen());
    if (!sc || !forceHint(sc)) toast("No hints here");
  },
  helpIntroGo() { try { localStorage.setItem(LS_HELP_INTRO, String(Date.now())); } catch (e) { } closeModal(); setTimeout(() => startTour("home"), 80); },
  helpIntroSkip() { try { localStorage.setItem(LS_HELP_INTRO, String(Date.now())); } catch (e) { } tourMark("home", "skipped"); closeModal(); },
  resetAppOpen() { APP.resetError = ""; APP.resetBusy = false; openModal({ type: "resetApp" }); setTimeout(() => { const f = document.getElementById("f-reset"); if (f) f.focus(); }, 60); },
  async resetAppGo() {
    const pw = (document.getElementById("f-reset") || {}).value || "";
    if (!pw.trim() || APP.resetBusy) { APP.resetError = "Enter the password"; render(); return; }
    APP.resetBusy = true; APP.resetError = ""; render();
    const ok = await verifyPassword(pw);
    if (ok !== true) { APP.resetBusy = false; APP.resetError = ok === false ? "Wrong password" : "Can't check offline"; render(); return; }
    try { Object.keys(localStorage).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) { /* ignore */ }
    try { const dbs = indexedDB.databases ? await indexedDB.databases() : [{ name: "dnd-kv" }, { name: "dnd-portraits" }]; await Promise.all(dbs.map(d => new Promise(r => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = () => r(); }))); } catch (e) { /* ignore */ }
    try { if (navigator.serviceWorker) await Promise.all((await navigator.serviceWorker.getRegistrations()).map(r => r.unregister())); if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k))); } catch (e) { /* ignore */ }
    location.replace(location.pathname);
  },
  tourAsk(el) { openModal({ type: "tourAsk", id: el.dataset.id }); },
  // Confirmed from Help: go where the tour lives, then start it.
  tourConfirm() {
    const id = APP.modal && APP.modal.id; closeModal();
    if (id === "home") { if (APP.screen !== "home") ACTIONS.goHome(); }
    else if (id === "sheet") {
      if (!(APP.screen === "sheet" && APP.char)) { const last = lastCharacter(APP); if (!last) { toast("No character yet"); return; } ACTIONS.openChar({ dataset: { id: last.id } }); }
    } else if (id === "dm") { if (APP.screen !== "dmmode" || !APP.dmm) ACTIONS.goDmMode(); }
    else return;
    setTimeout(() => ACTIONS.tourStart({ dataset: { id } }), 350);
  },
  tourStart(el) {
    const id = el.dataset.id;
    if (id === "dm") {
      if (APP.screen !== "dmmode" || !APP.dmm) { toast("Open DM mode first"); return; }
      if (APP.modal && ACTIONS.closeModal) ACTIONS.closeModal();
      setTimeout(() => startTour(id), 60);
      return;
    }
    if (id === "sheet" && !(APP.screen === "sheet" && APP.char)) { toast("Open a character first"); return; }
    if (id === "home" && APP.screen !== "home") { ACTIONS.closeModal && ACTIONS.closeModal(); ACTIONS.goHome(); }
    else if (APP.modal && ACTIONS.closeModal) ACTIONS.closeModal();
    if (id === "sheet") { if (APP.sheetTab !== "stats") { APP.sheetTab = "stats"; render(); } }
    setTimeout(() => startTour(id), 60);
  },
  tourNext() { tourGo(1); },
  tourBack() { tourGo(-1); },
  tourSkip() { skipTour(); },
  tourLater(el) { tourMark(el.dataset.id, "skipped"); render(); },
  tourNoop() {},
  osDm() {
    const cards = APP.oneshot.chars.map(x => { const c = store.normalize(JSON.parse(JSON.stringify(x.char)), APP.library); return dmData.makeCard(c, deriveCharacter(c)); });
    if (!openPack(APP.oneshot.dm, cards)) { toast("Campaign limit reached"); return; }
    ACTIONS.goDmMode();
  },
  osOpen() { APP.osSel = null; APP.screen = "oneshot"; APP.char = null; render(); window.scrollTo(0, 0); },
  osSel(el) { APP.osSel = el.dataset.id; render(); window.scrollTo(0, 0); },
  osBack() { APP.osSel = null; render(); window.scrollTo(0, 0); },
  osPlay(el) { // a character already on this device is opened, never overwritten
    const x = osFind(APP, el.dataset.id); if (!x) return;
    if (!store.getCharacter(x.char.id)) store.saveCharacter(store.normalize(JSON.parse(JSON.stringify(x.char)), APP.library));
    ACTIONS.openChar({ dataset: { id: x.char.id } });
    APP.classicSub = "play"; render(); window.scrollTo(0, 0);
  },
  osGuide() { openModal({ type: "osGuide" }); },
  goHome() { APP.screen = "home"; APP.char = null; render(); window.scrollTo(0, 0); },
  goRoster() { APP.startFrom = null; APP.screen = "roster"; render(); window.scrollTo(0, 0); },
  async goNotes() {
    await APP.kvReady; APP.est = await estimate();
    const s = nbState(APP);
    if (!s.data) s.data = notes.load(notesStore);
    const before = s.data.migrated.length;
    notes.migrateSheetNotes(s.data, store.listCharacters());
    if (s.data.migrated.length !== before) nbSave();
    if (!s.data.hadBadges) { s.data.hadBadges = true; notes.awardBadges(s.data, notes.stats(s.data.notes).chars); nbSave(); }
    APP.notesFrom = APP.char ? "sheet" : "home";
    s.sel = null; s.edit = null; s.adding = false;
    toGlobal("notes");
  },
  nbBadges() { nbState(APP).bopen = ""; openModal({ type: "badges" }); },
  nbBadge(el) { const s = nbState(APP); s.bopen = s.bopen === el.dataset.id ? "" : el.dataset.id; render(); },
  nbExit() {
    const s = nbState(APP);
    if (s.edit && nbDirty(s.edit)) { openModal({ type: "nbDiscard" }); return; }
    s.edit = null;
    if (APP.notesFrom === "sheet" && APP.char) { APP.screen = "sheet"; render(); window.scrollTo(0, 0); } else ACTIONS.goHome();
  },
  nbCat(el) { const s = nbState(APP); s.cat = el.dataset.cat; s.adding = false; nbRefresh({ cats: 1, list: 1 }); },
  nbScopeSet(el) { const s = nbState(APP); s.scope = el.dataset.mode; if (!nbLeaveEdit()) return; render(); window.scrollTo(0, 0); },
  nbCatForm() { nbState(APP).adding = true; nbRefresh({ cats: 1 }); const i = document.querySelector('[data-nb="newcat"]'); if (i) i.focus(); },
  nbAddCat() {
    const s = nbState(APP), i = document.querySelector('[data-nb="newcat"]'), c = notes.addCat(s.data, i ? i.value : "");
    s.adding = false; if (c) { s.cat = c; nbSave(); }
    nbRefresh({ cats: 1, list: 1, edit: 1 });
  },
  nbDelCat() { const s = nbState(APP); if (notes.removeCat(s.data, s.cat)) { s.cat = "all"; nbSave(); nbRefresh({ cats: 1, list: 1, edit: 1 }); } },
  nbNew() {
    const s = nbState(APP); if (!nbLeaveEdit()) return;
    const cat = s.cat === "all" ? notes.GENERAL : s.cat;
    const sc = nbScope(APP), charId = sc.mode === "char" ? sc.charId : "", camp = sc.mode === "camp" ? sc.camp : "";
    const draft = { title: "", html: "", cat, camp, charId };
    s.sel = null; s.mode = "write"; s.pal = null; s.edit = { id: null, draft, base: { ...draft } };
    render(); window.scrollTo(0, 0);
    const t = document.querySelector('[data-nb="title"]'); if (t) t.focus();
  },
  nbTemplate(el) {
    const s = nbState(APP); if (!nbLeaveEdit()) return;
    const tpl = templateById(el.dataset.id); if (!tpl) return;
    const cat = notes.addCat(s.data, tpl.cat) || notes.GENERAL;
    const sc = nbScope(APP), charId = sc.mode === "char" ? sc.charId : "", camp = sc.mode === "camp" ? sc.camp : "";
    const draft = { title: "", html: editHtml({ body: tpl.md }), cat, camp, charId };
    s.sel = null; s.mode = "write"; s.pal = null; s.edit = { id: null, draft, base: { ...draft } };
    render(); window.scrollTo(0, 0);
    const t = document.getElementById("nb-doc"); if (t) t.focus();
  },
  nbEditStart() {
    const s = nbState(APP), n = nbCurrent(); if (!n) return;
    const html = editHtml(n); s.pal = null; const d = { title: n.title, html, cat: n.cat, camp: n.camp || "", charId: n.charId || "" }; s.edit = { id: n.id, draft: d, base: { ...d } };
    nbRefresh({ edit: 1, foot: 0 }); const t = document.getElementById("nb-doc"); if (t) t.focus();
  },
  nbSaveNote() {
    const s = nbState(APP), e = s.edit; if (!e) return;
    const d = e.draft, doc = document.getElementById("nb-doc"); if (doc) d.html = RD.sanitize(doc.innerHTML);
    if (!d.title.trim() && !RD.plainText(d.html)) { toast("Note is empty"); return; }
    const before = notes.stats(s.data.notes).chars;
    let n = e.id && s.data.notes.find(x => x.id === e.id);
    if (!n) n = notes.addNote(s.data, d.cat, Date.now(), { charId: d.charId, camp: d.camp });
    notes.edit(n, { title: d.title, html: d.html, body: RD.toMarkdown(d.html), n: RD.plainLen(d.html), cat: d.cat, camp: d.camp });
    s.edit = null; s.sel = n.id; nbSave();
    const lv0 = notes.levelInfo(s.data, before);
    const won = nbAward(), gain = notes.stats(s.data.notes).chars - before;
    toast(gain > 0 ? "Saved. +" + gain.toLocaleString() + " characters" : "Saved");
    render(); window.scrollTo(0, 0);
    const done = gain > 0 ? nbSaveFx(RD.plainText(n.html), lv0.pct, won.length > 0) : Promise.resolve();
    if (won.length) done.then(() => { if (inNotes() && !APP.modal) openModal({ type: "levelUp" }); });
  },
  nbDiscard() {
    const s = nbState(APP); if (!s.edit) return;
    if (nbDirty(s.edit)) { openModal({ type: "nbDiscard" }); return; }
    ACTIONS.nbDiscardGo();
  },
  nbDiscardGo() {
    const s = nbState(APP), had = s.edit; s.edit = null; if (had && !had.id) s.sel = null;
    if (APP.modal) closeModal(); else render();
    window.scrollTo(0, 0);
  },
  nbOpen(el) { const s = nbState(APP); if (!nbLeaveEdit()) return; s.sel = el.dataset.id; s.mode = "write"; nbRefresh({ list: 1, edit: 1 }); window.scrollTo(0, 0); },
  nbBack() { const s = nbState(APP); if (s.edit) { ACTIONS.nbDiscard(); return; } s.sel = null; nbRefresh({ list: 1, edit: 1, cats: 1, stats: 1 }); },
  nbPin(el) {
    const s = nbState(APP), n = s.data.notes.find(x => x.id === el.dataset.id); if (!n) return;
    n.pin = !n.pin; nbSave(); nbRefresh({ list: 1, edit: n.id === s.sel && !s.edit ? 1 : 0 });
  },
  nbDir() { const s = nbState(APP); s.desc = !s.desc; render(); },
  nbCmd(el) { rich.run(el.dataset.c); },
  nbPalette(el) { const s = nbState(APP); s.pal = s.pal === el.dataset.k ? null : el.dataset.k; nbPalRefresh(); },
  nbSwatch(el) { const s = nbState(APP); s.pal = null; nbPalRefresh(); rich.run(el.dataset.k, el.dataset.v); },
  nbLinkOpen() { const s = nbState(APP); s.pal = null; nbPalRefresh(); const at = rich.mark(); openModal({ type: "nbLink", at }); setTimeout(() => { const f = document.getElementById("f-nblink"); if (f) f.focus(); }, 60); },
  nbLinkGo() {
    const f = document.getElementById("f-nblink"), u = f ? f.value.trim() : "", at = APP.modal && APP.modal.at;
    if (!rich.linkUrl(u)) { toast("Not a web address. Use https://"); if (f) f.focus(); return; }
    closeModal(); rich.goTo(at); rich.link(u);
  },
  nbDelete(el) { const s = nbState(APP); notes.removeNote(s.data, el.dataset.id); s.sel = null; s.edit = null; nbSave(); render(); },
  async nbPdf(el) {
    const n = nbState(APP).data.notes.find(x => x.id === el.dataset.id); if (!n) return;
    await pdfNotes([n], notes.titleOf(n), notes.titleOf(n));
  },
  async nbPdfAll() {
    const s = nbState(APP), list = nbVisible(APP); if (!list.length) { toast("No notes"); return; }
    await pdfNotes(list, "notes-" + (s.cat === "all" ? "all" : s.cat), "Notes - " + (s.cat === "all" ? "All" : s.cat));
  },
  nbExport() { const d = nbState(APP).data; if (!d.notes.length) { toast("No notes"); return; } shareOrDownload(`notes-${dateStamp()}.md`, notes.toMarkdownFile(d)); },
  goRules() { toGlobal("rules"); },
  homeMode(el) { APP.prefs.homeMode = el.dataset.v === "dm" ? "dm" : "player"; APP.homeQ = ""; savePrefs(); render(); },
  homeRow(el) { if (window.matchMedia && matchMedia("(min-width:900px)").matches) { APP.homeSel = el.dataset.id; render(); } else ACTIONS.openChar(el); },
  hmTab(el) { APP.hmTab = el.dataset.v; render(); },
  homeMenu(el) { openModal({ type: "homeMenu", id: el.dataset.id }); },
  moreOpen() { APP.hubOpen = false; closeModal(); openModal({ type: "more" }); },
  libChar() { if (!APP.char) { ACTIONS.backToRoster(); return; } APP.screen = "sheet"; APP.sheetTab = "stats"; render(); window.scrollTo(0, 0); },
  libGo(el) {
    const v = el.dataset.v, here = { home: ["home", "roster"], rules: ["rules"], notes: ["notes"] }[v];
    if (here && here.includes(APP.screen)) { window.scrollTo(0, 0); return; }
    closeModal();
    if (v === "home") ACTIONS.backToRoster(); else if (v === "rules") ACTIONS.goRules(); else if (v === "notes") ACTIONS.goNotes(); else if (v === "char") ACTIONS.libChar(); else if (v === "more") ACTIONS.moreOpen();
  },
  homeDo(el) {
    const id = el.dataset.id, w = el.dataset.do, e = { dataset: { id } };
    if (APP.modal && APP.modal.type === "homeMenu") closeModal();
    if (w === "pdf") return ACTIONS.regPdf(e);
    if (w === "backup") return ACTIONS.regBackup(e);
    if (w === "delete") return ACTIONS.regDelete(e);
    ACTIONS.openChar(e); if (!APP.char) return;
    if (w === "rest") ACTIONS.restPick();
    else if (w === "dice") ACTIONS.toolOpen({ dataset: { id: "dice" } });
    else if (w === "edit") ACTIONS.openEdit();
    else if (w === "plan") ACTIONS.plannerOpen();
    else if (w === "loadouts") ACTIONS.loadoutsMenu();
    else if (w === "shop") ACTIONS.openShop();
  },
  homeCampaign() { toast("Campaign is an upcoming feature"); },
  homeAlerts() { APP.homeAl = !APP.homeAl; render(); },
  homeCampContinue() { ACTIONS.goDmMode(); },
  homeCampOpen(el) { dmData.setActive(el.dataset.id); ACTIONS.goDmMode(); },
  homeCampNew() { openModal({ type: "dmCampName", id: "", name: "", home: true }); },
  homeContinue() {
    const last = lastCharacter(APP); if (!last) { ACTIONS.newCharHome(); return; }
    ACTIONS.openChar({ dataset: { id: last.id } });
  },
  openChar(el) {
    const raw = store.getCharacter(el.dataset.id);
    if (!raw) return;
    APP.char = store.normalize(raw, APP.library);
    const gained = syncLineageSpells(APP.char, APP.library, APP.campaign);
    const subGained = syncSubclassSpells(APP.char, APP.library);
    ensureLuck(APP.char); // class, subclass, feat and species trackers
    fpk.syncGrants(APP.char, APP.library);
    if (APP.char.levelFix && APP.char.levelFix.length) { syncHp(APP.char); APP.char.hp.cur = Math.min(APP.char.hp.cur, APP.char.hp.max); const n = APP.char.levelFix.length; APP.char.levelFix = []; setTimeout(() => toast(`Level history fixed (${n})`), 300); }
    save();
    if (gained.length) setTimeout(() => toast(`Added your species spells: ${gained.join(", ")}`), 300);
    else if (subGained.length) setTimeout(() => toast(`Added your subclass spells: ${subGained.join(", ")}`), 300);
    APP.sheetTab = APP.prefs.startTab || "stats"; APP.roll = null; APP.turn.round = 0; resetTurn(); APP.concPrompt = null; APP.charSub = "play"; APP.classicSub = "sheet"; preloadSamples();
    store.setActiveId(APP.char.id); APP.prefs.lastChar = APP.char.id; APP.prefs.recent = { ...(APP.prefs.recent || {}), [APP.char.id]: Date.now() }; savePrefs();
    APP.screen = "sheet"; render(); window.scrollTo(0, 0);
  },
  async installApp() {
    const ok = await promptInstall();
    if (ok === null) toast("Use your browser's menu to install");
    else if (ok) toast("Installed");
    if (APP.modal && APP.modal.type === "install") ACTIONS.installAck();
    render();
  },
  downloadShortcut() { const n = downloadShortcut(); toast(`Saved "${n}" \u2014 move it to your Desktop`); },
  async copyLink() {
    const url = appUrl();
    try { await navigator.clipboard.writeText(url); toast("Link copied"); }
    catch (e) { const el = mount.querySelector("[data-copy-src]"); if (el) { el.select(); try { document.execCommand("copy"); toast("Link copied"); } catch (e2) { toast("Select the link and copy it"); } } }
  },
  dismissInstall() { APP.installDismissed = true; try { localStorage.setItem(LS_INSTALL, "1"); } catch (e) { } render(); },
  openSettings() { APP.setSel = null; if (APP.char && APP.screen === "sheet") openPage("settings"); else openModal({ type: "settings" }); },
  importPrompt() { importPrompt(); },
  restoreGuide() { openModal({ type: "restoreGuide" }); },
  restoreGo() { importPrompt(); },
  exportAll() { exportChars(null, backupLabel(store.listCharacters())); APP.prefs.lastBackup = Date.now(); savePrefs(); },
  openBreakdown() { openModal({ type: "breakdown" }); },
  customAdd() {
    const t = document.getElementById("cb-t"), v = document.getElementById("cb-v"), l = document.getElementById("cb-l");
    const n = parseInt(v && v.value, 10);
    if (!t || !n) { toast("Enter a number to add"); return; }
    const c = APP.char; c.custom = c.custom || [];
    const lab = (l && l.value.trim()) || "Custom"; c.custom.push({ id: store.newId(), t: t.value, v: n, label: lab });
    syncHp(c); saveAndRender(); toast(lab + " added");
  },
  customRemove(el) {
    const c = APP.char, x = (c.custom || []).find(y => y.id === el.dataset.id); if (!x) return;
    const back = effectSnap(c); c.custom = c.custom.filter(y => y !== x); syncHp(c); saveAndRender(); back(x.label || "Custom bonus");
  },
  classicSub(el) { APP.classicSub = el.dataset.sub; render(); window.scrollTo(0, 0); },
  charSub(el) { APP.charSub = el.dataset.sub; render(); window.scrollTo(0, 0); },
  turnPip(el) { const s = APP.turn.spent, k = el.dataset.k; if (s[k]) { delete s[k]; if (k === "Action") APP.turn.attacks = 0; } else s[k] = true; render(); },
  combatStart() { APP.prefs.turns = true; savePrefs(); APP.turn.on = true; APP.turn.round = 1; resetTurn(); APP.turn.stats = newStats(); if (APP.char) { startTimers(APP.char); save(); } render(); toast("Combat started"); },
  turnNext() {
    APP.turn.round += 1; resetTurn();
    const ended = APP.char ? tick(APP.char, 1) : []; if (APP.char) { syncHp(APP.char); save(); }
    render(); if (ended.length) toast(`${[...new Set(ended)].join(", ")} ended`);
  },
  turnBack() {
    if (APP.turn.round <= 1) return;
    APP.turn.round -= 1; resetTurn();
    if (APP.char) { tick(APP.char, -1); syncHp(APP.char); save(); } render();
  },
  turnEnd() {
    APP._ask = { title: "End combat?", body: `Round ${APP.turn.round} ends. Action, Bonus Action and Reaction reset, and effect timers stop.`, yes: "End combat", no: "Keep going", run: () => {
      const rounds = APP.turn.round, st = APP.turn.stats || newStats();
      APP.turn.round = 0; resetTurn(); APP.turn.stats = null;
      if (APP.char) { clearTimers(APP.char); save(); }
      APP._sum = { tiles: summaryTiles(st, rounds) }; openModal({ type: "combatSummary" });
    } };
    openModal({ type: "confirmAsk" });
  },
  toggleInsp() { APP.char.inspiration = !APP.char.inspiration; saveAndRender(); toast(APP.char.inspiration ? "Heroic Inspiration gained" : "Heroic Inspiration spent"); },
  concKeep() { APP.concPrompt = null; render(); },
  concLose() { APP.char.concentration = null; APP.concPrompt = null; saveAndRender(); toast("Concentration ended"); },
  openTile(el) { openModal({ type: "tile", id: el.dataset.id }); },
  useRes(el) {
    const r = APP.char.resources[+el.dataset.i];
    const n = +el.dataset.n || 1;
    if (!r || r.max - r.used < n) { toast("No uses left"); return; }
    r.used += n; save();
  },
  tileUse() {
    const c = APP.char, d = deriveCharacter(c), e = findTile(APP, c, d, APP.modal && APP.modal.id);
    if (!e) return;
    if (e.block) { toast(e.block); return; }
    if (e.type === "spell") { APP._castFor = e; openCastFlow(e.name, null); return; }
    closeModal();
    if (e.type === "feature" && e.cost !== "Passive") { activateEntry(e); return; }
    useEntry(e);
  },
  confirmUseGo() {
    const c = APP.char, m = APP.modal || {}, e = findTile(APP, c, deriveCharacter(c), m.id);
    closeModal(); if (e) activateEntry(e, true, m.modes || {});
  },
  modePick(el) { APP.modal.modes = { ...APP.modal.modes, [el.dataset.k]: el.dataset.v }; render(); },
  strikeGo(el) {
    const c = APP.char, e = findTile(APP, c, deriveCharacter(c), APP.modal && APP.modal.id);
    if (e && !e.block) strikeWith(e, el.dataset.id);
  },
  drinkHow(el) { APP.modal.how = el.dataset.k; render(); },
  // Drink adds the healing to your HP; Give shows it for the DM or the other player to add.
  drinkGo(el) {
    const c = APP.char, m = APP.modal, it = itemById(c, m.id), f = it && healingFormula(it.name); if (!f || (it.qty || 0) <= 0) return;
    const way = drinkWays(APP, c, m.how), full = way.how === "Action"; if (way.block) { toast(way.block); return; }
    const give = el.dataset.k === "give", r = full ? null : rollFormula(f), amt = full ? maxOf(f) : r.total;
    it.qty -= 1;
    if (it.qty === 0 && slotOf(c, it.id)) unequip(it.id, true);
    markSpent({ cost: full ? "Action" : "Bonus" });
    const got = give ? 0 : healSelf(amt);
    closeModal();
    if (r) showRoll(it.name, [{ label: "Healing", total: amt, bd: `${f} [${r.rolls.join(", ")}]` }]);
    toast(give ? `${it.name}: gave ${amt} HP` : `${it.name}: +${got} HP`); saveAndRender();
  },
  toggleActive() {
    const c = APP.char, d = deriveCharacter(c), e = findTile(APP, c, d, APP.modal && APP.modal.id);
    if (!e) return;
    if (doToggle(e)) closeModal();
  },
  stdPick(el) { APP.modal.skill = el.dataset.id; render(); },
  stdWhich(el) { APP.modal.id = el.dataset.id; APP.modal.skill = null; render(); },
  stdGo() {
    const c = APP.char, d = deriveCharacter(c), m = APP.modal, id = m.id, fl = flowOf(id), e = findTile(APP, c, d, m.as || id), nm = (findTile(APP, c, d, id) || e || {}).name;
    if (!fl || !e || e.block) return;
    const pay = () => { markSpent(e); if (m.as) { spendRes(e); if (e.on) c.active = [...live(c.active).filter(a => a.id !== e.id), arm(switchOf(e), inCombat())]; } }, spend = () => { pay(); save(); };
    if (fl.kind === "check") {
      const opts = skillChoices(fl, d.skills), s = opts.find(x => x.id === m.skill) || opts[0]; if (!s) return;
      closeModal();
      d20Test(`${nm}: ${s.label}`, s.bonus, ["skill." + s.id, "skill.all", "check." + s.ability], fl.dc ? `DC ${fl.dc}` : "", { onRoll: spend });
      return;
    }
    const fx = fl.effect ? fl.effect(c, d) : null;
    if (fx) {
      // A second Dash in the same turn adds the same distance again; outside combat there are no turns, so it never piles up.
      const same = live(c.spellfx).filter(x => x.name === fx.name), again = inCombat() && id === "std:dash" && same.length;
      if (again) fx.effects = same[0].effects; else c.spellfx = (c.spellfx || []).filter(x => x.name !== fx.name);
      c.spellfx.push(arm({ id: store.newId(), name: fx.name, conc: false, effects: fx.effects, rounds: 1 }, inCombat()));
    }
    pay(); const temp = m.as ? gainTemp(e) : ""; closeModal(); saveAndRender();
    toast([fl.done ? fl.done(deriveCharacter(c)) : `${nm} used`, temp].filter(Boolean).join(", "));
  },
  playUse(el) {
    const c = APP.char, d = deriveCharacter(c), e = findTile(APP, c, d, el.dataset.id);
    if (!e) return;
    if (e.block && !isOn(c, e.id)) {
      toast(e.block);
      const row = document.querySelector(`[data-row="${CSS.escape(el.dataset.id)}"]`);
      if (row) { row.classList.remove("nope"); void row.offsetWidth; row.classList.add("nope"); }
      return;
    }
    if (e.type === "feature" && e.cost !== "Passive") { activateEntry(e); return; }
    useEntry(e);
  },
  playShow(el) {
    const cur = playShow(APP), k = el.dataset.k, next = { ...cur, [k]: !cur[k] };
    if (!SOURCES.some(([x]) => next[x])) { toast("Keep at least one source on"); return; }
    APP.prefs.playShow = next; savePrefs(); render();
  },
  playFilter(el) { APP.playFilter = el.dataset.k; render(); },
  playView(el) { APP.playView = el.dataset.k; render(); },
  playSort(el) { APP.playSort = el.dataset.k; APP.prefs.playSort = el.dataset.k; savePrefs(); render(); },
  playBlocked() { APP.playBlocked = !APP.playBlocked; render(); },
  playShowMenu() { APP.playShowMenu = !APP.playShowMenu; render(); },
  playSel(el) {
    const id = el.dataset.id;
    if (matchMedia("(min-width:1100px)").matches) { APP.playSel = id; render(); return; }
    if (/^feat:/.test(id)) { ACTIONS.playFeat({ dataset: { id } }); return; }
    openModal({ type: "tile", id });
  },
  playFeat(el) {
    const s = new Set(APP.playFeatOpen || []); if (s.has(el.dataset.id)) s.delete(el.dataset.id); else s.add(el.dataset.id);
    APP.playFeatOpen = [...s]; render();
  },
  playClear() { APP.playQ = ""; APP.playFilter = "All"; render(); },
  playLv(el) { APP.playLv = +el.dataset.lv; render(); },
  playPassive() { APP.playPassive = !APP.playPassive; render(); },
  openHp() { APP.hpRes = "normal"; openModal({ type: "hp" }); },
  hpRes(el) {
    APP.hpRes = el.dataset.v;
    el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === el ? "true" : "false"));
    updateHpPreview();
  },
  hpQuick(el) {
    const input = document.getElementById("hp-amt");
    if (!input) return;
    const n = parseInt(el.dataset.n, 10) || 0;
    input.value = n === 0 ? "" : String((parseInt(input.value, 10) || 0) + n);
    input.focus({ preventScroll: true });
    updateHpPreview();
  },
  openChangelog() { openModal({ type: "changelog" }); },
  openUpdate() { APP.cu = null; openModal({ type: "contentUpdate" }); },
  cuOpen(el) { const st = cuState(APP); st.open = st.open === el.dataset.k ? "" : el.dataset.k; render(); },
  cuItem(el) { const st = cuState(APP), k = el.dataset.key; if (st.items.has(k)) st.items.delete(k); else st.items.add(k); render(); },
  wnDone() { const u = APP.wn && APP.wn.content; if (u) markSeen(u.id); closeModal(); render(); },
  wnRules() { APP.cu = null; APP.modal = { type: "contentUpdate" }; render(); },
  wnOff() { APP.prefs.updateSplash = false; savePrefs(); closeModal(); toast("Update window off"); },
  cuDone() { const u = pendingUpdate(APP.library, seenId()); if (u) markSeen(u.id); closeModal(); render(); },
  debugOnGo() { exportChars(null, backupLabel(store.listCharacters())); APP.prefs.lastBackup = Date.now(); APP.prefs.debug = true; savePrefs(); closeModal(); render(); toast("Debug mode on"); },
  debugClear() { const c = APP.char; c.custom = (c.custom || []).filter(x => x.kind !== "debug"); syncHp(c); saveAndRender(); toast("Debug changes cleared"); },
  togglePref(el) {
    const t = PREF_TOGGLES[el.dataset.k];
    if (!t) return;
    if (el.dataset.k === "debug" && !APP.prefs.debug) { openModal({ type: "debugOn" }); return; }
    const v = !t.get(APP.prefs);
    t.set(APP.prefs, v); savePrefs(); applyPrefs();
    el.setAttribute("aria-checked", v ? "true" : "false");
    if (el.dataset.k === "haptics" && v) { try { navigator.vibrate(30); } catch (e) { } }
    if (["vignette", "contrast", "bigtap", "turns", "concprompt", "gwm", "showxp", "showquick", "stcompact", "experimental", "potionmax", "debug", "hints"].includes(el.dataset.k)) render();
  },
  lockedTap(el) { toast(el.dataset.n + " unlocks at note level " + el.dataset.lv); },
  customOpen() { closeModal(); ACTIONS.openSettings(); APP.setSel = "custom"; render(); },
  setSec(el) { APP.setSel = el.dataset.sec; render(); window.scrollTo(0, 0); const b = document.querySelector(".setx-detail"); if (b) b.scrollTop = 0; },
  setBack() { APP.setSel = null; render(); },
  setPrefV(el) {
    // Changing an already-chosen sheet style asks first; the very first pick applies at once.
    APP.prefs[el.dataset.k] = el.dataset.v; savePrefs(); applyPrefs();
    el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === el ? "true" : "false"));
    if (el.dataset.k === "sfx") document.querySelectorAll('[data-pref-range="vol"], [data-a="testSound"]').forEach(x => { x.disabled = el.dataset.v === "off"; });
    if (el.dataset.k === "startTab") toast("Characters will open on " + el.textContent);
  },
  // Open the Rules glossary on a category with one filter set (Simple weapons, Light armor...).
  glList(el) {
    const { cat, fid, fv } = el.dataset;
    Object.assign(glState(APP), { cat, picked: true, sel: null, f: fid ? { [fid]: fv } : {}, sort: "", desc: false, limit: 150 });
    APP._glDirect = null; APP.rulesQuery = ""; toGlobal("rules");
  },
  profEdit() { APP.profEdit = !APP.profEdit; const y = window.scrollY; render(); window.scrollTo(0, y); },
  // Open the Rules glossary on the entry with this name (or a search for it when there is none).
  glJump(el) {
    const name = el.dataset.name || "", norm = s => String(s).toLowerCase().replace(/[\u2019']/g, "").replace(/s\b/g, "").trim(), n = norm(name);
    const hits = glEntries(APP).filter(e => norm(e.name) === n), pick = hits.find(e => e.cat === "rule") || hits[0] || null;
    Object.assign(glState(APP), { cat: "all", picked: true, sel: pick ? pick.id : null, f: {}, sort: "", desc: false, limit: 150 });
    APP._glDirect = pick ? pick.id : null; APP.rulesQuery = pick ? "" : name; toGlobal("rules");
  },
  searchRules() { APP.rulesQuery = APP.sheetQuery || APP.jumpQ || ""; Object.assign(glState(APP), { cat: "all", picked: true, sel: null, f: {}, sort: "", desc: false, limit: 150 }); toGlobal("rules"); },
  resetSection(el) {
    const sec = el.dataset.sec;
    APP._ask = { title: "Reset section?", body: "Its settings return to defaults.", yes: "Reset", no: "Cancel", run: () => { resetKeys(APP.prefs, sec); savePrefs(); applyPrefs(); render(); toast("Section reset"); } };
    openModal({ type: "confirmAsk" });
  },
  exportPrefs() { shareOrDownload(`the-sheet-settings-${dateStamp()}.json`, JSON.stringify(exportSettings(APP.prefs), null, 1)); },
  importPrefs() {
    const input = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json" });
    input.onchange = async () => {
      const f = input.files && input.files[0]; if (!f) return;
      try {
        const got = cleanSettings(JSON.parse(await f.text()));
        const n = Object.keys(got).length; if (!n) { toast("No settings in that file"); return; }
        Object.assign(APP.prefs, got); savePrefs(); applyPrefs(); render(); toast(n + " settings applied");
      } catch (e) { toast("Not a settings file"); }
    };
    input.click();
  },
  hintDone(el) { hintMark(el.dataset.id); clearHint(); hintCool = null; hintPause = Date.now() + 700; setTimeout(() => render(), 800); },
  hintsOff() { APP.prefs.hints = false; savePrefs(); clearHint(); toast("Hints off", { action: "Undo", onAction: () => { APP.prefs.hints = true; savePrefs(); hintPause = 0; render(); } }); },
  hintsShowAgain() { hintsReset(); APP.prefs.hints = true; savePrefs(); hintPause = 0; render(); toast("Hints on"); },
  testSound() { sfx("confirm"); setTimeout(() => sfx("dice"), 350); },
  resetPrefs() {
    APP._ask = { title: "Reset all settings?", body: "Characters are not touched.", yes: "Reset", no: "Cancel", run: () => {
      APP.prefs = { seenVersion: APP.prefs.seenVersion, lastBackup: APP.prefs.lastBackup, favSpecies: APP.prefs.favSpecies };
      savePrefs(); applyPrefs(); render(); toast("Settings reset"); } };
    openModal({ type: "confirmAsk" });
  },
  clearOffline() {
    APP._ask = { title: "Clear cache?", body: "The app reloads. Characters stay. Password again.", yes: "Clear", no: "Cancel", run: () => {
      const done = () => location.reload();
      const regs = navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(rs => Promise.all(rs.map(r => r.unregister()))) : Promise.resolve();
      Promise.resolve(regs).then(() => (window.caches ? caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))) : null)).then(done, done); } };
    openModal({ type: "confirmAsk" });
  },
  checkUpdates() { APP.recheck && APP.recheck(true); },

  // modal plumbing
  closeModal() { closeModal(); },
  closeModalBackdrop() {
    // A tap beside the player form does not throw away what was typed.
    if (APP.modal && APP.modal.type === "dmPc" && [...modalRoot.querySelectorAll("input")].some(i => i.value !== i.defaultValue)) return;
    closeModal();
  },
  spListOpen(el) { APP._under = APP.modal; openModal({ type: "spList", id: el.dataset.id }); },
  spListApply(el) {
    const c = APP.char, l = listsFor(c.class).find(x => x.id === el.dataset.id); if (!l) return;
    const plan = listPlan(l, c.spellcasting.spells.map(x => x.name), enabledSpells(APP.library, APP.campaign), c.class, maxSpellLevel(c));
    const pool = enabledSpells(APP.library, APP.campaign);
    plan.add.forEach(n => { const sp = findByName(pool, n); c.spellcasting.spells.push({ name: n, prepared: sp && sp.level === 0 ? true : false, always: false }); });
    save(); const under = APP._under; APP._under = null; APP.modal = under || null; render(); toast(`Added ${plan.add.length} spells`);
  },
  spScribeOpen() { APP.scQ = ""; openModal({ type: "scribe" }); },
  scribeAsk(el) { APP._under = APP.modal; openModal({ type: "scribeConfirm", name: el.dataset.name, scroll: el.dataset.scroll || "" }); },
  scribeGo() {
    const c = APP.char, m = APP.modal, sp = findByName(APP.library.spells, m.name); if (!sp || c.class !== "Wizard") return;
    const k = scribeCost(sp); if (!canPay(c, k.gp)) { toast("Not enough coins"); return; }
    c.coins = applyDeltas(c.coins, { gp: -k.gp });
    if (m.scroll) { const it = itemById(c, m.scroll); if (it) { if ((it.qty || 1) > 1) it.qty -= 1; else { unequip(it.id, true); c.inventory = c.inventory.filter(i => i.id !== it.id); } } }
    if (!c.spellcasting.spells.some(s => s.name === sp.name)) c.spellcasting.spells.push({ name: sp.name, prepared: false, always: false });
    save(); const under = APP._under; APP._under = null; APP.modal = under || null; render(); toast(`Scribed ${sp.name}`);
  },
  matGo(el) {
    const c = APP.char, p = APP._matPending; if (!p) return;
    const sp = findByName(APP.library.spells, p.name), mc = sp && matCost(sp);
    if (el.dataset.pay === "1" && mc) { if (!canPay(c, mc.gp)) { toast("Not enough coins"); return; } c.coins = applyDeltas(c.coins, { gp: -mc.gp }); save(); }
    APP._matPending = null; APP._under = null; APP._matOk = true;
    APP.modal = { type: "castFlow", name: p.name, lvl: p.lvl }; ACTIONS.castWith({ dataset: { lvl: String(p.lvl) } });
    APP._matOk = false;
    if (el.dataset.pay === "1" && mc) toast(`Paid ${mc.gp} gp`);
  },
  castRitual(el) { openCastFlow(el.dataset.name, -1); },
  spGroup(el) { APP.spGroup = el.dataset.v; render(); },
  spRit() { APP.spRit = !APP.spRit; render(); },
  openGlossary() { APP.pickerQuery = ""; APP.pickerLevel = null; APP.spgView = null; sbState(APP).tab = "browse"; openPage("spellgl"); },
  spgOpen(el) { APP.spgView = el.dataset.name; render(); window.scrollTo(0, 0); },
  spgBack() { APP.spgView = null; render(); },
  spLearn(el) { const c = APP.char, n = el.dataset.name; if (!c.spellcasting.spells.some(s => s.name === n)) c.spellcasting.spells.push({ name: n, prepared: true, always: false }); saveAndRender(); toast(`Learned ${n}`); },
  spCmp(el) { const a = APP.spCmp || (APP.spCmp = []), n = el.dataset.name, i = a.indexOf(n); if (i >= 0) a.splice(i, 1); else if (a.length >= 3) { toast("Compare up to 3"); return; } else a.push(n); render(); },
  spCmpClear() { APP.spCmp = []; render(); },
  spCmpOpen() { openModal({ type: "spCompare" }); },
  slotsToggle() { APP.prefs.slotsOpen = !APP.prefs.slotsOpen; savePrefs(); render(); },
  slotSpend(el) {
    const lvl = +el.dataset.lvl, max = +el.dataset.max, used = APP.char.spellcasting.slotsUsed, n = used[lvl - 1] || 0;
    if (n >= max) { toast(`No level ${lvl} slots left`); return; }
    used[lvl - 1] = n + 1; saveAndRender();
    toast(`Level ${lvl} slot spent`, { action: "Undo", onAction: () => { used[lvl - 1] = Math.max(0, (used[lvl - 1] || 0) - 1); saveAndRender(); } });
  },
  noop() { },
  spWish(el) { const c = APP.char, n = el.dataset.name, w = c.spellWish || (c.spellWish = []), i = w.indexOf(n); if (i < 0) w.push(n); else w.splice(i, 1); save(); keepModalY(() => render()); },
  spTab(el) { sbState(APP).tab = el.dataset.tab; render(); },
  spFilterOpen() { APP._under = APP.modal; openModal({ type: "spFilter" }); },
  spSb(el) { const s = sbState(APP), a = s[el.dataset.k], v = el.dataset.v, i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1); render(); },
  spSort(el) { sbState(APP).sort = el.dataset.v; render(); },
  spFlag(el) { const s = sbState(APP); s[el.dataset.v] = !s[el.dataset.v]; render(); },
  spSbClear() { const s = sbState(APP); Object.assign(s, { school: [], role: [], shape: [], dmg: [], save: [], time: [], conc: false, ritual: false, hideAdded: false, sort: "level" }); render(); },
  spEditToggle() { APP.spEdit = !APP.spEdit; render(); },
  spPrepOpen() { APP.spPQ = ""; APP.spPLv = null; openModal({ type: "spPrep" }); },
  spPLv(el) { APP.spPLv = el.dataset.lv === "" ? null : +el.dataset.lv; render(); },
  spPrepToggle(el) { const s = APP.char.spellcasting.spells.find(x => x.name === el.dataset.name); if (s) { s.prepared = !s.prepared; save(); keepModalY(() => render()); } },
  spPrepAll() { APP.char.spellcasting.spells.forEach(s => { s.prepared = true; }); save(); keepModalY(() => render()); },
  spPrepNone() { APP.char.spellcasting.spells.forEach(s => { s.prepared = false; }); save(); keepModalY(() => render()); },
  spLoadSave() {
    const c = APP.char, el = document.getElementById("sp-lname"), name = (el && el.value || "").trim().slice(0, 30) || `Loadout ${(c.spellLoadouts || []).length + 1}`;
    const l = c.spellLoadouts || (c.spellLoadouts = []); if (l.length >= 8) return;
    l.push({ id: "sl" + Date.now().toString(36), name, prep: preparedNames(c) }); save(); render(); toast("Loadout saved");
  },
  spLoadDelete(el) { const c = APP.char, i = (c.spellLoadouts || []).findIndex(l => l.id === el.dataset.id); if (i < 0) return; const [gone] = c.spellLoadouts.splice(i, 1); save(); render(); toast(`Deleted ${gone.name}`, { action: "Undo", onAction: () => { c.spellLoadouts.splice(i, 0, gone); save(); render(); } }); },
  spLoadPreview(el) { APP._under = APP.modal; openModal({ type: "spLoadPrev", id: el.dataset.id }); },
  spLoadApply(el) {
    const c = APP.char, l = (c.spellLoadouts || []).find(x => x.id === el.dataset.id); if (!l) return;
    const want = new Set(l.prep); c.spellcasting.spells.forEach(s => { if (!s.always) s.prepared = want.has(s.name); });
    const k = new Set(c.spellcasting.spells.map(s => s.name)), miss = l.prep.filter(n => !k.has(n)).length;
    save(); APP._under = null; APP.modal = { type: "spPrep" }; render(); toast(miss ? `Applied. ${miss} removed skipped` : "Loadout applied");
  },
  areaShow(el) { if (APP.modal && ["subclass", "detail"].includes(APP.modal.type)) { APP._under = APP.modal; APP._underScroll = modalRoot.querySelector(".modal-body")?.scrollTop || 0; } const d = el.dataset; openModal({ type: "area", shape: d.shape, r: d.r, size: d.size, len: d.len, wid: d.wid, h: d.h }); },
  areaMode(el) { APP.prefs.gridMode = el.dataset.mode === "hex" ? "hex" : "square"; savePrefs(); render(); },
  showDetail(el) { if (APP.modal && ["subclass", "detail"].includes(APP.modal.type)) { APP._under = APP.modal; APP._underScroll = modalRoot.querySelector(".modal-body")?.scrollTop || 0; } openModal({ type: "detail", kind: el.dataset.kind, name: el.dataset.name, i: el.dataset.i != null ? +el.dataset.i : null, from: el.dataset.from }); },

  // wizard
  cancelCreate() { clearDraft(); APP.screen = "roster"; APP.createDraft = null; APP.char = null; APP.lvl = null; APP.progressOpen = false; render(); },
  prevStep() {
    const d = APP.createDraft;
    if (chapterId(d) === "classChoices" && d.lvl && d.lvl.step > 0) { d.lvl.step -= 1; d.lvl.query = ""; render(); window.scrollTo(0, 0); return; }
    d.chapter = Math.max(0, d.chapter - 1); d.query = "";
    { const cp = chapterId(d) === "classChoices" ? choicePlan(d, APP) : null; if (cp && !cp.steps.length) d.chapter = Math.max(0, d.chapter - 1); }
    render(); window.scrollTo(0, 0); },
  nextStep() {
    const d = APP.createDraft;
    if (chapterId(d) === "classChoices") {
      const cp = choicePlan(d, APP);
      if (cp && cp.lvl.step < cp.steps.length - 1) {
        if (!stepValidFor(cp.tmp, cp.lvl, cp.steps[cp.lvl.step])) { cxFlagNeed(APP); return; }
        cp.lvl.step += 1; cp.lvl.query = ""; try { history.pushState({ cx: 1 }, ""); } catch (e) { } render(); window.scrollTo(0, 0); return;
      }
    }
    if (!validateChapter(chapterId(d), d, APP).valid) { cxFlagNeed(APP); return; }
    d.chapter = Math.min(CHAPTERS.length - 1, d.chapter + 1); d.query = "";
    { const cp = chapterId(d) === "classChoices" ? choicePlan(d, APP) : null; if (cp && !cp.steps.length) d.chapter = Math.min(CHAPTERS.length - 1, d.chapter + 1); } // nothing to choose: skip the screen
    try { history.pushState({ cx: 1 }, ""); } catch (e) { }
    render(); window.scrollTo(0, 0);
  },
  gotoChapter(el) {
    const d = APP.createDraft;
    const i = el.dataset.id != null ? CHAPTERS.findIndex(c => c.id === el.dataset.id) : +el.dataset.i;
    if (i < 0 || i > reachIndex(APP, d)) return;
    if (i > d.chapter) { try { history.pushState({ cx: 1 }, ""); } catch (e) { } }
    d.chapter = i; d.query = ""; APP.progressOpen = false; APP.mobileSheetOpen = false; render(); window.scrollTo(0, 0);
  },
  openProgress() { APP.progressOpen = true; render(); },
  closeProgress() { APP.progressOpen = false; render(); },
  closeProgressBackdrop() { APP.progressOpen = false; render(); },
  toggleMobileSheet() { APP.mobileSheetOpen = !APP.mobileSheetOpen; render(); },
  // codex lists (class, species, background)
  pickSpecies(el) { mPickSpecies(APP.createDraft, APP, el.dataset.name); render(); },
  pickClass(el) { mPickClass(APP.createDraft, APP, el.dataset.name); render(); },
  pickBackground(el) { mPickBackground(APP.createDraft, APP, el.dataset.name); render(); },
  openCustomBg() { APP.customBg = blankCustom(); openModal({ type: "customBg" }); },
  cbEdit(el) { const m = loadCustom().find(x => x.name === el.dataset.name); if (m) { APP.customBg = JSON.parse(JSON.stringify(m)); render(); } },
  cbDelete(el) { saveCustom(loadCustom().filter(x => x.name !== el.dataset.name)); syncCustom(APP.library); render(); },
  cbSave() {
    const cb = APP.customBg; if (customValid(cb)) return;
    cb.name = cb.name.trim();
    if (APP.rawLibrary.backgrounds.some(b => b.name === cb.name && !b.custom)) { toast("That name is already a built-in background"); return; }
    saveCustom([...loadCustom().filter(x => x.name !== cb.name), cb]);
    syncCustom(APP.library);
    closeModal();
    ACTIONS.pickBackground({ dataset: { name: cb.name } });
    toast(`${cb.name} saved on this device`);
  },
  cxOpen(el) {
    const u = APP.spUi.k[el.dataset.kind], opening = u.open !== el.dataset.name;
    u.open = opening ? el.dataset.name : null; spRefresh();
    if (opening) { const r = mount.querySelector(".sp-row.open"); if (r) r.scrollIntoView({ block: "start" }); }
  },
  cxVariant(el) {
    const name = el.dataset.name, v = el.dataset.v, d = APP.createDraft;
    const vd = variantDef(APP.library.species.find(s => s.name === name), APP.library, APP.campaign);
    if (!vd) return;
    if (d && d.species === name) { if ([].concat(d.picks[vd.id] || [])[0] !== v) ACTIONS.pick({ dataset: { id: vd.id, v } }); return; }
    APP.spUi.variant = APP.spUi.variant || {};
    APP.spUi.variant[name] = v; spRefresh();
  },
  cxChoose(el) {
    const kind = el.dataset.kind, name = el.dataset.name, d0 = APP.createDraft;
    if (kind === "species" && d0.species !== name) {
      const sp = APP.library.species.find(x => x.name === name), vd0 = sp && variantDef(sp, APP.library, APP.campaign), pv0 = APP.spUi.variant && APP.spUi.variant[name];
      if (vd0 && !vd0.options.some(o => o.v === pv0)) { const box = document.querySelector(".sp-row.open .vpick"); if (box) flagEl(box); toast("Pick " + vd0.label.toLowerCase()); return; }
    }
    if (kind === "class" && d0.class && d0.class !== name && !APP._clsOk) { classGuard({ to: name, how: "pick" }, () => ACTIONS.cxChoose(el)); return; }
    const field = { species: "species", class: "class", background: "background" }[kind];
    const keys = Object.keys(d0.picks), changed = d0[field] && d0[field] !== name;
    const lost = changed && (kind === "class" ? d0.classSkills.length > 0 || d0.equipClass !== "A" || keys.some(k => /^(cls:|gear:class)/.test(k))
      : kind === "background" ? !!(d0.plus2 || d0.plus1) || d0.equipBg !== "A" || keys.some(k => /^(bg:|gear:bg)/.test(k))
      : keys.some(k => k.startsWith("sp:")));
    ACTIONS[{ species: "pickSpecies", class: "pickClass", background: "pickBackground" }[kind]]({ dataset: { name } });
    const trimmed = pruneCart(APP, APP.createDraft);
    if (trimmed) render();
    if (trimmed && !lost) toast("Shop list trimmed");
    if (lost) toast(kind === "class" ? "Class changed. Class skills and class equipment were reset." : kind === "background" ? "Background changed. Ability increases, background picks and equipment were reset." : "Species changed. Species picks were reset.");
    if (kind === "species") {
      const vd = variantDef(APP.library.species.find(s => s.name === name), APP.library, APP.campaign);
      if (vd && APP.createDraft.species === name) {
        const pv = APP.spUi.variant && APP.spUi.variant[name];
        const pick = pv && vd.options.some(o => o.v === pv) ? pv : null;
        if (pick) APP.createDraft.picks[vd.id] = pick; render();
      }
    }
    openChoiceTraits(APP); render();
    celebrate();
  },
  cxTrait(el) { const t = APP.spUi.traits, k = el.dataset.key; if (t.has(k)) t.delete(k); else t.add(k); spRefresh(); },
  cxSort(el) { APP.spUi.k[el.dataset.kind].sort = el.value; spRefresh(); },
  cxFilter(el) { APP.spUi.k[el.dataset.kind].filter = el.value; spRefresh(); },
  cxFav(el) {
    const key = favKey(el.dataset.kind), n = el.dataset.name, f = new Set(APP.prefs[key] || []);
    if (f.has(n)) f.delete(n); else { f.add(n); queuePop("fav:" + el.dataset.kind + ":" + n); }
    APP.prefs[key] = [...f]; savePrefs(); spRefresh();
  },
  async cxPortraitClear(el) { await removePortrait(el.dataset.name); spRefresh(); },
  // a species/background/feat choice
  pick(el) {
    const d = APP.createDraft, id = el.dataset.id, v = el.dataset.v;
    const def = [...draftChoices(APP, d, "species"), ...draftChoices(APP, d, "bg"), ...draftChoices(APP, d, "class")].find(x => x.id === id);
    if (!def) return;
    const cur = [].concat(d.picks[id] || []);
    let next;
    if (def.n > 1) {
      next = cur.includes(v) ? cur.filter(x => x !== v) : cur.length < def.n ? [...cur, v] : cur;
      if (next === cur) { toast(`${def.n} max`); return; }
    } else next = cur[0] === v ? null : v;
    if (next == null || (Array.isArray(next) && !next.length)) delete d.picks[id]; else d.picks[id] = next;
    // answers that depended on the old pick (a feat's own choices, a lineage's traits) no longer apply
    clearPicks(d, id + ">");
    const defs = [...draftChoices(APP, d, "species"), ...draftChoices(APP, d, "bg"), ...draftChoices(APP, d, "class")];
    Object.keys(d.picks).forEach(k => {
      const dep = defs.find(x => x.id === k);
      if (!dep) { if (/^(sp|bg):/.test(k)) delete d.picks[k]; return; }
      if (dep.kind === "text") return;
      const ok = new Set(optionsFor(dep, APP, d).map(o => o.v));
      const kept = [].concat(d.picks[k]).filter(v => ok.has(v));
      if (!kept.length) delete d.picks[k]; else d.picks[k] = dep.n > 1 ? kept : kept[0];
    });
    d.classSkills = d.classSkills.filter(sk => !takenSkills(APP, d).includes(sk));
    render();
    // a pick can open follow-up choices below it: bring the first unanswered one into view
    if (next != null) requestAnimationFrame(() => {
      const f = [...document.querySelectorAll('[data-a="pick"]')].find(b => b.dataset.id.startsWith(id + ">") && b.getAttribute("aria-pressed") !== "true");
      if (f) f.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  },
  bonusMode(el) { APP.createDraft.bonusMode = el.dataset.mode; render(); },
  standardArray() { applyStandardArray(APP.createDraft, APP); APP._cxSwap = null; render(); toast("Standard array placed"); },
  rollStats() { startRolling(APP.createDraft); APP._cxSwap = null; render(); toast("Tap each score to roll it"); },
  rollOne(el) { const v = rollOne(APP.createDraft, el.dataset.ab); if (v != null) { APP._cxPop = true; render(); } },
  cxSwapSel(el) {
    const a = el.dataset.ab, d = APP.createDraft;
    if (!APP._cxSwap) { APP._cxSwap = a; render(); return; }
    if (APP._cxSwap === a) { APP._cxSwap = null; render(); return; }
    swapRolled(d, APP._cxSwap, a); APP._cxSwap = null; render(); toast("Swapped");
  },
  cxPointBuy() { startPointBuy(APP.createDraft); render(); toast("Point buy: 27 points, scores 8 to 15"); },
  cxPb(el) { if (pointBuyStep(APP.createDraft, el.dataset.ab, +el.dataset.dir)) render(); else toast(+el.dataset.dir > 0 ? "Not enough points left for that" : "Scores start at 8"); },
  pickEquip(el) { const d = APP.createDraft; d[el.dataset.which] = el.dataset.k; const n = pruneCart(APP, d); render(); if (n) toast("Your shop list was trimmed to fit your gold"); },
  cxOpenShop() { APP.cxShopQuery = ""; APP.cxShopCat = "All"; openModal({ type: "cxShop" }); },
  cxShopCat(el) { APP.cxShopCat = el.dataset.cat; render(); },
  cxBuy(el) { if (!cartAdd(APP, APP.createDraft, el.dataset.name)) toast("Not enough gold"); render(); },
  cxUnbuy(el) { cartRemove(APP.createDraft, el.dataset.name); render(); },
  randomGear() { randomGear(APP.createDraft); render(); },
  randomName() { rollNameInto(APP.createDraft); },
  randomAlign() { APP.createDraft.alignment = randomAlign(); render(); },
  randomLook() { APP.createDraft.appearance = randomLook(); render(); },
  physRoll() { physRollGo(APP.char, "phys"); },
  physRollDraft() { physRollGo(APP.createDraft, "draft"); },
  randomStory() { APP.createDraft.backstory = randomStory(APP.createDraft); render(); },
  randomDetails() {
    const d = APP.createDraft, run = () => { d.name = randomName(d); d.alignment = randomAlign(); d.appearance = randomLook(); d.backstory = randomStory(d); render(); };
    if ((d.appearance || "").trim() || (d.backstory || "").trim()) { APP._ask = { title: "Randomize all?", body: "Name, alignment, appearance and backstory are replaced.", yes: "Replace", no: "Keep mine", run }; openModal({ type: "confirmAsk" }); } else run();
  },
  askYes() { const r = APP._ask && APP._ask.run; APP._ask = null; closeModal(); if (r) r(); },
  askNo() { APP._ask = null; closeModal(); },
  randomPick() {
    const d = APP.createDraft, kind = chapterId(d);
    if (!["class", "species", "background"].includes(kind)) return;
    if (kind === "class" && d.class && !APP._clsOk) { classGuard({ how: "random" }, () => ACTIONS.randomPick()); return; }
    const items = listItems(APP, d, kind);
    if (!items.length) return;
    const it = items[Math.floor(Math.random() * items.length)];
    const snap = APP.rndCard && APP.rndCard.kind === kind ? APP.rndCard.snap : JSON.parse(JSON.stringify(d));
    APP.spUi.k[kind].open = it.name;
    ACTIONS.cxChoose({ dataset: { kind, name: it.name } });
    if (kind !== "class" && draftChoices(APP, d, kind === "background" ? "bg" : "species").length) {
      for (let i = 0; i < 4; i++) randomize(draftChoices(APP, d, kind === "background" ? "bg" : "species"), APP, d);
      d.classSkills = d.classSkills.filter(sk => !takenSkills(APP, d).includes(sk)); render();
    }
    APP.rndCard = { kind, name: it.name, snap }; render();
    requestAnimationFrame(() => { const r = document.getElementById("rnd-card"); if (r) r.scrollIntoView({ block: "center", behavior: "smooth" }); });
  },
  rndUndo() {
    const c = APP.rndCard, d = APP.createDraft; if (!c || !d) return;
    Object.keys(d).forEach(k => delete d[k]); Object.assign(d, JSON.parse(JSON.stringify(c.snap))); APP.rndCard = null; render();
  },
  rndKeep() { APP.rndCard = null; render(); },
  rndView() {
    const c = APP.rndCard; if (!c) return;
    APP.spUi.k[c.kind].open = c.name; render();
    requestAnimationFrame(() => { const r = mount.querySelector(".sp-row.open"); if (r) r.scrollIntoView({ block: "start", behavior: "smooth" }); });
  },
  randomSkills() {
    const d = APP.createDraft;
    for (let i = 0; i < 2; i++) randomize(draftChoices(APP, d, "class"), APP, d);
    const taken = takenSkills(APP, d);
    const { from, n } = classSkillOptions(APP, d);
    const pool = from.filter(id => !taken.includes(id)).sort(() => Math.random() - 0.5);
    d.classSkills = pool.slice(0, n); render();
  },
  randomAll() {
    if (APP.createDraft.class && !APP._clsOk) { classGuard({ how: "all" }, () => ACTIONS.randomAll()); return; }
    randomFill(APP.createDraft, generateRandom);
    APP.createDraft.chapter = CHAPTERS.length - 1;
    render(); window.scrollTo(0, 0); toast("Random character ready");
  },
  toggleSkill(el) {
    const d = APP.createDraft, id = el.dataset.id, i = d.classSkills.indexOf(id);
    if (i >= 0) d.classSkills.splice(i, 1); else d.classSkills.push(id);
    render();
  },
  finishCreate() {
    const d = APP.createDraft;
    if (!d) return;
    if (!validateAll(d, APP).valid) { // an earlier step is unfinished: go there and flag it; otherwise the name
      const i = CHAPTERS.findIndex(c => c.id !== "finish" && !validateChapter(c.id, d, APP).valid);
      if (i >= 0) { d.chapter = i; d.query = ""; render(); requestAnimationFrame(() => cxFlagNeed(APP)); } else cxFlagNeed(APP);
      return;
    } // also stops a second tap while the sheet opens
    const cp = choicePlan(d, APP);
    const char = store.normalize(buildCharacter(d, APP), APP.library);
    const goldOnly = char.inventory.length === 0 && (char.coins.gp > 0);
    APP.char = char; APP.screen = "sheet"; save();
    store.setActiveId(char.id); APP.prefs.lastChar = char.id; APP.prefs.recent = { ...(APP.prefs.recent || {}), [char.id]: Date.now() }; savePrefs();
    clearDraft(); APP.createDraft = null; APP.progressOpen = false; APP.sheetTab = "stats"; APP.roll = null; APP.lvl = null;
    APP.shopAfterChoices = goldOnly;
    if (cp && (cp.steps.length || cp.expertise)) { APP.lvl = cp.lvl; applyLevelUp(); } // applies subclass, spells, invocations... and opens the sheet
    else {
      if (goldOnly) { APP.shopAfterChoices = false; APP.charSub = "gear"; APP.classicSub = "gear"; APP.shopQuery = ""; APP.shopCat = "All"; APP.shopTrained = true; APP.sheetTab = "shop"; }
      render(); window.scrollTo(0, 0);
    }
    if (goldOnly) toast("Spend your gold on starting gear");
  },

  // sheet nav
  // Back: the previous place in the history (Main menu when there is none). The portrait jumps to the character.
  navBack() {
    // One step at a time: an open window closes first, then a detail inside the page, then the page itself.
    if (APP.modal) { closeModal(); return; }
    // An entry opened straight from a sheet chip goes back to the sheet in one step, not via the glossary list.
    const direct = APP._glDirect && APP.screen === "rules" && APP.gl && APP.gl.sel === APP._glDirect; APP._glDirect = null;
    const inner = direct ? null : [...document.querySelectorAll('[data-a="spgBack"],[data-a="glBack"],[data-a="nbBack"]')].find(e => e.offsetParent !== null);
    if (inner && !(inner.closest(".sheetbar") )) { ACTIONS[inner.dataset.a](inner); return; }
    const t = navTop(APP.nav || navBlank());
    APP.hubOpen = false;
    const l = navHere(APP);
    if (l && l.screen === "sheet" && l.tab === "stats" && l.sub && !MAIN_SUB.includes(l.sub)) { APP.classicSub = "sheet"; render(); window.scrollTo(0, 0); return; }
    if (!t || t.screen === "home" || (t.screen === "sheet" && !(APP.char && APP.char.id === t.id))) { ACTIONS.backToRoster(); return; }
    APP.nav = { stack: APP.nav.stack.slice(0, -1), last: APP.nav.last }; APP._navBack = true;
    if (t.screen === "sheet") {
      APP.screen = "sheet"; APP.sheetTab = t.tab; APP.selItem = null;
      if (t.tab === "stats" && t.sub) { APP.classicSub = t.sub; }
    } else { save(); store.setActiveId(null); APP.char = null; APP.roll = null; APP.screen = t.screen; }
    render(); window.scrollTo(0, 0);
  },
  toCharacter() { if (!APP.char) return; APP.hubOpen = false; closeModal(); APP.selItem = null; APP.sheetTab = "stats"; render(); window.scrollTo(0, 0); },
  backToRoster() { save(); store.setActiveId(null); APP.char = null; APP.roll = null; APP.screen = "home"; render(); window.scrollTo(0, 0); },
  sheetTab(el) { if (el.dataset.tab === "rules") return ACTIONS.goRules(); if (el.dataset.tab === "notes") return ACTIONS.goNotes(); if (el.dataset.tab !== "planner") APP.plSrc = null; APP.sheetTab = el.dataset.tab; APP.selItem = null; APP.hubOpen = false; render(); window.scrollTo(0, 0); },
  glCat(el) { const g = glState(APP); Object.assign(g, { cat: el.dataset.cat, picked: true, sel: null, f: {}, sort: "", desc: false, limit: 150 }); glRefresh({ tabs: 1, filters: 1, list: 1, pane: 1 }); },
  glFilter(el) { const g = glState(APP); g.f[el.dataset.id] = el.value; g.limit = 150; glRefresh({ filters: 1, list: 1 }); },
  glClear() { glState(APP).f = {}; glState(APP).limit = 150; glRefresh({ filters: 1, list: 1 }); },
  glSort(el) { const g = glState(APP), k = el.dataset.k; if (g.sort === k) { if (g.desc) { g.sort = ""; g.desc = false; } else g.desc = true; } else { g.sort = k; g.desc = false; } glRefresh({ list: 1 }); },
  glMore() { glState(APP).limit += 150; glRefresh({ list: 1 }); },
  glOpen(el) { const g = glState(APP); APP._glRecent = pushRecent(recentOf(APP), el.dataset.id); saveRecent(APP._glRecent); APP._glY = window.scrollY; g.sel = el.dataset.id; glRefresh({ list: 0, pane: 1 }); document.querySelectorAll("#results-rules .gl-row").forEach(r => r.classList.toggle("sel", r.querySelector(".gl-open")?.dataset.id === g.sel)); if (!window.matchMedia("(min-width: 900px)").matches) window.scrollTo(0, 0); else { const p = document.getElementById("gl-pane"); if (p) p.scrollTop = 0; } },
  glBack() { glState(APP).sel = null; glRefresh({ pane: 1, list: effCat(APP) === "home" ? 1 : 0 }); document.querySelectorAll("#results-rules .gl-row.sel").forEach(r => r.classList.remove("sel")); const y = APP._glY || 0; requestAnimationFrame(() => window.scrollTo(0, y)); },
  glMark(el) {
    APP.marks = toggleMark(marksOf(APP), el.dataset.id); saveMarks(APP.marks);
    const on = APP.marks.includes(el.dataset.id);
    document.querySelectorAll(`.gl-star[data-id="${CSS.escape(el.dataset.id)}"]`).forEach(b => { b.setAttribute("aria-pressed", String(on)); b.classList.remove("pop"); void b.offsetWidth; if (on) b.classList.add("pop"); });
    glRefresh({ tabs: 1, list: effCat(APP) === "marks" && !on ? 1 : 0 });
  },
  openEdit() { openModal({ type: "edit" }); },
  jumpOpen() {
    if (APP.screen !== "sheet" || !APP.char) return;
    APP.hubOpen = false; APP.jumpQ = ""; APP.jumpSel = 0; openModal({ type: "jump" });
    setTimeout(() => { const i = document.getElementById("jump-q"); if (i) i.focus(); }, 60);
  },
  jumpGo(el) {
    const it = (APP._jumpItems || [])[+el.dataset.i]; if (!it) return;
    if (it.q) APP.sheetQuery = it.q;
    closeModal();
    if (it.stats) { APP.sheetTab = "stats"; APP.selItem = null; }
    const fn = ACTIONS[it.a];
    if (fn) fn({ dataset: { ...it.data }, closest: () => null, getAttribute: () => null });
  },
  askDelete() { openModal({ type: "confirmDelete" }); },
  goGraveyard() { APP.regTab = "dead"; APP.screen = "roster"; render(); window.scrollTo(0, 0); },
  regTab(el) { APP.regTab = el.dataset.v === "dead" ? "dead" : "living"; render(); },
  regEdit(el) { ACTIONS.openChar(el); ACTIONS.openEdit(); },
  async regPdf(el) {
    const raw = store.getCharacter(el.dataset.id); if (!raw) return;
    const c = store.normalize(raw, APP.library);
    toast("Making the sheet");
    try { await downloadSheetPdf(APP, c); toast("PDF saved"); } catch (e) { console.error(e); toast("PDF failed. Check your connection"); }
  },
  regBackup(el) { const raw = store.getCharacter(el.dataset.id); if (!raw) return; exportChars([raw.id], raw.name); APP.prefs.lastBackup = Date.now(); savePrefs(); },
  // Delete from the register: the delete window works on APP.char, so it is set for the window only.
  regDelete(el) {
    const raw = store.getCharacter(el.dataset.id); if (!raw) return;
    APP.char = store.normalize(raw, APP.library); APP._regDel = true; openModal({ type: "confirmDelete" });
  },
  markDeadAsk() { openModal({ type: "died" }); },
  confirmDead() {
    const c = APP.char, v = ((document.getElementById("f-cause") || {}).value || "").trim().slice(0, 300);
    const w = ((document.getElementById("f-words") || {}).value || "").trim().slice(0, 200);
    if (c.dead) { sign(c, v, w); closeModal(); saveAndRender(); return; }
    killCharacter(c, v, w); closeModal(); saveAndRender(); toast(`${c.name} has fallen`);
  },
  homeLife(el) { APP.homeTab = el.dataset.v === "dead" ? "dead" : "living"; APP.homeQ = ""; render(); },
  notDead() { const c = APP.char; if (!c || !c.dead) { closeModal(); return; } undoDeath(c); APP._diedFresh = null; closeModal(); saveAndRender(); toast(`${c.name} is not dead`); },
  editCause() { openModal({ type: "died" }); },
  reviveAsk(el) { openModal({ type: "revive", id: el.dataset.id, name: el.dataset.name }); },
  reviveGo() {
    const id = APP.modal && APP.modal.id, open = APP.char && APP.char.id === id;
    const c = open ? APP.char : (store.getCharacter(id) ? store.normalize(store.getCharacter(id), APP.library) : null);
    if (!c) { closeModal(); return; }
    reviveChar(c);
    if (open) { closeModal(); saveAndRender(); } else { store.saveCharacter(c); closeModal(); render(); }
    toast(`${c.name} is back`);
  },
  openStorageInfo() { openModal({ type: "storage" }); },
  installAck() {
    try { localStorage.setItem(LS_INSTALL_INTRO, String(Date.now())); } catch (e) { }
    closeModal();
    if (!storageAcked()) openModal({ type: "storage", first: true });
  },
  storageAck() {
    try { localStorage.setItem(LS_STORAGE_INTRO, String(Date.now())); } catch (e) { }
    closeModal();
    store.requestPersistence().then(p => { APP.persisted = !!p; render(); }).catch(() => { });
  },
  openTrash() { openModal({ type: "trash" }); },
  trashRestore(el) {
    const c = trashTake(el.dataset.id);
    if (!c) { render(); return; }
    const have = store.getCharacter(c.id);
    const back = store.normalize(have ? { ...c, id: store.newId() } : c, APP.library);
    store.saveCharacter(back);
    if (!trashList().length) closeModal(); else render();
    toast(`${back.name} restored`); render();
  },
  cancelDelete() { if (APP._regDel) { APP._regDel = false; APP.char = null; APP.modal = null; render(); return; } APP.modal = { type: "edit" }; render(); },
  deleteChar() {
    const typed = ((document.getElementById("del-name") || {}).value || "").trim().toLowerCase();
    if (typed !== String(APP.char.name || "Unnamed").trim().toLowerCase()) { toast("Name does not match"); return; }
    const gone = JSON.parse(JSON.stringify(APP.char)), name = gone.name;
    trashAdd(gone);
    store.deleteCharacter(gone.id);
    APP.char = null; APP._regDel = false; APP.modal = null; APP.screen = "roster"; render();
    toast(`${name} deleted. Restore in 30 days`, { action: "Undo", onAction: () => { const c = trashTake(gone.id); if (c) store.saveCharacter(c); render(); toast(`${name} is back`); } });
  },
  async downloadPdf() {
    if (!APP.char) return;
    toast("Making your character sheet...");
    try { await downloadSheetPdf(APP, APP.char); toast("Character sheet saved as a PDF"); }
    catch (e) { console.error(e); toast("PDF failed. Check your connection"); }
  },
  exportOne() { exportChars([APP.char.id], APP.char.name); APP.prefs.lastBackup = Date.now(); savePrefs(); },
  toggleSaveProf(el) {
    const a = el.dataset.ab, list = APP.char.saveProf, i = list.indexOf(a);
    if (el.checked && i < 0) list.push(a); if (!el.checked && i >= 0) list.splice(i, 1);
    saveAndRender();
  },

  // HP & rests
  hpApply(el) { applyHp(el.dataset.mode); },
  deathSave(el) {
    if (APP.ds && APP.ds.busy) return;
    const ds = APP.char.deathSaves, k = el.dataset.kind, i = +el.dataset.i;
    ds[k] = ds[k] === i + 1 ? i : i + 1;
    checkDeath(APP.char);
    saveAndRender();
  },
  rollDeathSave() { if (APP.modal) closeModal(); dsRun(); },
  dsRoll() { dsRun(); },
  dsMode(el) { APP.ds = { ...(APP.ds || {}), mode: el.dataset.v }; dsPaint(); },
  dsLucky() { APP.ds = { ...(APP.ds || {}), lucky: !(APP.ds || {}).lucky }; dsPaint(); },
  dsKeep() { const f = APP._dsChoice; APP._dsChoice = null; if (f) f("keep"); },
  dsReroll(el) { const f = APP._dsChoice; APP._dsChoice = null; if (f) f(el.dataset.id); },
  dsWake() { const c = APP.char; c.hp.cur = 1; c.deathSaves = { success: 0, fail: 0 }; APP.ds = {}; saveAndRender(); toast("Back up with 1 HP"); },
  openShortRest() { openModal({ type: "shortRest", log: [] }); },
  spendHitDie() {
    const c = APP.char;
    if (c.hitDice.spent >= c.hitDice.total) return;
    const twice = collectEffects(c).some(e => e.t === "hd.double"), roll = rollDie(c.hitDice.die), gain = Math.max(1, roll + abilityMod(abilScore(c, "con"))) * (twice ? 2 : 1); // Periapt of Wound Closure
    c.hitDice.spent += 1;
    const before = c.hp.cur;
    c.hp.cur = Math.min(c.hp.max, c.hp.cur + gain);
    APP.modal.log.push(`Rolled ${roll} on d${c.hitDice.die} \u2192 healed ${c.hp.cur - before}`);
    saveAndRender();
  },
  finishShortRest() {
    const c = APP.char;
    slotRows(c.class, c.level).filter(r => r.pact).forEach(r => { c.spellcasting.slotsUsed[r.level - 1] = 0; });
    shortRestRefill(c.resources);
    c.active = [];
    save(); closeModal();
    toast("Short rest done" + (c.class === "Warlock" ? " \u2014 pact slots back" : ""));
  },
  openLongRest() { openModal({ type: "longRest", sel: {}, need: rationsNeed(APP.char) }); },
  lrPick(el) { const m = APP.modal; m.sel = m.sel || {}; m.sel[el.dataset.id] = el.dataset.v; render(); },
  lrStep(el) { APP.modal.step = +el.dataset.n; render(); const b = modalRoot.querySelector(".modal-body"); if (b) b.scrollTop = 0; },
  lrSpells() { closeModal(); APP.sheetTab = "stats"; APP.charSub = "spells"; APP.classicSub = "spells"; render(); },
  swapDrop(el) { const m = APP.modal, k = el.dataset.id; m.sel = m.sel || {}; const same = m.sel[k + ".drop"] === el.dataset.v; m.sel[k + ".drop"] = same ? "" : el.dataset.v; m.sel[k + ".add"] = ""; render(); },
  swapAdd(el) { const m = APP.modal, k = el.dataset.id; m.sel = m.sel || {}; m.sel[k + ".add"] = m.sel[k + ".add"] === el.dataset.v ? "" : el.dataset.v; render(); },
  swapClear(el) { const m = APP.modal, k = el.dataset.id; m.sel = m.sel || {}; m.sel[k + ".drop"] = ""; m.sel[k + ".add"] = ""; render(); },
  confirmLongRest() {
    const c = APP.char, m = APP.modal || {};
    const need = rationsNeed(c, APP.prefs.restRations != null ? APP.prefs.restRations : 1), had = rationsHave(c);
    if (had < need) { toast("Not enough rations"); return; }
    const gains = restAutoGains(APP.library, c, findFeat), rows = restPlan(c, gains).map(r => ({ ...r, tone: "good" }));
    if (need) rows.unshift({ label: "Rations eaten", icon: ICONS.ration, from: String(had), to: String(had - need), tone: had - need ? "" : "warn" });
    spendRations(c, need);
    const picked = applyRestPicks(c, APP.library, m.sel || {}, allWeapons(APP.library, APP.campaign));
    c.hp.cur = c.hp.max; c.hp.temp = 0;
    c.spellcasting.slotsUsed = c.spellcasting.slotsUsed.map(() => 0);
    c.hitDice.spent -= hitDiceBack(c);
    if (gains.includes("Heroic Inspiration")) c.inspiration = true;
    refillCounters(c, rollFormula).forEach(x => { const row = rows.find(r => r.res === x.name); if (row) row.to = `${x.left}/${x.max} (${x.dice}: ${x.total})`; });
    c.deathSaves = { success: 0, fail: 0 };
    c.exhaustion = Math.max(0, c.exhaustion - 1);
    c.concentration = null;
    c.active = [];
    c.prepBase = preparedNames(c);
    if (elx.has(c)) { elx.longRest(c); rows.push({ label: "Elixirs", from: "0", to: String(c.elixirs.length), tone: "good" }); }
    save();
    APP.modal = { type: "restDone", rows, log: picked.log, random: picked.random }; render();
  },

  // level up (full screen)
  openAc() { openModal({ type: "ac" }); },
  openLevelMenu() { openModal({ type: "levelMenu" }); },
  lvlMode(el) { APP.char.levelMode = el.dataset.v; save(); render(); },
  addXp() { const v = Math.floor(Number(document.getElementById("xp-add")?.value)); if (!(v > 0)) { toast("Type how much XP to add"); return; } const c = APP.char, before = c.xp || 0, p = xpPreview(c.level, before, v); c.xp = before + v; save(); render(); toast(`+${v} XP`);
    if (p.crosses && c.level < 20 && APP.prefs.fxlevel !== false) levelUpFx(p.reached, reducedMotion()); },
  setXp() { const v = Math.floor(Number(document.getElementById("xp-set")?.value)); if (!(v >= 0)) return; APP.char.xp = v; save(); render(); },
  askDelevel() { if ((APP.char.level || 1) > 1) openModal({ type: "delevel" }); },
  confirmDelevel() {
    const c = APP.char, from = c.level;
    if (!deLevel(c)) { closeModal(); return; }
    syncHp(c); c.hp.cur = Math.min(c.hp.cur, c.hp.max); c.hp.cur = Math.max(c.hp.cur, 1);
    ensureLuck(c); closeModal(); saveAndRender(); toast(`Level ${from} removed`);
  },
  startLevelUp() { closeModal(); if ((APP.char.level || 1) >= 20) { toast("Already level 20"); return; } ACTIONS.openLevelUp(); },
  openLevelUp() {
    const d = newLevelDraft(APP.char); APP.lvl = d; APP.screen = "levelup"; APP.roll = null;
    let pf = null;
    try { pf = APP.char.plan ? levelPrefill(APP.char.plan, APP.char, d.next, { library: APP.library, campaign: APP.campaign, now: "" }) : null; } catch (e) { pf = null; }
    if (pf) {
      for (const k of [...PLAN_FIELDS, "featNeedsAb"]) d[k] = pf.draft[k];
      d.plan = { entry: pf.entry, ids: pf.ids, dropped: pf.dropped, total: pf.total, complete: pf.complete, firstOpen: pf.firstOpen };
    }
    render(); window.scrollTo(0, 0);
    if (pf) openModal({ type: "planned" });
  },
  plTab(el) { APP.plTab = el.dataset.v === "builds" ? "builds" : "plan"; render(); },
  buildOpen(el) { openModal({ type: "build", id: el.dataset.id }); },
  buildSaveOpen() { openModal({ type: "buildSave" }); setTimeout(() => { const f = document.getElementById("f-bname"); if (f) { f.focus(); f.select(); } }, 60); },
  buildSave() {
    const c = APP.char, f = document.getElementById("f-bname"), list = buildsOf(APP);
    if (list.length >= BLD.MAX_BUILDS) { toast(`${BLD.MAX_BUILDS} builds max`); return; }
    const b = BLD.fromPlan(c, ((f && f.value) || "").trim() || c.class + " build", Date.now());
    if (!Object.keys(b.levels).length) { toast("Nothing planned"); return; }
    APP.builds = [...list, b]; if (!BLD.save(APP.builds)) toast("Couldn't save builds"); closeModal(); render(); toast(`Saved "${b.name}"`);
  },
  buildRenameOpen(el) { openModal({ type: "buildRename", id: el.dataset.id }); setTimeout(() => { const f = document.getElementById("f-bren"); if (f) { f.focus(); f.select(); } }, 60); },
  buildRename(el) {
    const b = buildsOf(APP).find(x => x.id === el.dataset.id), f = document.getElementById("f-bren"); if (!b) return;
    const n = ((f && f.value) || "").trim().slice(0, 30); if (!n) { toast("Name needed"); return; }
    b.name = n; b.updated = Date.now(); BLD.save(APP.builds); closeModal(); render(); toast("Renamed");
  },
  buildDelAsk(el) {
    const b = buildsOf(APP).find(x => x.id === el.dataset.id); if (!b) return;
    APP._ask = { title: `Delete ${b.name}?`, body: "The build is removed. Your plan stays.", yes: "Delete", no: "Keep", run: () => {
      const before = APP.builds; APP.builds = before.filter(x => x.id !== b.id); BLD.save(APP.builds); render();
      toast(`Deleted ${b.name}`, { action: "Undo", onAction: () => { APP.builds = before; BLD.save(before); render(); } });
    } };
    openModal({ type: "confirmAsk" });
  },
  buildExportOpen(el) { openModal({ type: "buildExport", id: el.dataset.id }); },
  async buildExportCopy() { const t = document.getElementById("b-code"); if (!t) return; try { await navigator.clipboard.writeText(t.value); toast("Code copied"); } catch (e) { t.focus(); t.select(); toast("Select and copy the code"); } },
  buildExportSave(el) { const b = findBuild(APP, el.dataset.id); if (!b) return; const safe = b.name.replace(/[^\w-]+/g, "-").slice(0, 30) || "build"; shareOrDownload(`build-${safe}-${dateStamp()}.json`, JSON.stringify(BLD.file(b), null, 1)); },
  buildImportOpen() { openModal({ type: "buildImport" }); },
  buildImportGo() {
    const m = APP.modal, ta = document.getElementById("b-imp"); if (!m || !ta) return;
    m.text = ta.value; const list = buildsOf(APP);
    let b; try { b = BLD.decode(ta.value); } catch (e) { m.error = e.message; render(); return; }
    if (list.length >= BLD.MAX_BUILDS) { m.error = `${BLD.MAX_BUILDS} builds max.`; render(); return; }
    b.id = BLD.newId(); b.created = b.updated = Date.now(); APP.builds = [...list, b]; BLD.save(APP.builds); closeModal(); render(); toast("Imported");
  },
  buildApply(el) {
    const c = APP.char, b = buildsOf(APP).find(x => x.id === el.dataset.id); if (!b) return;
    const r = BLD.report(b, c, plannerEnv(APP)); if (!r.classOk || !r.n) return;
    const before = JSON.parse(JSON.stringify(c.plan || { levels: {} }));
    c.plan = r.plan; closeModal(); saveAndRender();
    toast(`Applied ${r.n} level${r.n === 1 ? "" : "s"}`, { action: "Undo", onAction: () => { if (planEmpty(before)) delete c.plan; else c.plan = before; saveAndRender(); } });
  },
  plannerOpen() { openPage("planner"); },
  plannerEdit(el) {
    const lv = +el.dataset.lv, real = APP.char, plan = planSource(APP, real).plan, env = plannerEnv(APP);
    const pr = projectTo(real, plan, lv - 1, env).char;
    const d = newLevelDraft(pr), e = draftFor(lv, plan.levels[lv]);
    for (const k of [...PLAN_FIELDS]) d[k] = e[k];
    settleFeat(d, pr, env);
    d.planMode = { level: lv };
    APP._planReal = real; APP.char = pr; APP.lvl = d; APP.screen = "levelup"; render(); window.scrollTo(0, 0);
  },
  planClearStep() {
    const d = APP.lvl, st = levelPlan(APP).steps[d.step], blank = draftFor(d.next, {});
    for (const k of STEP_FIELDS[st.id] || []) d[k] = blank[k];
    d.featNeedsAb = false; render();
  },
  planSave() {
    const d = APP.lvl, real = APP._planReal, lv = d.planMode.level;
    let plan = cleanPlan(planSource(APP, real).plan);
    for (const s of levelPlan(APP).steps) {
      if (!(s.id in STEP_FIELDS)) continue;
      plan = stepSet(s.id, d) ? setLevel(plan, lv, Object.fromEntries(STEP_FIELDS[s.id].map(k => [k, d[k]]))) : clearStep(plan, lv, s.id);
    }
    planPut(real, plan);
    planLeave(); save(); render(); window.scrollTo(0, 0); toast("Plan saved");
  },
  plannerClear(el) {
    const lv = +el.dataset.lv;
    APP._ask = { title: `Clear level ${lv} plan?`, body: "Its planned choices are removed.", yes: "Clear level", no: "Keep", run: () => {
      const c = APP.char, before = JSON.parse(JSON.stringify(planSource(APP, c).plan)), p = cleanPlan(before); delete p.levels[lv];
      planPut(c, p); saveAndRender(); toast(`Level ${lv} plan cleared`, { action: "Undo", onAction: () => { planPut(c, before); saveAndRender(); } });
    } };
    openModal({ type: "confirmAsk" });
  },
  plannerClearAll() {
    APP._ask = { title: "Clear the whole plan?", body: "Every planned level is removed.", yes: "Clear plan", no: "Keep", run: () => {
      const c = APP.char, before = JSON.parse(JSON.stringify(planSource(APP, c).plan)), p = cleanPlan(before);
      for (const l of Object.keys(p.levels)) if (+l > c.level) delete p.levels[l];
      planPut(c, p); saveAndRender(); toast("Plan cleared", { action: "Undo", onAction: () => { planPut(c, before); saveAndRender(); } });
    } };
    openModal({ type: "confirmAsk" });
  },
  bldTab(el) { APP.bldTab = el.dataset.v === "browse" ? "browse" : "mine"; render(); },
  buildNew() {
    const c = APP.char, list = buildsOf(APP); if (list.length >= BLD.MAX_BUILDS) { toast(`${BLD.MAX_BUILDS} builds max`); return; }
    const b = BLD.clean({ name: c.class + " build", src: "mine", for: { class: c.class, subclass: c.subclass || "" }, levels: {}, created: Date.now(), updated: Date.now() });
    APP.builds = [...list, b]; BLD.save(APP.builds); APP.plSrc = b.id; render(); window.scrollTo(0, 0);
  },
  buildEdit(el) { const b = buildsOf(APP).find(x => x.id === el.dataset.id); if (!b || b.for.class !== APP.char.class) return; APP.plSrc = b.id; closeModal(); render(); window.scrollTo(0, 0); },
  buildEditDone() { APP.plSrc = null; APP.plTab = "builds"; APP.bldTab = "mine"; render(); window.scrollTo(0, 0); },
  buildKeep(el) {
    const p = findBuild(APP, el.dataset.id), list = buildsOf(APP); if (!p) return;
    if (list.length >= BLD.MAX_BUILDS) { toast(`${BLD.MAX_BUILDS} builds max`); return; }
    APP.builds = [...list, BLD.clean({ ...p, id: "", src: "mine", created: Date.now(), updated: Date.now() })]; BLD.save(APP.builds); APP.bldTab = "mine"; closeModal(); render(); toast("Saved a copy");
  },
  planView() { closeModal(); APP.lvl.step = 0; render(); window.scrollTo(0, 0); },
  planContinue() {
    closeModal();
    const p = levelPlan(APP), d = APP.lvl, i = d.plan.complete || !d.plan.firstOpen ? p.steps.length - 1 : p.steps.findIndex(s => s.id === d.plan.firstOpen);
    d.step = Math.max(0, i); render(); window.scrollTo(0, 0);
  },
  lvlClassInfo() { openModal({ type: "clsSummary" }); },
  planIgnore() { if (APP.modal && APP.modal.type === "planned") closeModal(); APP.lvl = newLevelDraft(APP.char); render(); window.scrollTo(0, 0); },
  startFirstChoices() { APP.lvl = newLevelDraft(APP.char, { fromCreation: true }); APP.screen = "levelup"; render(); window.scrollTo(0, 0); },
  lvlCancel() { if (APP._planReal) { planLeave(); render(); window.scrollTo(0, 0); return; } APP.lvl = null; APP.screen = "sheet"; render(); window.scrollTo(0, 0); },
  lvlPrev() { APP.lvl.step = Math.max(0, APP.lvl.step - 1); APP.lvl.query = ""; render(); window.scrollTo(0, 0); },
  lvlNext() {
    const p = levelPlan(APP), st = p.steps[APP.lvl.step];
    if (!APP.lvl.planMode && !stepValid(APP, st)) return;
    APP.lvl.step += 1; APP.lvl.query = ""; render(); window.scrollTo(0, 0);
  },
  lvlGoto(el) { APP.lvl.step = +el.dataset.i; APP.lvl.query = ""; render(); window.scrollTo(0, 0); },
  lvlHp(el) {
    const d = APP.lvl;
    if (d.rolled) { d.hpMode = "roll"; return; } // already rolled: locked in
    d.hpMode = el.dataset.mode;
    if (d.hpMode === "roll") { d.askRoll = !d.askRoll; render(); return; } // confirm first: a roll is final
    d.askRoll = false; render();
  },
  lvlRollGo() {
    const d = APP.lvl; if (d.rolled) return;
    d.hpMode = "roll"; d.askRoll = false; d.rolled = rollDie(APP.char.hitDice.die || 8);
    if (!d.fromCreation) { APP.char.hpRoll = { level: d.next, v: d.rolled }; save(); }
    render();
  },
  lvlRollCancel() { APP.lvl.askRoll = false; APP.lvl.hpMode = "avg"; render(); },
  lvlGap(el) { const d = APP.lvl; d.gapMode = d.gapMode === el.dataset.v ? "" : el.dataset.v; Object.assign(d, { feat: "", featAb: "", featNeedsAb: false, fxOpen: false, query: "" }); render(); },
  scOpen(el) { openModal({ type: "subclass", name: el.dataset.name }); },
  scStep(el) {
    const subs = scList(APP), i = subs.findIndex(x => x.name === APP.modal.name), n = subs[i + Number(el.dataset.n)];
    if (n) { APP.modal.name = n.name; render(); const b = modalRoot.querySelector(".scscroll"); if (b) b.scrollTop = 0; }
  },
  scPick(el) {
    const name = el.dataset.name, was = APP.lvl.subclass === name;
    APP.lvl.subclass = was ? "" : name; render();
    if (!was) setTimeout(() => { if (APP.modal && APP.modal.type === "subclass") closeModal(); }, 120);
  },
  lvlAsiSplit(el) { Object.assign(APP.lvl, { asiSplit: el.dataset.v, a2: "", a1a: "", a1b: "" }); render(); },
  lvlAsiPick(el) {
    const d = APP.lvl, ab = el.dataset.ab;
    if (d.asiSplit === "2") d.a2 = d.a2 === ab ? "" : ab;
    else if (d.a1a === ab) d.a1a = "";
    else if (d.a1b === ab) d.a1b = "";
    else if (!d.a1a) d.a1a = ab;
    else d.a1b = ab;
    render();
  },
  featOpen(el) { APP.featUi.open = el.dataset.name; render(); },
  featClose() { APP.featUi.open = null; render(); },
  featCloseBackdrop() { APP.featUi.open = null; render(); },
  featSort(el) { APP.featUi.sort = el.value; render(); },
  featType(el) { APP.featUi.type = el.value; render(); },
  featChoose(el) { APP.featUi.open = null; ACTIONS[el.dataset.pick]({ dataset: { name: el.dataset.name } }); },
  lvlFeat(el) {
    const d = APP.lvl, name = el.dataset.name;
    d.feat = d.feat === name ? "" : name;
    Object.assign(d, { featAb: "", featNeedsAb: false, fxOpen: false, a2: "", a1a: "", a1b: "" });
    d.asiMode = d.feat === ASI_FEAT ? "asi" : "feat";
    const f = d.feat && d.feat !== ASI_FEAT ? featDef(APP, d.feat) : null;
    const inc = f && featAbilityIncrease(f, APP.char);
    if (inc) {
      const open = inc.options.filter(a => APP.char.abilities[a] < inc.cap);
      if (open.length === 1) d.featAb = open[0];
      else if (open.length > 1) d.featNeedsAb = true;
      d.fxOpen = true;
    }
    render();
  },
  lvlFeatClear() { Object.assign(APP.lvl, { feat: "", featAb: "", featNeedsAb: false, fxOpen: false }); render(); },
  lvlFeatAb(el) { APP.lvl.featAb = APP.lvl.featAb === el.dataset.ab ? "" : el.dataset.ab; render(); },
  fxToggle() { APP.lvl.fxOpen = !APP.lvl.fxOpen; render(); },
  lvlStyle(el) { APP.lvl.style = el.dataset.name; render(); },
  lvlOrder(el) { APP.lvl.order = el.dataset.name; render(); },
  lvlLanguage(el) { APP.lvl.language = el.dataset.name; render(); },
  lvlExpertise(el) { toggleIn(APP.lvl.expertise, el.dataset.id); render(); },
  lvlMastery(el) { toggleIn(APP.lvl.mastery, el.dataset.name); render(); },
  lvlOption(el) { toggleIn(APP.lvl.options, el.dataset.name); render(); },
  lvlCantrip(el) { toggleIn(APP.lvl.cantrips, el.dataset.name); refreshLevelResults(); },
  lvlSpell(el) { toggleIn(APP.lvl.spells, el.dataset.name); refreshLevelResults(); },
  lvlRandomStep() {
    const d = APP.lvl, step = levelPlan(APP).steps[d.step];
    if (!step) return;
    const snap = d.rnd && d.rnd.step === step.id ? d.rnd.snap : JSON.parse(JSON.stringify(RND_FIELDS.reduce((o, k) => (o[k] = d[k], o), {})));
    Object.assign(d, JSON.parse(JSON.stringify(snap)));
    randomizeStep(APP, APP.char, d, step); d.rnd = { step: step.id, snap }; render(); window.scrollTo(0, 0);
  },
  lvlRndUndo() { const d = APP.lvl; if (d.rnd) { Object.assign(d, JSON.parse(JSON.stringify(d.rnd.snap))); d.rnd = null; render(); } },
  lvlRndKeep() {
    const d = APP.lvl; d.rnd = null;
    const plan = levelPlan(APP), step = plan.steps[d.step], last = d.step === plan.steps.length - 1;
    if (!last && step && stepValid(APP, step)) { if (APP.screen === "create") ACTIONS.nextStep(); else ACTIONS.lvlNext(); } else render();
  },
  lvlShowAll(el) { APP.lvl.showAll = el.checked; render(); },
  lvlConfirm() { applyLevelUp(); },

  // conditions & concentration
  statusOpen() { openModal({ type: "status" }); },
  statusCfgOpen() { openModal({ type: "statusCfg" }); },
  hubToggle() { APP.hubOpen = !APP.hubOpen; render(); },
  hubClose() { if (APP.hubOpen) { APP.hubOpen = false; render(); } },
  moreGo(el) { APP.hubOpen = false; closeModal(); const a = el.dataset.go; if (ACTIONS[a]) ACTIONS[a](el.dataset.tab ? { dataset: { tab: el.dataset.tab } } : el); },
  toolsAll() { APP.hubOpen = false; APP.cfg = { edit: false, slot: null }; openModal({ type: "allTools" }); },
  hubGo(el) {
    const t = TOOLS.find(x => x[0] === el.dataset.id); APP.hubOpen = false; if (APP.modal && APP.modal.type === "allTools") APP.modal = null; render();
    if (!t) return;
    const how = t[3], data = {};
    if (how.modal) { ACTIONS.toolOpen({ dataset: { id: how.modal } }); return; }
    for (const m of (how.attrs || "").matchAll(/data-([\w-]+)="([^"]*)"/g)) data[m[1].replace(/-(\w)/g, (x, ch) => ch.toUpperCase())] = m[2];
    if (APP.char && APP.char.dead && !DEAD_OK.has(how.a)) { toast(`${APP.char.name} is dead. Revive them first.`); return; }
    const fn = ACTIONS[how.a]; if (fn) fn({ dataset: data, closest: () => null, getAttribute: () => null });
  },
  restPick() { openModal({ type: "restPick" }); },
  quickEditOpen() { APP.hubOpen = false; APP.cfg = { edit: true, slot: null }; openModal({ type: "allTools" }); },
  cfgEdit() { const g = APP.cfg || (APP.cfg = {}); g.edit = !g.edit; g.slot = null; render(); },
  cfgSlot(el) { const g = APP.cfg || (APP.cfg = { edit: true }), i = +el.dataset.i; g.slot = g.slot === i ? null : i; render(); },
  cfgPut(el) {
    const g = APP.cfg || (APP.cfg = { edit: true }), ids = quickIds(APP.prefs).slice(), id = el.dataset.id, i = ids.indexOf(id), s = g.slot;
    if (s == null) {
      if (i >= 0) { g.slot = i; render(); return; }
      if (ids.length >= QUICK_MAX) { toast("Full. Pick a slot to replace."); return; }
      ids.push(id);
    } else if (i === s) { g.slot = null; render(); return; }
    else if (s >= ids.length) { if (i >= 0) ids.splice(i, 1); ids.push(id); }
    else if (i >= 0) { ids[i] = ids[s]; ids[s] = id; }
    else ids[s] = id;
    g.slot = null; APP.prefs.quick = ids; savePrefs(); render();
  },
  cfgMove(el) {
    const g = APP.cfg || {}, ids = quickIds(APP.prefs).slice(), s = g.slot, t = s + (+el.dataset.d);
    if (s == null || t < 0 || t >= ids.length) return;
    [ids[s], ids[t]] = [ids[t], ids[s]]; g.slot = t; APP.prefs.quick = ids; savePrefs(); render();
  },
  cfgRemove() {
    const g = APP.cfg || {}, ids = quickIds(APP.prefs).slice();
    if (g.slot == null || !ids[g.slot]) return;
    if (ids.length <= 1) { toast("Keep one tool"); return; }
    ids.splice(g.slot, 1); g.slot = null; APP.prefs.quick = ids; savePrefs(); render();
  },
  railQuick() { APP.prefs.railQuick = APP.prefs.railQuick === false; savePrefs(); render(); },
  quickReset() { delete APP.prefs.quick; savePrefs(); render(); },
  toolOpen(el) { openModal({ type: "tool", id: el.dataset.id }); },
  calcKey(el) { APP.calc = calcPress(APP.calc || {}, el.dataset.k); render(); },
  statFxOpen(el) { openModal({ type: "statFx", k: el.dataset.k }); },
  openConditions() { APP.fxQ = ""; APP.fxTab = "all"; openModal({ type: "conditions" }); },
  fxTab(el) { APP.fxTab = el.dataset.v; APP.fxQ = ""; render(); },
  fxPreset(el) {
    const p = SPELL_FX[+el.dataset.i], c = APP.char; if (!p) return;
    c.custom = c.custom || [];
    if (c.custom.some(x => x.label === p.name)) { toast(p.name + " is already active"); return; }
    c.custom.push({ id: store.newId(), t: p.t, v: p.v, label: p.name, kind: "spell" });
    syncHp(c); saveAndRender(); toast(p.name + " applied");
  },
  fxRollDrain(el) {
    const n = document.getElementById("fx-n"); if (n) n.value = rollDie(+el.dataset.d);
  },
  fxDrain() {
    const ab = document.getElementById("fx-ab"), n = document.getElementById("fx-n"), l = document.getElementById("fx-l");
    const v = Math.max(1, Math.min(20, parseInt(n && n.value, 10) || 0));
    if (!ab || !n || !parseInt(n.value, 10)) { toast("Enter an amount"); return; }
    const c = APP.char; c.custom = c.custom || [];
    c.custom.push({ id: store.newId(), t: "abil." + ab.value, v: -v, label: (l && l.value.trim()) || ABILITY_LABEL[ab.value] + " Drain", kind: "drain" });
    syncHp(c); saveAndRender(); toast(ABILITY_LABEL[ab.value] + " lowered by " + v);
  },
  toggleCondition(el) {
    const list = APP.char.conditions, n = el.dataset.name, i = list.indexOf(n);
    if (i >= 0) list.splice(i, 1); else list.push(n);
    saveAndRender();
  },
  effectOpen(el) { openModal({ type: "effect", kind: el.dataset.kind, id: el.dataset.id }); },
  effectDrop(el) {
    const c = APP.char, k = el.dataset.kind, id = el.dataset.id, back = effectSnap(c);
    if (k === "cond") c.conditions = c.conditions.filter(x => x !== id);
    else if (k === "exh") c.exhaustion = 0;
    else if (k === "active") c.active = live((c.active || []).filter(a => a.id !== id));
    else if (k === "conc") c.concentration = null;
    else if (k === "spellfx") { ACTIONS.spellfxEnd({ dataset: { id } }); closeModal(); return; }
    else if (k === "custom") { c.custom = (c.custom || []).filter(x => x.id !== id); syncHp(c); }
    closeModal(); saveAndRender(); back(el.dataset.name || "Effect");
  },
  exhStep(el) { APP.char.exhaustion = Math.max(0, Math.min(6, APP.char.exhaustion + +el.dataset.n)); saveAndRender(); },
  encToggle() { APP.char.encumbrance = !APP.char.encumbrance; saveAndRender(); },

  // trackers
  openResource(el) {
    const i = el.dataset.i != null ? +el.dataset.i : null;
    openModal({ type: "resource", i });
  },
  resReset(el) { APP.modal.reset = el.dataset.v; render(); },
  saveResource() {
    const m = APP.modal, c = APP.char;
    const existing = m.i != null ? c.resources[m.i] : null;
    const name = String(m.name ?? existing?.name ?? "").trim();
    if (!name) { toast("Give the tracker a name"); return; }
    const max = Math.max(1, Math.min(99, parseInt(m.max ?? existing?.max ?? 1, 10) || 1));
    const r = { ...(existing || { used: 0 }), name, max, reset: m.reset ?? existing?.reset ?? "long" };
    r.used = Math.min(r.used, max);
    if (existing) c.resources[m.i] = r; else c.resources.push(r);
    closeModal(); save(); render();
  },
  deleteResource() { APP.char.resources.splice(APP.modal.i, 1); closeModal(); save(); render(); },
  toggleResource(el) {
    const r = APP.char.resources[+el.dataset.i], k = +el.dataset.k, avail = r.max - r.used;
    r.used = k < avail ? r.used + 1 : r.used - 1;
    r.used = Math.max(0, Math.min(r.max, r.used));
    saveAndRender();
  },
  rationStep(el) {
    const c = APP.char, n = +el.dataset.n, it = (c.inventory || []).find(isRation);
    if (it) it.qty = Math.max(0, (it.qty || 0) + n);
    else if (n > 0) c.inventory.push(makeItem("Rations", { weapons: allWeapons(APP.library, APP.campaign), items: allItems(APP.library, APP.campaign) }, store.newId));
    saveAndRender();
  },
  resStep(el) { const r = APP.char.resources[+el.dataset.i]; r.used = Math.max(0, Math.min(r.max, r.used + +el.dataset.n)); saveAndRender(); },

  // skills, abilities, rolls on the sheet
  cycleSkill(el) {
    const c = APP.char, id = el.dataset.id;
    const p = c.skillProf.includes(id), x = c.skillExpertise.includes(id);
    c.skillProf = c.skillProf.filter(s => s !== id); c.skillExpertise = c.skillExpertise.filter(s => s !== id);
    if (!p && !x) c.skillProf.push(id);
    else if (p && !x) { c.skillProf.push(id); c.skillExpertise.push(id); }
    saveAndRender();
  },
  rollSkill(el) { const s = deriveCharacter(APP.char).skills.find(x => x.id === el.dataset.id); d20Test(`${s.label} check`, s.bonus, ["skill." + s.id, "skill.all", ...(s.ability ? ["check." + s.ability] : [])]); },
  rollSave(el) { const a = el.dataset.ab, af = autoFailBy(APP.char, a); d20Test(`${ABILITY_LABEL[a]} save`, deriveCharacter(APP.char).saves[a], ["save." + a, "save.all"], af.length ? `${af.join(", ")}: this save fails automatically` : ""); },
  rollAbility(el) { const a = el.dataset.ab; d20Test(`${ABILITY_LABEL[a]} check`, deriveCharacter(APP.char).checks[a], ["check." + a]); },
  rollInit() { d20Test("Initiative", deriveCharacter(APP.char).initiative, ["init", "check.dex"]); },
  // a boon that rolls dice when used (Stone's Endurance, Storm's Thunder...)
  rollBoon(el) {
    const c = APP.char, d = el.dataset;
    if (d.res !== "" && d.res != null) { const r = c.resources[+d.res]; const n = +d.n || 1; if (r) { if (r.max - r.used < n) { toast("No uses left"); return; } r.used += n; save(); } }
    rollSpec({ title: d.title, dmg: { dice: d.dice, mod: +d.mod || 0, type: d.type || "", label: d.label || "Roll" }, notes: d.note || "" });
  },
  rollSpellAttack() { d20Test("Spell attack", deriveCharacter(APP.char).spellInfo.attackBonus, ["atk"]); },

  // spells
  toggleSlot(el) {
    const lvl = +el.dataset.lvl, i = +el.dataset.i, max = +el.dataset.max, used = APP.char.spellcasting.slotsUsed;
    const avail = max - (used[lvl - 1] || 0);
    used[lvl - 1] = Math.max(0, Math.min(max, (used[lvl - 1] || 0) + (i < avail ? 1 : -1)));
    saveAndRender();
  },
  openCast(el) { openCastFlow(el.dataset.name, null); },
  castWith(el) {
    const c = APP.char, lvl = +el.dataset.lvl, name = APP.modal.name, entry = APP._castFor;
    const sp = findByName(APP.library.spells, name);
    const mc = sp && matCost(sp);
    if (mc && mc.consumed && !APP._matOk) { APP._matPending = { name, lvl }; APP._under = APP.modal; openModal({ type: "matCost", name }); return; }
    if (lvl > 0) {
      const row = slotRows(c.class, c.level).find(r => r.level === lvl);
      if (!row || (c.spellcasting.slotsUsed[lvl - 1] || 0) >= row.max) { toast("No slots of that level left"); return; }
    }
    // The slot, the action and concentration are spent when the first die is rolled; a spell with no dice spends them now.
    let spent = false;
    const spend = () => {
      if (spent) return; spent = true;
      if (lvl > 0) { c.spellcasting.slotsUsed[lvl - 1] = (c.spellcasting.slotsUsed[lvl - 1] || 0) + 1; if (inCombat()) APP.turn.once.slotSpell = name; }
      if (sp && sp.conc) { c.concentration = name; c.spellfx = (c.spellfx || []).filter(x => !x.conc); syncHp(c); }
      if (entry) markSpent(entry);
      recordCast(c, name); save(); render();
    };
    APP._castFor = null; closeModal();
    const how = lvl > 0 ? "slot" : "free";
    const rolled = spellRoll(sp, lvl > 0 ? lvl : (sp && sp.level) || 0, how, spend);
    if (rolled) return;
    spend();
    if (sumn.isSummonSpell(name) && ACTIONS.smCast(name, lvl > 0 ? lvl : (sp && sp.level) || 0)) return;
    if (hasFx(sp) && !sp.fxfoe) { openModal({ type: "applySpell", name, lvl: lvl > 0 ? lvl : sp.level || 1, cast: true }); return; }
    toast(lvl < 0 ? `Ritual cast: ${name}` : `Cast ${name}${lvl > 0 ? ` with a level ${lvl} slot` : ""}${sp && sp.conc ? " \u2014 concentrating" : ""}`);
  },
  applySpellOpen(el) { if (APP.modal && APP.modal.type === "conditions") { APP._under = APP.modal; APP._underScroll = modalRoot.querySelector(".modal-body")?.scrollTop || 0; } openModal({ type: "applySpell", name: el.dataset.name, lvl: +el.dataset.lvl || 0 }); },
  applySpellGo(el) {
    const c = APP.char, m = APP.modal, name = (m && m.name) || el.dataset.name, sp = findByName(APP.library.spells, name);
    const lvl = +el.dataset.lvl || (m && m.lvl) || (sp && sp.level) || 1;
    if (!hasFx(sp)) { closeModal(); return; }
    const pick = (m && m.pick) || el.dataset.pick || ""; if (sp.fxpick && !pick) { toast(`Choose: ${sp.fxpick.label.toLowerCase()}`); return; }
    const base = n => String(n).replace(/ \(level \d+\)$/, "");
    c.spellfx = (c.spellfx || []).filter(x => base(x.name) !== sp.name);
    const other = !!(sp.conc && ((m && m.by) || (sp.fxfoe ? "other" : "me")) === "other"), d = deriveCharacter(c), ab = (d.castInfo || {}).ability || "cha", cm = d.castInfo ? d.castInfo.mod : 0;
    if (sp.conc && !other) { c.spellfx = c.spellfx.filter(x => !x.conc || x.other); c.concentration = sp.name; }
    const entry = makeEntry(sp, lvl, store.newId(), pick);
    // What depends on this moment becomes a plain number now: a doubled Speed, your spell modifier, dice rolled once.
    entry.effects = settleFx(entry.effects, { speed: d.speed, c }).map(e => {
      if (e.v && e.v.cast) return { ...e, v: cm };
      if (e.v && e.v.abil === "cast") return { ...e, v: { ...e.v, abil: ab } };
      if (e.roll) { const r = rollFormula(e.v); showRoll(sp.name, [{ label: "Max HP", total: r.total, bd: `${e.v} [${r.rolls.join(", ")}]` }]); const { roll, ...x } = e; return { ...x, v: r.total }; }
      return e;
    });
    if (entry.effects.length || !sp.fxtemp || sp.conc) c.spellfx.push(arm({ ...entry, rounds: parseRounds(sp.dur) || undefined, ...(other ? { other: true } : {}), ...(sp.fxscope === "hand" && wieldedId(c) ? { item: wieldedId(c) } : {}) }, inCombat()));
    syncHp(c); closeModal();
    const t = tempAt(sp, lvl); let got = 0;
    if (t) { const r = typeof t === "string" ? rollFormula(t) : null, n = t.cast ? cm : r ? r.total : t; if (r) showRoll(sp.name, [{ label: "Temporary HP", total: n, bd: `${t} [${r.rolls.join(", ")}]` }]); if (n > (c.hp.temp || 0)) { c.hp.temp = n; got = n; } }
    saveAndRender(); toast(`${sp.name} applied${pick ? `: ${pick}` : ""}${got ? `, ${got} temp HP` : ""}`);
  },
  spellfxEnd(el) {
    const c = APP.char, x = (c.spellfx || []).find(y => y.id === el.dataset.id); if (!x) return;
    const back = effectSnap(c);
    c.spellfx = c.spellfx.filter(y => y.id !== x.id);
    if (x.conc && !x.other && c.concentration === x.name.replace(/ \(level \d+\)$/, "")) c.concentration = null;
    syncHp(c); saveAndRender(); back(x.name);
  },
  applyLvl(el) { APP.modal.lvl = +el.dataset.lvl; render(); },
  applyPick(el) { APP.modal.pick = el.dataset.v; render(); },
  applyBy(el) { if (APP.modal) { APP.modal.by = el.dataset.v; render(); } },
  castCharges(el) { APP.modal.n = +el.dataset.n; render(); },
  // Casting from a magic item: its charges pay instead of a slot.
  castItem() {
    const c = APP.char, m = APP.modal, sp = findByName(APP.library.spells, m.name), v = sp && castVia(APP, c, m, deriveCharacter(c)); if (!v) return;
    if (v.u.block) { toast(v.u.block); return; }
    const conc = sp.conc && !v.u.nc; let paid = false;
    const spend = () => {
      if (paid) return; paid = true;
      if (conc) { c.concentration = sp.name; c.spellfx = (c.spellfx || []).filter(x => !x.conc); syncHp(c); }
      ACTIONS.itemPay(v.it, v.u, v.n); recordCast(c, sp.name); save(); render();
    };
    APP._castFor = null; closeModal();
    if (spellRoll(sp, v.lvl, "item", spend, 1, v.si)) return;
    spend();
    if (sumn.isSummonSpell(sp.name) && ACTIONS.smCast(sp.name, v.lvl)) return;
    if (hasFx(sp) && !sp.fxfoe) { openModal({ type: "applySpell", name: sp.name, lvl: v.lvl, cast: true, by: v.u.nc ? "other" : "" }); return; }
    toast(`Cast ${sp.name} from ${v.it.name}`);
  },
  castCantrip(el) { openCastFlow(el.dataset.name, 0); },
  castPick(el) { APP.modal.lvl = +el.dataset.lvl; render(); },
  addSpell(el) { APP.char.spellcasting.spells.push({ name: el.dataset.name, prepared: true, always: false }); saveAndRender(); },
  removeSpell(el) {
    const c = APP.char, name = el.dataset.name;
    const i = c.spellcasting.spells.findIndex(s => s.name === name);
    if (i < 0) return;
    const [gone] = c.spellcasting.spells.splice(i, 1);
    const wasConc = c.concentration === name;
    if (wasConc) c.concentration = null;
    saveAndRender();
    toast(`Removed ${name}`, { action: "Undo", onAction: () => { c.spellcasting.spells.splice(i, 0, gone); if (wasConc) c.concentration = name; saveAndRender(); } });
  },
  pickerLevel(el) { APP.pickerLevel = el.dataset.lv === "" ? null : +el.dataset.lv; render(); },
  pickerAllClasses(el) { APP.pickerAllClasses = el.dataset.flip ? !APP.pickerAllClasses : el.checked; render(); },

  // pickers
  openShop() { APP.shopQuery = ""; APP.shopCat = "All"; APP.shopTrained = true; APP.shopFilt = {}; APP.shopProp = ""; APP.shopSort = "rel"; APP.shopView = "home"; openPage("shop"); },
  shopTrained(el) { APP.shopTrained = el.dataset.v !== "0"; render(); },
  shopCat(el) { APP.shopCat = el.dataset.cat; render(); },
  shopGoCat(el) { APP.shopCat = el.dataset.cat; APP.shopQuery = ""; APP.shopProp = ""; APP.shopView = "browse"; render(); window.scrollTo(0, 0); },
  shopKitsAll() { APP.ldTab = "browse"; openPage("loadouts"); },
  // Tap a property (Piercing, Ammunition, Heavy armor...): the browser opens filtered to it.
  shopProp(el) {
    const k = el.dataset.k || "";
    APP.shopProp = k; APP.shopQuery = ""; APP.shopView = "browse";
    if (k) { const hit = shopRows(APP).some(r => (r.traits || []).includes(k)); if (!hit) APP.shopTrained = false; }
    if (APP.modal) closeModal(); render(); window.scrollTo(0, 0);
  },
  buyItem(el) {
    const c = APP.char, row = shopRowMap(APP).get(el.dataset.name);
    if (!row || row.kit) return;
    const cost = Math.round(shopPrice(c, row) * 100), paid = pay(c.coins, cost);
    if (!paid) { toast("Not enough money"); return; }
    const before = shopSnap(c);
    c.coins = paid; grantRow(c, row, 1); SD.cartRemove(c, row.name);
    if (APP.modal && APP.modal.type === "shopItem") closeModal();
    saveAndRender();
    toast(`Bought ${row.name} for ${fmtPrice(cost / 100)}`, { action: "Undo", onAction: () => shopRestore(c, before) });
  },
  buyKit(el) {
    const c = APP.char, kit = shopRowMap(APP).get(el.dataset.name);
    if (!kit || !kit.kit) return;
    const paid = pay(c.coins, Math.round(kit.gp * 100));
    if (!paid) { toast("Not enough money"); return; }
    const before = shopSnap(c);
    c.coins = paid; grantRow(c, kit, 1); SD.cartRemove(c, kit.name);
    if (APP.modal && APP.modal.type === "shopItem") closeModal();
    saveAndRender();
    toast(`Bought ${kit.name}`, { action: "Undo", onAction: () => shopRestore(c, before) });
  },
  shopView(el) { APP.shopView = el.dataset.v; render(); window.scrollTo(0, 0); if (el.dataset.focus) setTimeout(() => { const f = document.querySelector(".shop-find input"); if (f) f.focus(); }, 60); },
  shopSort(el) { APP.shopSort = el.value; render(); },
  shopFilt(el) { APP.shopFilt = { ...(APP.shopFilt || {}), [el.dataset.k]: !(APP.shopFilt || {})[el.dataset.k] }; render(); },
  slOpen() { openModal({ type: "sheetLayout" }); },
  skSort(el) { APP.prefs.skillSort = el.dataset.v; savePrefs(); render(); },
  skView(el) { APP.prefs.skillView = el.dataset.v; savePrefs(); render(); },
  slFold(el) { APP.slOpen = { ...(APP.slOpen || {}), [el.dataset.id]: true }; render(); const f = document.querySelector(`[data-block="${el.dataset.id}"] input, [data-block="${el.dataset.id}"] textarea`); if (f) f.focus(); },
  slPreset(el) { APP.prefs.sheetLayout = { preset: el.dataset.v, blocks: presetBlocks(el.dataset.v) }; savePrefs(); render(); },
  slMove(el) { const l = layoutOf(APP.prefs); APP.prefs.sheetLayout = { preset: l.preset, blocks: moveBlock(l, el.dataset.id, +el.dataset.dir) }; savePrefs(); render(); },
  slToggle(el) {
    const l = layoutOf(APP.prefs), b = toggleBlock(l, el.dataset.id);
    if (!b) { toast("Keep one block shown"); return; }
    APP.prefs.sheetLayout = { preset: l.preset, blocks: b }; savePrefs(); render();
  },
  slReset() { const l = layoutOf(APP.prefs); APP.prefs.sheetLayout = { preset: l.preset, blocks: presetBlocks(l.preset) }; savePrefs(); render(); },
  ftTab(el) { ftState(APP).tab = el.dataset.v; ftState(APP).sel = null; keepY(() => render()); },
  ftFilterOpen() { openModal({ type: "ftFilter" }); },
  ftSet(el) { ftState(APP)[el.dataset.k] = el.dataset.v; render(); },
  ftOnly(el) { const o = ftState(APP).only; o[el.dataset.k] = !o[el.dataset.k]; render(); },
  ftUpcoming() { const s = ftState(APP); s.upcoming = !s.upcoming; render(); },
  ftReset() { const q = ftState(APP).q, t = ftState(APP).tab; APP.ft = { ...ftDefault(), q, tab: t }; render(); },
  ftOpen(el) {
    { const c = APP.char, k = el.dataset.key; if (c && k) { const r = c.featRead || (c.featRead = []); if (!r.includes(k)) { r.push(k); save(); } } }
    const pane = document.querySelector(".ft-pane");
    if (pane && pane.offsetParent) { const s = ftState(APP); s.sel = s.sel === el.dataset.key ? null : el.dataset.key; keepY(() => render()); return; }
    ACTIONS.showDetail(el);
  },
  ftMark(el) {
    const c = APP.char, k = el.dataset.key, m = c.featMarks || (c.featMarks = []), i = m.indexOf(k);
    if (i >= 0) m.splice(i, 1); else m.push(k);
    keepY(() => saveAndRender());
  },
  ftHotbar(el) {
    const e = featureEntries(APP, APP.char).find(x => x.key === el.dataset.key);
    if (e) ACTIONS.addHotbar({ dataset: { kind: "ability", name: e.name } });
  },
  shopFilterOpen() { openModal({ type: "shopFilter" }); },
  shopFilterReset() { APP.shopSort = "rel"; APP.shopProp = ""; APP.shopFilt = {}; APP.shopTrained = true; render(); },
  shopOpenItem(el) { openModal({ type: "shopItem", name: el.dataset.name }); },
  shopAdd(el) { SD.cartAdd(APP.char, el.dataset.name); keepY(() => saveAndRender()); },
  shopCartQty(el) { const c = APP.char; SD.cartSet(c, el.dataset.name, SD.cartQty(c, el.dataset.name) + (+el.dataset.n)); keepY(() => saveAndRender()); },
  shopCartRemove(el) { SD.cartRemove(APP.char, el.dataset.name); keepY(() => saveAndRender()); },
  shopCartLater(el) { SD.cartLater(APP.char, el.dataset.name); keepY(() => saveAndRender()); },
  shopLaterBack(el) { SD.laterBack(APP.char, el.dataset.name); keepY(() => saveAndRender()); },
  shopLaterRemove(el) { SD.laterRemove(APP.char, el.dataset.name); keepY(() => saveAndRender()); },
  shopHeart(el) {
    const c = APP.char, name = el.dataset.name, s = SD.shopOf(c);
    if (s.lists.length === 1) { SD.listToggle(c, name, s.lists[0].id); keepY(() => saveAndRender()); return; }
    openModal({ type: "shopLists", name });
  },
  shopListToggle(el) { SD.listToggle(APP.char, el.dataset.name, el.dataset.id); saveAndRender(); },
  shopListPick(el) { APP.shopList = el.dataset.id; render(); },
  shopListSort(el) { const s = SD.shopOf(APP.char); SD.listSort(APP.char, APP.shopList || s.lists[0].id, el.value); saveAndRender(); },
  shopListNameOpen(el) { openModal({ type: "shopListName", mode: el.dataset.mode, id: el.dataset.id, item: el.dataset.item }); setTimeout(() => { const f = document.getElementById("f-slname"); if (f) { f.focus(); f.select(); } }, 60); },
  shopListNameSave() {
    const c = APP.char, m = APP.modal, name = ((document.getElementById("f-slname") || {}).value || "").trim();
    if (m.mode === "rename") SD.listRename(c, m.id, name);
    else { const id = SD.listCreate(c, name); if (!id) { toast("8 lists max"); return; } APP.shopList = id; if (m.item) SD.listToggle(c, m.item, id); }
    closeModal(); saveAndRender();
  },
  shopListDelete(el) { const c = APP.char; SD.listDelete(c, el.dataset.id); APP.shopList = SD.shopOf(c).lists[0].id; saveAndRender(); },
  shopListToCart() { const c = APP.char, s = SD.shopOf(c), cur = s.lists.find(l => l.id === APP.shopList) || s.lists[0], map = shopRowMap(APP); cur.items.filter(n => map.has(n)).forEach(n => { if (!SD.cartQty(c, n)) SD.cartAdd(c, n); }); saveAndRender(); toast(`Added ${cur.name} to cart`); },
  shopCheckout() {
    const c = APP.char, map = shopRowMap(APP), ctx = shopCtx(APP), sum = SD.cartSummary(c, n => map.get(n), ctx, walletCp(c.coins));
    if (!sum.lines.length) return;
    const paid = pay(c.coins, sum.totalCp);
    if (!paid) { toast("Not enough money"); return; }
    const before = shopSnap(c);
    c.coins = paid;
    sum.lines.forEach(l => grantRow(c, l.row, l.qty));
    c.shop.cart = c.shop.cart.filter(x => !map.has(x.name));
    saveAndRender();
    const n = sum.lines.reduce((t, l) => t + l.qty, 0);
    toast(`Bought ${n} item${n === 1 ? "" : "s"} for ${fmtPrice(sum.totalCp / 100)}`, { action: "Undo", onAction: () => shopRestore(c, before) });
  },
  buyBox(el) {
    const c = APP.char, box = boxById(el.dataset.box);
    if (!box) return;
    const paid = pay(c.coins, box.gp * 100);
    if (!paid) { toast("Not enough money"); return; }
    const before = { coins: { ...c.coins }, inv: c.inventory.map(i => ({ ...i })) };
    c.coins = paid;
    const same = c.inventory.find(i => i.name === box.name);
    if (same) same.qty += 1; else c.inventory.push({ id: store.newId(), name: box.name, qty: 1, notes: "" });
    saveAndRender();
    toast(`Bought ${box.name}`, { action: "Undo", onAction: () => { c.coins = before.coins; c.inventory = before.inv; saveAndRender(); } });
  },
  askOpenBox(el) {
    const box = boxById(el.dataset.box);
    if (!box || !APP.char || !APP.prefs.experimental || boxCount(APP.char, box) < 1) return;
    openModal({ type: "lootConfirm", box: box.id });
  },
  confirmOpenBox() {
    const box = boxById(APP.modal && APP.modal.box);
    closeModal();
    const c = APP.char;
    const it = box && c && c.inventory.find(i => i.name === box.name && i.qty > 0);
    if (!it) return;
    const res = rollLoot(APP, box);
    it.qty -= 1;
    if (it.qty <= 0) c.inventory = c.inventory.filter(i => i !== it);
    if (res.item) {
      const same = c.inventory.find(i => i.name === res.item.name && !i.notes && !slotOf(c, i.id));
      if (same && !res.item.magic) same.qty += 1;
      else c.inventory.push(makeItem(res.item.name, { weapons: allWeapons(APP.library, APP.campaign), items: allItems(APP.library, APP.campaign) }, store.newId));
    }
    saveAndRender();
    showLoot(APP, box, res, boxCount(c, box));
  },
  openPicker(el) { if (el.dataset.picker === "spells") { ACTIONS.openGlossary(); return; } APP.pickerQuery = ""; APP.pickerLevel = null; openModal({ type: "picker", picker: el.dataset.picker }); },
  pickFrom(el) { addPicked(el.dataset.picker, el.dataset.name, false); },
  pickCustom(el) { addPicked(el.dataset.picker, APP.pickerQuery.trim(), true); },
  askRemove(el) { APP._rm = { act: el.dataset.do, data: { ...el.dataset }, what: el.dataset.what, name: el.dataset.name }; APP._rmUnder = APP.modal || null; openModal({ type: "confirmRemove" }); },
  confirmClass() { const c = APP._cls; APP._cls = null; closeModal(); if (!c) return; APP._clsOk = true; try { c.run(); } finally { APP._clsOk = false; } },
  cancelClass() { APP._cls = null; closeModal(); },
  cancelRemove() { APP._rm = null; if (APP._rmUnder) { APP.modal = APP._rmUnder; APP._rmUnder = null; render(); } else closeModal(); },
  confirmRemove() { const r = APP._rm, under = APP._rmUnder; APP._rm = null; APP._rmUnder = null; if (under) APP.modal = under; else closeModal(); if (r && ACTIONS[r.act]) ACTIONS[r.act]({ dataset: r.data }); },
  removeFeat(el) { APP.char.feats.splice(+el.dataset.i, 1); closeModal(); saveAndRender(); },
  toggleShield(el) { APP.char.ac.shield = el.checked; saveAndRender(); },

  // bag & equipment
  // Loadouts (Advanced sheet > Gear). Opening one only previews it; loadoutApply is the confirm.
  walOpen() { openModal({ type: "wallet", d: {}, step: 1 }); },
  walStep(el) { const m = APP.modal, k = el.dataset.k; m.d[k] = String((parseInt(m.d[k], 10) || 0) + (+el.dataset.s) * m.step); render(); },
  walSize(el) { APP.modal.step = +el.dataset.v; render(); },
  walClear() { APP.modal.d = {}; render(); },
  walGo() {
    const m = APP.modal, c = APP.char, next = applyDeltas(c.coins, m.d), net = netCp(m.d);
    if (!next || !Object.values(m.d).some(v => parseInt(v, 10))) return;
    const prev = { ...c.coins };
    c.coins = next; closeModal(); save(); render();
    toast(`${net < 0 ? "Spent" : net > 0 ? "Added" : "Swapped"} coins`, { action: "Undo", onAction: () => { c.coins = prev; save(); render(); } });
  },
  walConvert() {
    const c = APP.char, prev = { ...c.coins }; let t = walletCp(c.coins); const out = { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };
    for (const [k, r] of [["pp", 1000], ["gp", 100], ["sp", 10], ["cp", 1]]) { out[k] = Math.floor(t / r); t -= out[k] * r; }
    if (["pp", "gp", "ep", "sp", "cp"].every(k => (c.coins[k] || 0) === out[k])) { toast("Already in the fewest coins"); return; }
    c.coins = out; save(); render(); toast("Coins combined", { action: "Undo", onAction: () => { c.coins = prev; save(); render(); } });
  },
  packOpen(el) { openModal({ type: "pack", id: el.dataset.id }); },
  pkFold(el) { const id = el.dataset.id, o = APP.pkFold = APP.pkFold || {}; if (o[id]) delete o[id]; else o[id] = true; render(); },
  packTake(el) {
    const c = APP.char, it = itemById(c, el.dataset.id); if (!it) return; const list = packEnsure(c, it); if (!list) return;
    const x = list.find(y => y.id === el.dataset.cid); if (!x) return;
    const n = el.dataset.n === "all" ? x.qty : Math.min(x.qty, +el.dataset.n || 1);
    packLoose(c, x.name, n); x.qty -= n; if (x.qty <= 0) it.contents = list.filter(y => y !== x);
    toast(`Took out ${n > 1 ? n + " " : ""}${x.name}`); saveAndRender();
  },
  packTakeAll(el) {
    const c = APP.char, it = itemById(c, el.dataset.id); if (!it) return; const list = packEnsure(c, it); if (!list) return;
    list.forEach(x => packLoose(c, x.name, x.qty)); it.contents = []; toast("Took everything out"); saveAndRender();
  },
  packAdd(el) { if (APP.modal && APP.modal.type === "pack") { APP.modal.adding = !APP.modal.adding; render(); } else { openModal({ type: "pack", id: el.dataset.id, adding: true }); } },
  packPut(el) {
    const c = APP.char, it = itemById(c, el.dataset.id), x = itemById(c, el.dataset.item); if (!it || !x || !packable(x, slotOf(c, x.id))) return;
    const list = packEnsure(c, it); if (!list) return;
    const same = list.find(y => y.name.toLowerCase() === x.name.toLowerCase());
    if (same) same.qty += x.qty || 1; else list.push({ id: store.newId(), name: x.name, qty: x.qty || 1 });
    c.inventory = c.inventory.filter(y => y.id !== x.id); c.hotbar = (c.hotbar || []).filter(h => h.id !== x.id);
    if (APP.modal) APP.modal.adding = false; toast(`Put ${x.name} in ${it.name}`); saveAndRender();
  },
  // Extradimensional containers (js/containers.js). Contents live in item.stash, outside the bag.
  stashOpen(el) { openModal({ type: "stash", id: el.dataset.id }); },
  stashAdd(el) { if (APP.modal && APP.modal.type === "stash") { APP.modal.adding = !APP.modal.adding; render(); } else openModal({ type: "stash", id: el.dataset.id, adding: true }); },
  stashTake(el) {
    const c = APP.char, it = itemById(c, el.dataset.id); if (!it) return;
    const back = stashTake(it, el.dataset.sid, el.dataset.n); if (!back) return;
    stashLoose(c, back); toast(`Took out ${qtyOf(back) > 1 ? qtyOf(back) + " " : ""}${back.name}`); saveAndRender();
  },
  stashTakeAll(el) {
    const c = APP.char, it = itemById(c, el.dataset.id); if (!it) return;
    stashOf(it).slice().forEach(s => { const b = stashTake(it, s.id, "all"); if (b) stashLoose(c, b); });
    toast("Took everything out"); saveAndRender();
  },
  stashPut(el) {
    const c = APP.char, it = itemById(c, el.dataset.id), x = itemById(c, el.dataset.item);
    if (!it || !x || slotOf(c, x.id)) return;
    const n = el.dataset.n === "all" ? qtyOf(x) : Math.max(1, Math.min(qtyOf(x), Math.floor(+el.dataset.n) || 1)), r = checkPut(it, x, n);
    if (!r.ok) { toast(r.why || "Won't fit"); return; }
    const go = () => { stashMove(c, it, x, n, r.comp); if (APP.modal) APP.modal.adding = false; toast(`Put ${x.name} in ${it.name}`); saveAndRender(); };
    if (!r.risk) { go(); return; }
    const k = kindOf(it).label, xl = x.name;
    APP._ask = r.risk === "nest"
      ? { title: "Destroy both?", body: `${xl} inside ${k} destroys both and everything in them.`, yes: "Destroy both", no: "Cancel", run: () => stashDestroy(it, x) }
      : { title: `Destroy the ${k}?`, body: `${xl} is over its limit. ${k} and everything in it is lost.`, yes: "Destroy it", no: "Cancel", run: () => stashDestroy(it, x) };
    openModal({ type: "confirmAsk" });
  },
  loadoutsMenu() { APP.ldTab = APP.ldTab || "mine"; openPage("loadouts"); },
  ldTab(el) { APP.ldTab = el.dataset.v; render(); },
  bagFilter(el) { APP.bagFilter = el.dataset.k; render(); },
  loadoutOpen(el) { openModal(el.dataset.kit ? { type: "loadout", kit: el.dataset.kit } : { type: "loadout", id: el.dataset.id }); },
  elxRoll() { const c = APP.char; if (!elx.has(c)) return; elx.longRest(c); saveAndRender(); toast("Elixirs rolled"); },
  elxSlot(el) {
    const c = APP.char, d = deriveCharacter(c, APP.library), lv = elx.slotFor(c, d.spellInfo && d.spellInfo.slots);
    if (!lv) { toast("No spell slot"); return; }
    if (!elx.addChosen(c, el.dataset.v)) return;
    c.spellcasting.slotsUsed[lv - 1] = (c.spellcasting.slotsUsed[lv - 1] || 0) + 1; saveAndRender(); toast(`${el.dataset.v} made, level ${lv} slot`);
  },
  elxGive(el) { const c = APP.char, e = elx.take(c, el.dataset.id); if (!e) return; const t = elx.detail(c, e.effect); saveAndRender(); toast(t.dice ? `${e.effect}: ${t.dice} + ${t.flat}` : t.text); },
  elxDrink(el) {
    const c = APP.char, e = elx.take(c, el.dataset.id); if (!e) return; const t = elx.detail(c, e.effect);
    if (t.dice) {
      const n = parseInt(t.dice, 10); let sum = t.flat; for (let i = 0; i < n; i++) sum += rollDie(8);
      c.hp.cur = Math.min(c.hp.max, c.hp.cur + Math.max(0, sum)); toast(`Healed ${Math.max(0, sum)}`);
    } else {
      const entry = { id: "elx-" + e.id, name: "Elixir of " + e.effect, level: 0, conc: false, effects: t.fx || [] };
      if (t.rounds) entry.rounds = t.rounds;
      c.spellfx = [...(c.spellfx || []).filter(x => x.name !== entry.name), entry]; toast(t.text);
    }
    saveAndRender();
  },
  fpOpen(el) {
    const c = APP.char, g = fpk.picksOf(APP.library, c).find(x => x.key === el.dataset.key); if (!g) return;
    openModal({ type: "featPick", key: g.key, sel: g.have.slice(0, g.n), q: "" });
  },
  fpToggle(el) {
    const m = APP.modal, g = fpk.picksOf(APP.library, APP.char).find(x => x.key === m.key); if (!g) return;
    const v = el.dataset.v, i = m.sel.indexOf(v);
    if (i >= 0) m.sel.splice(i, 1); else if (g.n === 1) m.sel = [v]; else if (m.sel.length < g.n) m.sel.push(v); else { toast("All picked"); return; }
    render();
  },
  fpAddFree(el) {
    const m = APP.modal, g = fpk.picksOf(APP.library, APP.char).find(x => x.key === m.key); if (!g) return;
    const f = document.querySelector(`[data-fpfree="${CSS.escape(el.dataset.v)}"]`), name = ((f && f.value) || "").trim().slice(0, 40);
    if (!name) { toast("Name needed"); return; }
    const v = el.dataset.v + ": " + name;
    if (m.sel.includes(v)) { toast("Already added"); return; }
    if (m.sel.length >= g.n) { toast("All picked"); return; }
    m.sel.push(v); render();
  },
  fpDrop(el) { const m = APP.modal; m.sel = m.sel.filter(s => s !== el.dataset.v); render(); },
  fpClear() { APP.modal.sel = []; render(); },
  fpSave() {
    const c = APP.char, m = APP.modal, g = fpk.picksOf(APP.library, c).find(x => x.key === m.key); if (!g) return;
    fpk.setPicks(c, g, m.sel); fpk.syncGrants(c, APP.library); closeModal(); saveAndRender(); toast("Saved");
  },
  loadoutMenu(el) { openModal({ type: "loadoutMenu", id: el.dataset.id }); },
  loadoutEquipAsk(el) { openModal({ type: "loadoutEquip", id: el.dataset.id }); },
  loadoutRenameOpen(el) { openModal({ type: "loadoutRename", id: el.dataset.id }); setTimeout(() => { const f = document.getElementById("f-ldren"); if (f) { f.focus(); f.select(); } }, 60); },
  loadoutRename(el) {
    const l = loadoutsOf(APP.char).find(x => x.id === el.dataset.id), f = document.getElementById("f-ldren"); if (!l) return;
    const n = ((f && f.value) || "").trim().slice(0, 24); if (!n) { toast("Name needed"); return; }
    l.name = n; closeModal(); saveAndRender(); toast("Renamed");
  },
  loadoutKeep(el) { const l = loadoutsOf(APP.char).find(x => x.id === el.dataset.id); if (!l) return; l.src = "mine"; closeModal(); saveAndRender(); toast("Moved to My Loadouts"); },
  loadoutDelAsk(el) {
    const c = APP.char, l = loadoutsOf(c).find(x => x.id === el.dataset.id); if (!l) return;
    APP._ask = { title: `Delete ${l.name}?`, body: "The loadout is removed. Your gear stays.", yes: "Delete", no: "Keep", run: () => { const i = loadoutsOf(c).findIndex(x => x.id === l.id); c.loadouts = loadoutsOf(c).filter(x => x.id !== l.id); saveAndRender(); toast(`Deleted ${l.name}`, { action: "Undo", onAction: () => { c.loadouts.splice(Math.min(i, c.loadouts.length), 0, l); saveAndRender(); } }); } };
    openModal({ type: "confirmAsk" });
  },
  loadoutExportOpen(el) { openModal({ type: "loadoutExport", id: el.dataset.id }); },
  async loadoutExportCopy() { const t = document.getElementById("ld-code"); if (!t) return; try { await navigator.clipboard.writeText(t.value); toast("Code copied"); } catch (e) { t.focus(); t.select(); toast("Select and copy the code"); } },
  loadoutExportSave(el) { const l = loadoutsOf(APP.char).find(x => x.id === el.dataset.id); if (!l) return; const safe = l.name.replace(/[^\w-]+/g, "-").slice(0, 30) || "loadout"; shareOrDownload(`loadout-${safe}-${dateStamp()}.json`, JSON.stringify(LD.loadoutFile(l), null, 1)); },
  loadoutImportOpen() { openModal({ type: "loadoutImport" }); },
  loadoutImportGo() {
    const c = APP.char, m = APP.modal, ta = document.getElementById("ld-imp"); if (!m || !ta) return;
    m.text = ta.value;
    let list; try { list = LD.decodeLoadouts(ta.value); } catch (e) { m.error = e.message; render(); return; }
    const have = loadoutsOf(c); if (have.length + list.length > LD.MAX_LOADOUTS) { m.error = `${LD.MAX_LOADOUTS} loadouts max.`; render(); return; }
    list.forEach(l => have.push({ ...l, id: "ld" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), eq: {} }));
    c.loadouts = have; APP.ldTab = "imported"; closeModal(); saveAndRender(); toast(`Imported ${list.length}`);
  },
  ldSaveKit(el) { const l = saveKit(el.dataset.kit); if (!l) return; closeModal(); APP.ldTab = "mine"; saveAndRender(); toast(`Saved ${l.name}`); },
  loadoutSaveOpen() { openModal({ type: "loadoutSave" }); setTimeout(() => { const f = document.getElementById("f-ldname"); if (f) { f.focus(); f.select(); } }, 60); },
  loadoutSave() {
    const c = APP.char, f = document.getElementById("f-ldname");
    const list = loadoutsOf(c);
    if (list.length >= LD.MAX_LOADOUTS) { toast(`${LD.MAX_LOADOUTS} loadouts max`); return; }
    const name = ((f && f.value) || "").trim().slice(0, 24) || "Loadout " + (list.length + 1);
    c.loadouts = [...list, { id: "ld" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, src: "mine", names: namesOfWorn(c), items: [], eq: { ...c.equipment } }];
    closeModal(); saveAndRender(); toast(`Saved "${name}"`);
  },
  loadoutApply(el) {
    const c = APP.char, l = loadoutsOf(c).find(x => x.id === el.dataset.id);
    if (!l) return;
    const p = loadoutPlan(c, l);
    if (!p.changes.length) { toast("Nothing to equip"); return; }
    c.equipment = { ...p.eq }; if (c.equipment.main) c.wielded = "";
    recheckEquipped(); APP.selItem = null;
    closeModal(); saveAndRender();
    const lack = [...p.missing.map(x => x.name), ...p.illegal.map(x => x[1])];
    toast(lack.length ? `${l.name}: ${p.ready} of ${p.total} equipped. Missing ${lack.slice(0, 3).join(", ")}${lack.length > 3 ? " +" + (lack.length - 3) : ""}` : `${l.name} equipped \u00b7 AC ${deriveCharacter(c).ac}`);
  },
  ldPick(el) {
    const m = APP.modal; if (!m || m.type !== "loadout") return;
    const c = APP.char, l = loadoutFor(APP, c, m); if (!l) return;
    if (!m.pick) m.pick = new Set(LD.ownership(c, l, priceFn(APP)).buyable.map(r => r.name.toLowerCase()));
    const n = el.dataset.name.toLowerCase(); if (m.pick.has(n)) m.pick.delete(n); else m.pick.add(n); render();
  },
  ldPickAll(el) {
    const m = APP.modal; if (!m || m.type !== "loadout") return;
    const c = APP.char, l = loadoutFor(APP, c, m); if (!l) return;
    m.pick = new Set(el.dataset.on === "1" ? LD.ownership(c, l, priceFn(APP)).buyable.map(r => r.name.toLowerCase()) : []); render();
  },
  // Buy Remaining Gear: a premade kit is saved first, then the chosen missing items go into the ordinary shop cart.
  // Nothing is paid or equipped here; checkout and Equip stay separate steps.
  ldBuy(el) {
    const m = APP.modal, c = APP.char; if (!m) return;
    let l = loadoutFor(APP, c, m); if (!l) return;
    const pick = m.pick, o = LD.ownership(c, l, priceFn(APP)), buys = o.buyable.filter(r => !pick || pick.has(r.name.toLowerCase()));
    if (!buys.length) { toast("Nothing selected"); return; }
    if (l.kit && !saveKit(el.dataset.kit)) return;
    buys.forEach(r => { const have = SD.cartQty(c, r.name); if (have < r.lack) SD.cartAdd(c, r.name, r.lack - have); });
    APP.shopView = "cart"; save(); openPage("shop");
    toast(`${buys.length} item${buys.length === 1 ? "" : "s"} in your cart`);
  },
  loadoutUpdate(el) {
    const c = APP.char, l = loadoutsOf(c).find(x => x.id === el.dataset.id);
    if (!l) return;
    l.eq = { ...c.equipment }; l.names = namesOfWorn(c); saveAndRender(); toast(`${l.name} now matches what you are wearing`);
  },
  slotTap(el) {
    const slot = el.dataset.slot, c = APP.char;
    if (APP.selItem) {
      const it = itemById(c, APP.selItem), r = fits(it, slot, c);
      if (r === true) equip(APP.selItem, slot); else toast(r);
      return;
    }
    openModal({ type: "slot", slot });
  },
  equipHere(el) { closeModal(); equip(el.dataset.id, el.dataset.slot); },
  unequip(el) { unequip(el.dataset.id, false, el.dataset.slot); if (APP.modal && APP.modal.type === "slot") closeModal(); else render(); },
  openItem(el) { openModal({ type: "item", id: el.dataset.id }); },
  openItemEdit(el) { openModal({ type: "item", id: el.dataset.id }); },
  // left-tap: select-to-equip if it fits a slot, else open its details (BG3: right-click/long-press/\u22ee = menu)
  itemMenu(el) { openModal({ type: "itemMenu", id: el.dataset.id }); },
  gearSel(el) {
    const id = el.dataset.id;
    if (matchMedia("(max-width:899px)").matches) { openModal({ type: "itemMenu", id }); return; } // narrow screens: the action menu
    APP.gearSel = APP.gearSel === id ? null : id; render();
  },
  bagSort(el) { APP.bagSort = el.value; render(); },
  noop() {},
  useItem(el) {
    const c = APP.char, it = itemById(c, el.dataset.id);
    if (!it) return;
    if ((it.qty || 0) <= 0) { toast(`No ${it.name} left`); return; }
    if (healingFormula(it.name)) { openModal({ type: "drink", id: it.id }); return; }
    if (hasPowers(it)) { ACTIONS.itemUse({ dataset: { id: it.id } }); return; }
    it.qty -= 1;
    if (it.qty === 0 && slotOf(c, it.id)) unequip(it.id, true);
    closeModal(); saveAndRender();
    toast(`Used ${it.name}${it.qty === 0 ? " \u2014 last one" : ` \u00b7 ${it.qty} left`}`, it.qty === 0 ? {} : undefined);
  },
  ctxAttune(el) {
    const c = APP.char, it = itemById(c, el.dataset.id);
    if (!it) return;
    if (!it.attuned && attunedCount(c) >= 3) { toast("3 attunements max"); return; }
    it.attuned = !it.attuned; ensureLuck(c); closeModal(); saveAndRender();
  },
  // hotbar
  openHotbarAdd() { openModal({ type: "hotbarAdd" }); },
  toggleHotbarEdit() { APP.hotbarEdit = !APP.hotbarEdit; render(); },
  addHotbar(el) {
    const c = APP.char, kind = el.dataset.kind;
    const entry = (kind === "spell" || kind === "ability") ? { kind, name: el.dataset.name } : { kind, id: el.dataset.id };
    c.hotbar = c.hotbar || [];
    const key = kind + ":" + (entry.id || entry.name);
    if (c.hotbar.some(h => h.kind + ":" + (h.id || h.name) === key)) { toast("Already a favorite"); return; }
    if (c.hotbar.length >= 12) { toast("Favorites full (12). Remove one first."); return; }
    c.hotbar.push(entry);
    save();
    queuePop("bm:" + key, "hb:" + key);
    if (el.dataset.close) { closeModal(); }
    render();
    toast(`Added ${entry.name || itemById(c, entry.id)?.name || "to favorites"}`);
  },
  toggleHotbar(el) {
    const c = APP.char, kind = el.dataset.kind;
    const key = kind + ":" + ((kind === "spell" || kind === "ability") ? el.dataset.name : el.dataset.id);
    const i = (c.hotbar || []).findIndex(h => h.kind + ":" + (h.id || h.name) === key);
    if (i < 0) { ACTIONS.addHotbar(el); return; }
    c.hotbar.splice(i, 1);
    if (!c.hotbar.length) APP.hotbarEdit = false;
    saveAndRender(); toast("Removed from favorites");
  },
  removeHotbar(el) {
    const c = APP.char, i = +el.dataset.i;
    c.hotbar.splice(i, 1);
    if (!c.hotbar.length) APP.hotbarEdit = false;
    saveAndRender();
  },
  hotbarUse(el) {
    const c = APP.char, h = (c.hotbar || [])[+el.dataset.i];
    if (!h) return;
    if (h.kind === "attack") { ACTIONS.attackRoll({ dataset: { id: h.id } }); return; }
    if (h.kind === "spell") {
      const sp = findByName(APP.library.spells, h.name);
      openCastFlow(h.name, sp && sp.level === 0 ? 0 : null);
      return;
    }
    if (h.kind === "item") {
      const it = itemById(c, h.id);
      if (!it) return;
      if (hasPowers(it)) { ACTIONS.itemUse({ dataset: { id: h.id } }); return; }
      if (it.weapon) { ACTIONS.attackRoll({ dataset: { id: h.id } }); return; }
      openModal({ type: "itemMenu", id: h.id });
      return;
    }
    if (h.kind === "ability") {
      const e = playEntries(APP, c, deriveCharacter(c)).find(x => x.type === "feature" && x.name === h.name);
      openModal(e ? { type: "tile", id: e.id } : { type: "detail", kind: "classFeature", name: h.name, from: c.class });
    }
  },
  // Remove has no confirm: the Undo toast puts the item back where it was (bag spot, worn slot, hotbar spot, pack contents).
  removeItem(el) {
    const c = APP.char, id = el.dataset.id, idx = c.inventory.findIndex(i => i.id === id);
    if (idx < 0) return;
    const it = c.inventory[idx], worn = Object.keys(c.equipment).filter(k => c.equipment[k] === id);
    const bar = (c.hotbar || []).map((h, at) => ({ h, at })).filter(x => x.h.id === id);
    unequip(id, true);
    c.inventory.splice(idx, 1); c.spellfx = (c.spellfx || []).filter(x => x.item !== id);
    c.hotbar = (c.hotbar || []).filter(h => h.id !== id);
    if (APP.gearSel === id) APP.gearSel = null;
    if (APP.selItem === id) APP.selItem = null;
    closeModal(); save(); render();
    toast(`Removed ${it.name}`, { action: "Undo", onAction: () => {
      const cur = APP.char; if (!cur || cur.id !== c.id || cur.inventory.some(i => i.id === id)) return;
      cur.inventory.splice(Math.min(idx, cur.inventory.length), 0, it);
      worn.forEach(k => { if (!cur.equipment[k]) cur.equipment[k] = id; });
      cur.hotbar = cur.hotbar || [];
      bar.forEach(x => { if (cur.hotbar.length < 12) cur.hotbar.splice(Math.min(x.at, cur.hotbar.length), 0, x.h); });
      recheckEquipped(); save(); render(); toast(`${it.name} back in your bag`);
    } });
  },
  qtyStep(el) {
    const it = itemById(APP.char, el.dataset.id);
    it.qty = Math.max(0, qtyOf(it) + (+el.dataset.n || 0));
    if (it.qty === 0) { const worn = slotOf(APP.char, it.id); if (worn) unequip(it.id, true); toast(worn ? `Out of ${it.name}, taken off` : `Out of ${it.name}`); }
    saveAndRender();
  },
  ammoStep(el) { const w = itemById(APP.char, el.dataset.id).weapon; w.ammo.cur = Math.max(0, w.ammo.cur + +el.dataset.n); saveAndRender(); },
  toggleAttuneReq(el) { const it = itemById(APP.char, APP.modal.id); it.attune = el.checked; if (!el.checked) it.attuned = false; saveAndRender(); },
  toggleAttuned(el) {
    const c = APP.char, it = itemById(c, APP.modal.id);
    if (el.checked && attunedCount(c) >= 3) { el.checked = false; toast("3 attunements max"); return; }
    it.attuned = el.checked; ensureLuck(c); saveAndRender();
  },
  makeWeapon() { const it = itemById(APP.char, APP.modal.id); it.weapon = { dice: "1d6", dtype: "", kind: "Melee", props: "", ability: null, magic: 0 }; delete it.slot; saveAndRender(); },

  // attacks
  attackRoll(el) {
    if (el.dataset && el.dataset.close && APP.modal) closeModal();
    const c = APP.char, it = itemById(c, el.dataset.id); if (!it || !it.weapon) return;
    const o = el.dataset, w = it.weapon, d = deriveCharacter(c);
    if (w.ammo && w.ammo.cur <= 0) { toast(`Out of ${w.ammo.name}`); return; }
    // An attack of the Attack action can be made with any weapon you carry: it is in your hand once the die lands.
    const own = !o.spend && !it.virtual, held = own ? drawWeapon(c, it.id) : c;
    const numbersOf = x => { const m = weaponNumbers(x.weapon, drawWeapon(c, x.id)); return `${fmtMod(m.toHit - c.exhaustion * 2)}, ${m.dice}${m.dmgMod ? fmtMod(m.dmgMod) : ""}`; };
    const n = weaponNumbers(w, held, o.dual ? { dual: true } : null), exh = c.exhaustion * 2;
    if (o.dice) n.dice = o.dice;
    if (o.plus) n.extraDice.push({ src: o.title, dice: o.plus, dtype: "" });
    const pb = APP.gwm && c.feats.includes("Great Weapon Master") && /heavy/i.test(w.props || "") ? d.prof : 0;
    const mastery = w.mastery && (c.masteries || []).includes(w.base || it.name) ? `mastery: ${w.mastery}` : (w.via ? `using ${w.via}` : "");
    const rid = ridersFor(APP, c, d, { kind: "weapon", melee: !!(n.ctx && n.ctx.wield && n.ctx.wield.melee) });
    const asRider = (r, i, k) => { const ts = typesIn(r.note); return { id: `fx${k}${i}`, label: r.src, dice: r.dice || undefined, flat: r.flat || undefined, note: r.note || "", once: r.once, res: r.res || undefined, resn: r.resn, type: ts.length > 1 ? "" : (r.dtype || inferType(r.src, r.note, w.dtype)), types: ts.length > 1 ? ts : undefined }; };
    const canPay = r => { const x = r.res && c.resources.find(y => y.name === r.res); return !x || x.max - x.used >= (r.resn || 1); }; // an empty wand or staff offers nothing
    n.riders.atk.forEach((r, i) => rid.attack.push(asRider(r, i, "a")));
    n.riders.dmg.filter(canPay).forEach((r, i) => rid.damage.push(asRider(r, i, "d")));
    n.opts.forEach((o, i) => rid.pre.push({ id: "w" + i, label: o.src, note: o.note, adv: true }));
    const adv = n.adv.length && !n.dis.length ? "adv" : n.dis.length && !n.adv.length ? "dis" : null;
    const fxNotes = [...n.parts.atk.filter(p => p[1]).map(p => `${p[0]} ${p[1] > 0 ? "+" : ""}${p[1]} to hit`), ...n.parts.dmg.filter(p => p[1]).map(p => `${p[0]} ${typeof p[1] === "number" && p[1] > 0 ? "+" : ""}${p[1]} damage`),
      ...n.reroll.map(r => r.as ? `${r.src}: ${r.atMost >= 2 ? "1s and 2s" : "1s"} count as ${r.as}` : `${r.src}: reroll ${r.atMost >= 2 ? "1s and 2s" : "1s"}`), ...(adv ? [`${(adv === "adv" ? n.adv : n.dis).join(", ")}: ${adv === "adv" ? "advantage" : "disadvantage"}`] : [])];
    rollSpec({
      title: `${o.title ? `${o.title}: ${it.name}` : `${it.name} attack`}${w.ammo ? ` \u00b7 ${w.ammo.cur - 1} ${w.ammo.name} left` : ""}`,
      weapon: true,
      weapons: own && !n.ctx.wield.dual ? attackChoices(c, it.id).map(x => ({ id: x.id, name: x.name, sub: numbersOf(x), on: x.id === it.id })) : [],
      d20: { mod: n.toHit - exh, label: "To hit", adv, dice: n.atkDice, parts: n.parts.atk.filter(p => typeof p[1] === "number" && p[1]).map(p => ({ label: p[0], v: p[1] })) },
      dmg: { dice: n.dice, mod: n.dmgMod + pb, type: o.dtype || w.dtype || "", label: "Damage", reroll: n.reroll, extras: n.extraDice.map((x, i) => ({ id: "xd" + i, src: x.src, dice: x.dice, type: x.dtype || inferType(x.src, "", w.dtype) })), parts: [...n.parts.dmg.filter(p => typeof p[1] === "number" && p[1]).map(p => ({ label: p[0], v: p[1] })), ...n.extraDice.map(x => ({ label: x.src, dice: x.dice }))] },
      riders: rid,
      notes: [pb ? `includes +${pb} Heavy Weapon Mastery on a hit` : "", mastery, ...fxNotes].filter(Boolean).join(" \u00b7 ")
    }, { swap: id => ACTIONS.attackRoll({ dataset: { id } }), onRoll: () => { if (own && !n.ctx.wield.dual && !it.virtual) { c.wielded = held.wielded; c.equipment = held.equipment; } if (w.ammo && w.ammo.cur > 0) w.ammo.cur -= 1; attackSpent(c, n.ctx.wield.dual, o.spend); if (el.after) el.after(); if (live(c.active).some(a => a.next)) c.active = c.active.filter(a => !a.next); save(); } });
  },
  starryArrow() {
    const c = APP.char, d = deriveCharacter(c), si = d.spellInfo; if (!si) return;
    rollSpec({ title: "Luminous Arrow", d20: { mod: si.attackBonus - c.exhaustion * 2, label: "Ranged spell attack" },
      dmg: { dice: c.level >= 10 ? "2d8" : "1d8", mod: si.mod, type: "radiant", label: "Damage" }, riders: ridersFor(APP, c, d, { kind: "spell", cantrip: false }), notes: "Starry Form: Archer" },
    { onRoll: () => { if (inCombat()) APP.turn.spent.Bonus = true; save(); } });
  },
  openSwap() { openModal({ type: "swap" }); },
  swapTo(el) {
    const c = APP.char, it = itemById(c, el.dataset.id); if (!it) return;
    const x = drawWeapon(c, it.id); c.wielded = x.wielded; c.equipment = x.equipment;
    closeModal(); saveAndRender(); toast(`${it.name} in hand`);
  },
  // dice tab
  quickRoll(el) {
    const sides = +el.dataset.sides, count = +(el.dataset.count || 1);
    if (sides === 20 && count === 1) { d20Test("d20", 0); return; }
    const r = rollFormula(`${count}d${sides}`);
    showRoll(`${count}d${sides}`, [{ label: "Total", total: r.total, bd: describeGroups(r) }]);
  },
  customRoll() {
    const f = (APP.diceFormula || "").trim() || "1d20";
    const r = rollFormula(f);
    if (!r) { toast("Couldn't read that. Try something like 2d6+3 or 1d8+1d6+2"); return; }
    showRoll(r.formula, [{ label: "Total", total: r.total, bd: describeGroups(r) }]);
  },
  dismissRoll() { APP.roll = null; render(); },
  // Rolls tab: dice tray, pinned checks, saved formulas
  trayAdd(el) { const t = APP.tray = APP.tray || { n: {}, mod: 0 }, s = +el.dataset.sides; t.n[s] = Math.min(20, (t.n[s] || 0) + 1); render(); },
  trayMod(el) { const t = APP.tray = APP.tray || { n: {}, mod: 0 }; t.mod = Math.max(-30, Math.min(30, (t.mod || 0) + +el.dataset.n)); render(); },
  trayClear() { APP.tray = { n: {}, mod: 0 }; render(); },
  trayRoll() {
    const t = APP.tray || { n: {}, mod: 0 }, f = trayFormula(t);
    if (!f) return;
    const kinds = Object.keys(t.n).filter(k => t.n[k]);
    if (kinds.length === 1 && kinds[0] === "20" && t.n[20] === 1) { d20Test("d20", t.mod || 0); return; }
    const r = rollFormula(f);
    if (!r) { toast("Couldn't read that formula"); return; }
    showRoll(r.formula, [{ label: "Total", total: r.total, bd: describeGroups(r) }]);
  },
  saveFormula() {
    const c = APP.char, f = trayFormula(APP.tray || { n: {}, mod: 0 });
    if (!f) return;
    if ((c.formulas || []).includes(f)) { toast("Already saved"); return; }
    if ((c.formulas || []).length >= 12) { toast("12 formulas saved. Remove one first"); return; }
    c.formulas = [...(c.formulas || []), f]; saveAndRender(); toast("Formula saved");
  },
  dropFormula(el) { APP.char.formulas = (APP.char.formulas || []).filter(f => f !== el.dataset.f); saveAndRender(); },
  rollFormula(el) { APP.diceFormula = el.dataset.f; ACTIONS.customRoll(); },
  togglePin(el) {
    const c = APP.char, k = el.dataset.k, cur = c.pins || [];
    if (cur.includes(k)) c.pins = cur.filter(x => x !== k);
    else if (cur.length >= 12) { toast("12 checks pinned. Unpin one first"); return; }
    else c.pins = [...cur, k];
    saveAndRender();
  },
  rollPin(el) {
    const [t, id] = el.dataset.k.split(":");
    if (el.dataset.k === "init") ACTIONS.rollInit();
    else if (t === "abil") ACTIONS.rollAbility({ dataset: { ab: id } });
    else if (t === "save") ACTIONS.rollSave({ dataset: { ab: id } });
    else if (t === "skill") ACTIONS.rollSkill({ dataset: { id } });
  },
  stFilter(el) { APP.stF = el.dataset.k; render(); },
  spOpen(el) {
    const pane = document.querySelector(".sp-pane");
    if (pane && pane.offsetParent) { APP.spSel = APP.spSel === el.dataset.name ? null : el.dataset.name; keepY(() => render()); return; }
    ACTIONS.showDetail(el);
  },
  spLv(el) { APP.spLv = el.dataset.lv === "All" ? null : +el.dataset.lv; render(); },
  spListFilterOpen() { openModal({ type: "spListFilter" }); },
  spListReset() { APP.spLv = null; APP.spPrep = false; APP.spRit = false; APP.spGroup = "level"; render(); },
  spPrep() { APP.spPrep = !APP.spPrep; render(); },
  bagCat(el) { APP.bagCat = el.dataset.k; render(); },
  clearHistory() { APP.history = []; render(); },

  // egg
  spinSlots() { const r = spin(5); APP.modal.reels = r.reels; APP.modal.msg = r.winnings > 0 ? `You won ${r.winnings}!` : "The house wins this one."; render(); }
};

function addPicked(kind, name, custom) {
  const c = APP.char;
  if (!name) return;
  if (kind === "items") {
    const made = custom ? { id: store.newId(), name, qty: 1, notes: "" }
      : makeItem(name, { weapons: allWeapons(APP.library, APP.campaign), items: allItems(APP.library, APP.campaign) }, store.newId);
    const same = c.inventory.find(x => x.name.toLowerCase() === name.toLowerCase() && !x.weapon && !made.weapon && !wearKind(x));
    if (same) same.qty += 1; else c.inventory.push(made);
  } else if (kind === "feats") {
    if (!c.feats.includes(name)) c.feats.push(name);
  }
  save();
  toast(`Added ${name}`);
  if (custom) APP.pickerQuery = "";
  render();
}

// Removing an effect needs no question: take a snapshot first, then show "<name> removed" with Undo.
const EFFECT_KEYS = ["conditions", "exhaustion", "active", "concentration", "spellfx", "custom"];
function effectSnap(c) {
  const was = JSON.stringify(Object.fromEntries(EFFECT_KEYS.map(k => [k, c[k]]))), hp = c.hp.cur, temp = c.hp.temp;
  return name => {
    const lost = hp - c.hp.cur, lostTemp = (temp || 0) - (c.hp.temp || 0); // current HP that went with a lower maximum
    toast(`${name} removed`, { action: "Undo", onAction: () => {
      const old = JSON.parse(was); EFFECT_KEYS.forEach(k => { if (old[k] === undefined) delete c[k]; else c[k] = old[k]; });
      syncHp(c); if (lost > 0) c.hp.cur = Math.min(c.hp.max, c.hp.cur + lost); if (lostTemp > 0) c.hp.temp = (c.hp.temp || 0) + lostTemp;
      syncHp(c); store.saveCharacter(c); render();
    } });
  };
}

function toggleIn(list, v) { const i = list.indexOf(v); if (i >= 0) list.splice(i, 1); else list.push(v); }

function equip(id, slot, from) {
  const c = APP.char, it = itemById(c, id);
  const r = fits(it, slot, c);
  if (r !== true) { toast(r); return; }
  if (qtyOf(it) === 0) { toast(`No ${it.name} left`); return; }
  const eq = c.equipment;
  if (eq[slot] === id) { APP.selItem = null; render(); return; }
  const was = { eq: { ...eq }, shield: c.ac.shield, wielded: c.wielded }; // one item per slot: the old one goes back to the bag, with Undo
  // A stack (qty 2 daggers) can fill several slots, one copy each. With no spare copy left, or when
  // dragging out of a slot, equipping moves the item instead.
  const used = slotsOf(c, id), spare = qtyOf(it) > used.length;
  let added = false;
  if (from && eq[from] === id) delete eq[from];
  else if (used.length && spare) added = true;
  else if (used.length > 1) { toast(`All ${used.length} ${it.name} in use`); return; }
  else used.forEach(k => delete eq[k]);
  const bumped = eq[slot] && eq[slot] !== id ? itemById(c, eq[slot]) : null;
  eq[slot] = id;
  if (slot === "main" && it.weapon) c.wielded = id; // the main hand is the weapon in hand
  if (added) toast(`Using another ${it.name} (${used.length + 1} of ${it.qty || 1})`);
  if (slot === "main" && /two-handed/i.test(it.weapon?.props || "") && eq.off) { toast("Off hand emptied: two-handed"); delete eq.off; }
  if (wearKind(it) === "shield") c.ac.shield = false;
  APP.selItem = null;
  save(); render();
  const attune = it.attune && !it.attuned ? `${it.name} needs attunement` : "";
  if (bumped) toast(attune || `Swapped out ${bumped.name}`, { action: "Undo", onAction: () => { c.equipment = was.eq; c.ac.shield = was.shield; c.wielded = was.wielded; if (APP.char === c) recheckEquipped(); syncHp(c); store.saveCharacter(c); render(); } });
  else if (attune) toast(attune);
  flashSlot(slot);
}
function flashSlot(key) {
  requestAnimationFrame(() => { const el = document.querySelector(`[data-drop-slot="${key}"]`); if (el) { el.classList.add("just-equipped"); setTimeout(() => el.classList.remove("just-equipped"), 700); }
    const w = document.querySelector(`g[data-worn="${key}"]`); if (w) { w.classList.add("pop"); setTimeout(() => w.classList.remove("pop"), 700); } });
}
function unequip(id, quiet, slot) {
  const eq = APP.char.equipment;
  if (slot && eq[slot] === id) delete eq[slot];
  else Object.keys(eq).forEach(k => { if (eq[k] === id) delete eq[k]; });
  if (!quiet) save();
}
function recheckEquipped() {
  const c = APP.char;
  Object.entries(c.equipment).forEach(([k, id]) => { const it = itemById(c, id); if (!it || !fitsOk(it, k, c)) delete c.equipment[k]; });
  // fewer copies than slots (qty lowered): drop the extras
  const seen = {};
  Object.keys(c.equipment).forEach(k => { const id = c.equipment[k], it = itemById(c, id); seen[id] = (seen[id] || 0) + 1; if (it && seen[id] > qtyOf(it)) delete c.equipment[k]; });
}

async function tryUnlock(pw) {
  if (!pw || APP.unlocking) return;
  APP.unlocking = true; APP.unlockError = ""; render();
  try {
    await unlockWithPassword(APP.lockErr, pw);
    APP.unlocking = false; APP.lockErr = null;
    if (APP.needsNewPassword) { APP.needsNewPassword = false; APP.screen = APP.char ? "sheet" : "roster"; await init(); toast("Unlocked"); return; }
    await init();
  } catch (e) {
    APP.unlocking = false; APP.unlockError = "That password didn't work. Check capital letters and try again."; render();
    setTimeout(() => { const f = document.getElementById("f-pass"); if (f) { f.focus(); f.select(); } }, 30);
  }
}
ACTIONS.enterNewPassword = () => { APP.screen = "locked"; render(); };

// ---- Glossary + definition popover (tap anywhere; hover on laptops)
async function rebuildGlossary() {
  if (!APP.terms) {
    try { const r = await fetch("data/terms.json"); APP.terms = r.ok ? (await r.json()).terms : []; } catch (e) { APP.terms = []; }
  }
  setSpellNames((APP.library?.spells || []).map(x => x.name));
  setGlossary([...(APP.library?.rules || []), ...(APP.campaign?.homebrew?.rules || []), ...(APP.library?.glossary || []).filter(e => e.link), ...APP.terms]);
}
const pop = () => document.getElementById("term-pop");
function termContent(key) {
  const i = key.indexOf(":");
  const kind = i > 0 ? key.slice(0, i) : "rule", name = i > 0 ? key.slice(i + 1) : key;
  if (kind === "rule" || kind === "condition" || kind === "mastery") {
    const g = glossaryEntry(name);
    return { title: g?.name || name, body: g ? formatText(g.text) : `<p class="muted">No definition in your rules data yet.</p>`, icon: kind === "condition" || /^(Blinded|Charmed|Deafened|Frightened|Grappled|Incapacitated|Invisible|Paralyzed|Petrified|Poisoned|Prone|Restrained|Stunned|Unconscious|Exhaustion)$/.test(name) ? conditionIcon(g?.name || name) : "" };
  }
  if (kind === "classFeature" || kind === "subclassFeature") {
    const [from, nm] = name.includes("|") ? name.split("|") : [APP.char?.class, name];
    const d = detailFor(APP, kind, nm, null, from);
    return { title: d.title, body: d.body, icon: "" };
  }
  const d = detailFor(APP, kind, name);
  return { title: d.title, body: d.body, icon: "" };
}
function showTerm(key, anchor, pinned) {
  const el = pop(); if (!el) return;
  const { title, body, icon } = termContent(key);
  el.innerHTML = `<div class="pop-head">${icon}<b>${esc(title)}</b><button class="iconbtn" data-a="closeTerm" aria-label="Close" style="width:34px;height:34px">${ICONS.close}</button></div><div class="pop-body">${body}</div>`;
  el.dataset.key = key; el.dataset.pinned = pinned ? "1" : "";
  el.classList.add("show");
  const r = anchor.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
  const w = Math.min(360, vw - 24);
  el.style.width = w + "px";
  let left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), vw - w - 12);
  el.style.left = left + "px";
  const h = el.offsetHeight;
  const below = r.bottom + 8, above = r.top - 8 - h;
  el.style.top = (below + h < vh - 8 || above < 8 ? Math.min(below, vh - h - 8) : above) + "px";
}
function hideTerm() { const el = pop(); if (el) { el.classList.remove("show"); el.dataset.key = ""; } }
// Play Mode switches between its phone and laptop layouts at 760px; redraw when a resize crosses it.
{ const mq = matchMedia("(max-width:759px)"); const f = () => { if (APP.char && APP.sheetTab === "stats") render(); }; mq.addEventListener ? mq.addEventListener("change", f) : mq.addListener(f); }
window.addEventListener("resize", () => { syncCondbar(); syncVitals(); });
window.addEventListener("scroll", () => { moveHint(); syncVitals(); }, { passive: true, capture: true }); window.addEventListener("resize", moveHint);
function bindTerms() {
  let hoverT = null, leaveT = null;
  const fine = matchMedia("(hover:hover) and (pointer:fine)");
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-term]");
    if (t) { e.preventDefault(); e.stopPropagation(); showTerm(t.dataset.term, t, true); return; }
    if (e.target.closest('[data-a="closeTerm"]')) { hideTerm(); return; }
    if (!e.target.closest("#term-pop")) hideTerm();
  }, true);
  document.addEventListener("mouseover", e => {
    if (!fine.matches) return;
    const t = e.target.closest("[data-term]");
    if (t) { clearTimeout(leaveT); clearTimeout(hoverT); hoverT = setTimeout(() => showTerm(t.dataset.term, t, false), 280); return; }
    if (e.target.closest("#term-pop")) { clearTimeout(leaveT); return; }
  });
  document.addEventListener("mouseout", e => {
    if (!fine.matches) return;
    if (e.target.closest("[data-term], #term-pop")) {
      clearTimeout(hoverT);
      leaveT = setTimeout(() => { const el = pop(); if (el && !el.dataset.pinned && !el.matches(":hover")) hideTerm(); }, 220);
    }
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hideTerm(); });
  // Scrolling closes a hover preview, but a definition you tapped open stays until you tap away.
  window.addEventListener("scroll", () => { const el = pop(); if (el && !el.dataset.pinned && !el.matches(":hover")) hideTerm(); }, { passive: true });
}
ACTIONS.toggleInfo = (el) => {
  const k = el.dataset.key;
  if (APP.info.has(k)) APP.info.delete(k); else APP.info.add(k);
  const y = window.scrollY; render(); window.scrollTo(0, y);
};

// Roll what casting a spell actually rolls (attack/save + damage or healing).
// Returns false when the text has nothing to roll.
// Opens the cast window. lvl: null = the default slot, 0 = no slot, -1 = ritual.
function openCastFlow(name, lvl) {
  const sp = findByName(APP.library.spells, name);
  if (!sp) { toast("Spell not found"); return; }
  openModal({ type: "castFlow", name, lvl: lvl == null ? castDefault(APP.char, sp) : lvl });
}
// Temporary hit points from a spell or ability: they never stack, the higher pool is kept.
function gainTempHp(n) {
  const hp = APP.char.hp; n = Math.max(0, Math.floor(n) || 0);
  if (!n) return false;
  if (n <= hp.temp) { toast(`Temp HP kept at ${hp.temp}`); return false; }
  hp.temp = n; save(); toast(`+${n} temp HP`); return true;
}
// Rays and beams are separate attacks: `shot` counts them, and closing one card opens the next. Cancel there stops.
function spellRoll(sp, slotLevel, how, onRoll, shot = 1, from = null) {
  if (!sp) return false;
  const c = APP.char, info = analyzeSpell(sp), d = deriveCharacter(c), si = from || d.castInfo;
  if (!si || (!info.attack && !info.save && !info.damage && !info.heal)) return false;
  const opts = { charLevel: c.level, slotLevel, spellLevel: sp.level };
  const spec = { title: `${sp.name}${how === "slot" && slotLevel ? ` \u00b7 level ${slotLevel} slot` : sp.level === 0 ? " \u00b7 cantrip" : ""}`, d20: null, info: [], dmg: null };
  const altBits = [];
  if (info.attack) { // Bless, Poisoned and the like count for spell attacks too
    const m = rollMods(c, "atk", { attack: ["spell"] }), adv = m.adv.length && !m.dis.length ? "adv" : m.dis.length && !m.adv.length ? "dis" : null;
    spec.d20 = { mod: si.attackBonus + m.flat - c.exhaustion * 2, label: info.attack, adv, dice: m.dice };
    if (adv) altBits.push(`${(adv === "adv" ? m.adv : m.dis).join(", ")}: ${adv === "adv" ? "advantage" : "disadvantage"}`);
  }
  if (info.save) spec.info.push({ label: `${info.save} save`, total: si.dc, bd: `DC${info.half ? " \u00b7 half damage on a success" : ""}` });
  const r = castRoll(info, opts, si.mod), fx = info.damage || info.heal;
  if (r) {
    const dice = r.dice;
    spec.dmg = { dice, mod: r.mod, type: r.type, label: r.heal ? "Healing" : "Damage", extras: r.more.map(x => ({ src: sp.name, dice: x.dice, type: x.type })) };
    if (r.split) spec.title += ` \u00b7 ${r.word} ${shot} of ${r.count}`;
    if (r.each) altBits.push(`${plural(r)}, ${r.each} each`);
    if (info.tempFrac && info.damage) spec.dmg.tempFrac = info.tempFrac;
    if (info.save && info.damage) spec.dmg.save = { ab: info.save, dc: si.dc, half: !!info.half };
    if (slotLevel > sp.level && info.upcast) altBits.push(`upcast at level ${slotLevel}`);
    if (sp.level === 0 && dice !== fx.dice) altBits.push(`${dice} at your level`);
  }
  spec.riders = ridersFor(APP, c, d, { kind: "spell", cantrip: sp.level === 0, heal: !!(r && r.heal) });
  if (!spec.d20) spec.riders.pre = [];
  spec.notes = altBits.join(" \u00b7 ");
  const next = r && r.split && shot < r.count ? () => setTimeout(() => { if (APP.char === c && !rollCardOpen()) spellRoll(sp, slotLevel, how, null, shot + 1, from); }, 60) : null;
  rollSpec(spec, { onRoll, gainTemp: gainTempHp, onCommit: next });
  return true;
}

// Health feedback: trailing bar, floating number, shake on hits, and a red
// screen edge when a character is below 10% (stronger at 0).
function animateHp() {
  const v = document.getElementById("vignette");
  const c = APP.screen === "sheet" ? APP.char : null;
  if (!c) { v && v.classList.remove("on", "dying"); APP._hpSeen = null; unmountHp(); return; }
  const frac = c.hp.cur / Math.max(1, c.hp.max);
  if (v) { v.classList.toggle("on", frac < 0.10 && APP.prefs.vignette !== false); v.classList.toggle("dying", c.hp.cur <= 0); }
  const calm = reducedMotion() || APP.prefs.fxhp === false;
  const seen = APP._hpSeen;
  APP._hpSeen = { id: c.id, cur: c.hp.cur, max: c.hp.max, temp: c.hp.temp };
  const ev = APP._hpEvent; APP._hpEvent = null;
  const canvas = mount.querySelector("#hpc");
  if (!canvas) { unmountHp(); return; }
  mountHp(canvas, { id: c.id, cur: c.hp.cur, max: c.hp.max, temp: c.hp.temp, dead: c.deathSaves.fail >= 3, calm });
  if (!seen || seen.id !== c.id || seen.max !== c.hp.max) return;
  if (c.hp.cur === seen.cur && c.hp.temp === seen.temp && !ev) return;
  const r = hpFx(seen, { cur: c.hp.cur, max: c.hp.max, temp: c.hp.temp }, { calm, haptics: APP.prefs.haptics !== "off", ev });
  if (r && r.big && v && !calm) { v.classList.remove("flash"); void v.offsetWidth; v.classList.add("flash"); setTimeout(() => v.classList.remove("flash"), 650); }
}

function refreshLevelResults() { const y = window.scrollY; render(); window.scrollTo(0, y); }

// Store a plan on its source: the build being edited, or the character.
function planPut(real, plan) {
  const p = cleanPlan(plan);
  if (APP.plSrc) {
    const i = buildsOf(APP).findIndex(x => x.id === APP.plSrc); if (i < 0) return;
    const old = APP.builds[i], nb = BLD.clean({ ...old, levels: p.levels, updated: Date.now() }); nb.src = old.src; APP.builds = APP.builds.map((x, j) => j === i ? nb : x); BLD.save(APP.builds);
  } else if (planEmpty(p)) delete real.plan; else real.plan = p;
}
function planLeave() { APP.char = APP._planReal; APP._planReal = null; APP.lvl = null; APP.screen = "sheet"; APP.sheetTab = "planner"; }
function applyLevelUp() {
  const c = APP.char, d = APP.lvl, p = fullPlan(APP);
  commitLevel(c, d, { library: APP.library, campaign: APP.campaign, steps: p.steps, now: new Date().toISOString().slice(0, 10), featDef: name => featDef(APP, name) });
  c.prepBase = preparedNames(c);
  if (c.plan) { c.plan = trimPlan(c, c.plan); if (planEmpty(c.plan)) delete c.plan; }
  save();
  APP.lvl = null; APP.screen = "sheet"; APP.sheetTab = "stats";
  if (APP.shopAfterChoices) { APP.shopAfterChoices = false; APP.charSub = "gear"; APP.shopQuery = ""; APP.shopCat = "All"; APP.shopTrained = true; APP.sheetTab = "shop"; }
  render(); window.scrollTo(0, 0);
  toast(d.fromCreation ? (APP.charSub === "gear" ? "Now spend your gold on starting gear" : "Level 1 choices saved") : `${c.name} is now level ${c.level}!`);
  if (!d.fromCreation) {
    fpk.syncGrants(c, APP.library);
    const all = fpk.picksOf(APP.library, c), pend = all.filter(g => !g.optional && g.need > 0), swap = all.find(g => g.key === "Magic Item Plans");
    const next = pend[0] || swap; if (next) setTimeout(() => ACTIONS.fpOpen({ dataset: { key: next.key } }), 600);
  }
}

// ---- drag and drop (laptop; phones use tap-then-tap)
function bindDrag() {
  bindLayoutEditor({ APP, render, savePrefs, toast });
  const mark = id => document.querySelectorAll("[data-drop-slot]").forEach(el => {
    const it = itemById(APP.char, id);
    el.classList.toggle("can-drop", !!it && fitsOk(it, el.dataset.dropSlot, APP.char));
  });
  document.addEventListener("pointerdown", e => { APP._pressTarget = e.target; }, true);
  const clear = () => document.querySelectorAll(".can-drop,.drag-over").forEach(el => el.classList.remove("can-drop", "drag-over"));
  document.addEventListener("dragstart", e => {
    const el = e.target.closest && e.target.closest("[data-drag-item]");
    if (!el || !APP.char) return;
    // +/- and fields never start a drag (the browser reports the row as the target, so check where the press began)
    if (APP._pressTarget && APP._pressTarget.closest && APP._pressTarget.closest(".stepper, input, select, textarea, .infobtn, .bag-menu")) { e.preventDefault(); return; }
    APP.dragId = el.dataset.dragItem;
    APP.dragFrom = el.dataset.dropSlot || null;
    e.dataTransfer.setData("text/plain", APP.dragId);
    e.dataTransfer.effectAllowed = "move";
    const it = itemById(APP.char, APP.dragId);
    const ghost = document.createElement("div");
    ghost.className = "drag-ghost"; ghost.textContent = it ? it.name : "";
    document.body.appendChild(ghost);
    try { e.dataTransfer.setDragImage(ghost, 16, 16); } catch (err) { }
    setTimeout(() => ghost.remove(), 0);
    mark(APP.dragId);
    document.body.classList.add("dragging");
  });
  document.addEventListener("dragend", () => { APP.dragId = null; clear(); document.body.classList.remove("dragging"); });
  document.addEventListener("dragover", e => {
    if (!APP.dragId) return;
    const slot = e.target.closest("[data-drop-slot]");
    const bag = e.target.closest("[data-drop-bag]");
    const it = itemById(APP.char, APP.dragId);
    if ((slot && it && fitsOk(it, slot.dataset.dropSlot, APP.char)) || (bag && slotOf(APP.char, APP.dragId))) {
      e.preventDefault(); e.dataTransfer.dropEffect = "move";
      document.querySelectorAll(".drag-over").forEach(x => x.classList.remove("drag-over"));
      (slot || bag).classList.add("drag-over");
    }
  });
  document.addEventListener("drop", e => {
    if (!APP.dragId) return;
    const id = APP.dragId, from = APP.dragFrom; APP.dragId = null; APP.dragFrom = null;
    const slot = e.target.closest("[data-drop-slot]");
    const bag = e.target.closest("[data-drop-bag]");
    e.preventDefault(); clear(); document.body.classList.remove("dragging");
    if (slot) { equip(id, slot.dataset.dropSlot, from); }
    else if (bag && slotOf(APP.char, id)) { unequip(id, false, from); render(); toast("Moved to your bag"); }
  });
}

Object.assign(ACTIONS, itemActions(APP, { render, toast, openModal, closeModal, saveAndRender, save, newId: store.newId, inCombat, markSpent, healSelf, gainTempHp, showRoll, rollFormula, rollSpec, unequip,
  openCast: (it, u) => { APP.modal = null; APP._castFor = null; openModal({ type: "castFlow", name: u.s, via: { id: it.id, i: u.i }, n: 0 }); }, act: (a, data) => ACTIONS[a]({ dataset: data }) }));
Object.assign(ACTIONS, layoutActions({ APP, render, savePrefs, toast }));
Object.assign(ACTIONS, dmModeActions({ APP, render, toast, openModal, closeModal, shareOrDownload }));
Object.assign(ACTIONS, summonActions({ APP, render, toast, openModal, closeModal, save }));
Object.assign(ACTIONS, rsActions(APP, { render, toast, setRules: () => { setRules(); rebuildGlossary(); } }));
Object.assign(ACTIONS, dmActions(APP, { render, toast, ask: (title, body, yes, run) => { APP._ask = { title, body, yes, no: "Cancel", run }; openModal({ type: "confirmAsk" }); }, setRules: () => { setRules(); rebuildGlossary(); } }));
init();
window.CR = { ACTIONS, render, applyPrefs }; // for the browser tests
