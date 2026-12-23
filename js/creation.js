// Shared character-creation model.
// All three modes (manual, generate, template) build on this:
//   a CreationState that tracks every decision, validates,
//   persists to sessionStorage, and reports what's unresolved.

import { physOf } from "./phys.js";
import { ABILITIES, SKILLS, parseList, skillIdByLabel, abilityMod, primaryAbility, speciesSpeed, speciesSize, hpAverageGain, standardArray, roll4d6DropLowest, SUGGESTED_ARRAYS, parseProfs } from "./rules.js";
import { newId, normalize } from "./store.js";
import { restAutoGains } from "./rest.js";
import { levelUpPlan, stepValidFor, optionPrereq, spellsFor, expertiseOptions, masteryOk } from "./progression.js";
import { draftChoices, optionsFor, isAnswered, applyChoices, backgroundToolChoice, backgroundFeatNames, bgSkillIds, bgAbilityIds, speciesBaseText, syncLineageSpells, randomize, toolSplit, TOOLS, ALL_TOOLS, LANGUAGES } from "./choices.js";
import { enabledClasses, enabledSpecies, enabledBackgrounds, enabledFeats, findByName, findFeat, subclassesFor,
  allWeapons, allItems } from "./data.js";
import { parseEquipment, resolveItem, shopStock, pay } from "./equipment.js";
import { ARMOR, makeItem, fitsOk, wearKind } from "./gear.js";

// \u2500\u2500\u2500 Chapter definitions \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// The manual builder walks these in order. Each chapter groups
// related decisions and knows how to validate itself.
export const CHAPTERS = [
  { id: "class",      title: "Class",           short: "Class", help: "Sets your hit point die, proficiencies and level 1 features." },
  { id: "species",    title: "Species",         short: "Species", help: "Sets your size, speed and species traits." },
  { id: "background", title: "Background",      short: "Background", help: "Grants two skills, a tool proficiency, a feat and your ability score increases." },
  { id: "abilities",  title: "Ability Scores",  short: "Abilities", help: "Set your six ability scores, then apply your background increases. A star marks your class\u2019s primary ability." },
  { id: "classChoices", title: "Class Choices", short: "Class choices", help: "Choose your level 1 class options." },
  { id: "classOpts",  title: "Skills and Gear", short: "Skills & gear", help: "Choose your class skills and starting equipment." },
  { id: "finish",     title: "Name and Finish", short: "Finish", help: "Enter a name and review your character." },
];
export const ALIGNMENTS = ["Lawful Good", "Neutral Good", "Chaotic Good", "Lawful Neutral", "Neutral", "Chaotic Neutral", "Lawful Evil", "Neutral Evil", "Chaotic Evil", "Unaligned"];

// \u2500\u2500\u2500 Blank draft \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
export function blankDraft() {
  return {
    chapter: 0,
    name: "",
    alignment: "",
    age: "", height: "", weight: "", eyes: "", hair: "", skin: "",
    appearance: "",
    backstory: "",
    species: "",
    class: "",
    background: "",
    subclass: "",
    base: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    bonusMode: "21",       // "21" = +2/+1, "111" = +1 each
    plus2: "",
    plus1: "",
    classSkills: [],
    picks: {},             // choice answers keyed by choice id
    equipClass: "A",
    equipBg: "A",
    cart: [],              // gear bought in the creation shop: [{ name, qty }]
    rolls: null,           // { str, dex, ... } locked dice results, null = not rolled
    pointBuy: false,       // true while the scores are being set with the 27-point budget
    scoresSet: false,      // true once the player has chosen how to set the scores (method button or typing)
    mode: "manual",        // "manual" | "generate" | "template"
    templateId: null,
    lvl: null,             // level-1 class choices (subclass, spells, invocations...), same shape as the level-up draft
    ts: Date.now(),        // creation timestamp (for persistence key)
  };
}

// \u2500\u2500\u2500 Persistence \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
const STORAGE_KEY = "dnd-creation-draft-v1";

const DRAFT_MAX_AGE = 24 * 3600 * 1000; // a draft older than a day is dropped, not reopened
// Zero-width and soft-hyphen characters make a name look blank while passing a plain trim().
export const cleanName = s => String(s == null ? "" : s).replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").replace(/\s+/g, " ").trim();

// A saved draft can come from an older version of the app or be damaged. Rebuild it on top of a blank draft so every
// field exists with the right type; anything unusable falls back to blank. Returns null when it is not a draft at all.
export function sanitizeDraft(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const d = blankDraft(), str = v => (typeof v === "string" ? v : "");
  for (const k of ["name", "alignment", "age", "height", "weight", "eyes", "hair", "skin", "appearance", "backstory", "species", "class", "background", "subclass", "plus2", "plus1", "equipClass", "equipBg"]) {
    if (typeof raw[k] === "string") d[k] = raw[k];
  }
  d.bonusMode = raw.bonusMode === "111" ? "111" : "21";
  const base = raw.base && typeof raw.base === "object" ? raw.base : {};
  for (const a of ABILITIES) { const v = Number(base[a]); d.base[a] = Number.isInteger(v) && v >= 3 && v <= 20 ? v : 10; }
  d.picks = raw.picks && typeof raw.picks === "object" && !Array.isArray(raw.picks) ? { ...raw.picks } : {};
  d.classSkills = Array.isArray(raw.classSkills) ? raw.classSkills.filter(x => typeof x === "string") : [];
  d.rolls = raw.rolls && typeof raw.rolls === "object" ? raw.rolls : null;
  d.pointBuy = raw.pointBuy === true;
  d.cart = Array.isArray(raw.cart) ? raw.cart.filter(c => c && typeof c.name === "string" && Number.isInteger(c.qty) && c.qty > 0 && c.qty < 100).slice(0, 80).map(c => ({ name: c.name, qty: c.qty })) : [];
  d.lvl = raw.lvl && typeof raw.lvl === "object" && Array.isArray(raw.lvl.expertise) ? raw.lvl : null;
  const ch = Number(raw.chapter);
  d.chapter = Number.isInteger(ch) ? Math.max(0, Math.min(CHAPTERS.length - 1, ch)) : 0;
  d.scoresSet = typeof raw.scoresSet === "boolean" ? raw.scoresSet : ABILITIES.some(a => d.base[a] !== 10);
  d.ts = Number(raw.ts) || Date.now();
  d.savedAt = Number(raw.savedAt) || 0;
  d.query = "";
  return d;
}
// The rules file can change between sessions (a class removed from the allowlist, say). Drop picks that no longer exist.
export function pruneDraftToLibrary(d, app) {
  const L = app.library;
  const fix = (field, list, chapterId) => {
    if (d[field] && !findByName(list, d[field])) {
      d[field] = "";
      const i = CHAPTERS.findIndex(c => c.id === chapterId); if (d.chapter > i) d.chapter = i;
    }
  };
  fix("class", L.classes, "class"); fix("species", L.species, "species"); fix("background", L.backgrounds, "background");
  return d;
}

export function saveDraft(draft) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...draft, savedAt: Date.now() })); } catch (e) { /* quota */ }
}
// Drafts live in localStorage so closing the app or switching apps mid-creation does not lose the character.
// An older draft in sessionStorage is still picked up once.
export function loadDraft() {
  let raw = null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { /* blocked */ }
  if (!raw) { try { raw = sessionStorage.getItem(STORAGE_KEY); } catch (e) { /* blocked */ } }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.savedAt && Date.now() - parsed.savedAt > DRAFT_MAX_AGE) { clearDraft(); return null; }
    return sanitizeDraft(parsed);
  } catch (e) { clearDraft(); return null; }
}
export function clearDraft() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ok */ }
  try { sessionStorage.removeItem(STORAGE_KEY); } catch (e) { /* ok */ }
}

// \u2500\u2500\u2500 Derived values (shared by every mode and the final build) \u2500
export function bgAbilities(app, d) { return bgAbilityIds(findByName(app.library.backgrounds, d.background)); }
export function bgSkills(app, d) { return bgSkillIds(findByName(app.library.backgrounds, d.background)); }

export function finalAbilities(app, d) {
  const out = { ...d.base };
  const opts = bgAbilities(app, d);
  if (!opts.length) return out;
  if (d.bonusMode === "111") opts.forEach(a => { out[a] += 1; });
  else {
    if (d.plus2) out[d.plus2] += 2;
    if (d.plus1 && d.plus1 !== d.plus2) out[d.plus1] += 1;
  }
  for (const a of ABILITIES) out[a] = Math.min(20, out[a]); // background increases cannot raise a score above 20
  return out;
}

// Every skill already granted before the class-skill step.
export function takenSkills(app, d) {
  const picked = [...draftChoices(app, d, "species"), ...draftChoices(app, d, "bg")]
    .filter(x => x.kind === "skill" || x.kind === "skilltool")
    .flatMap(x => [].concat(d.picks[x.id] || []));
  return [...new Set([...bgSkills(app, d), ...picked])].filter(id => SKILLS.some(s => s.id === id));
}

export function classSkillOptions(app, d) {
  const cls = findByName(app.library.classes, d.class);
  if (!cls) return { from: [], n: 0 };
  const mapped = parseList(cls.skillFrom).map(skillIdByLabel).filter(Boolean);
  const from = mapped.length ? mapped : SKILLS.map(s => s.id);
  return { from, n: Number(cls.skillN) || 0 };
}

export function suggestedArray(app, className) {
  return app.campaign?.suggestedArrays?.[className] || SUGGESTED_ARRAYS[className] || null;
}

// \u2500\u2500\u2500 Equipment helpers (reused from create.js, now shared) \u2500\u2500\u2500\u2500
export function equipOptions(app, which, d) {
  const L = app.library;
  const src = which === "class" ? findByName(L.classes, d.class) : findByName(L.backgrounds, d.background);
  const text = which === "class" ? src?.equipment : (/Equipment:\s*([^\n]+)/.exec(src?.effect || "") || [])[1];
  return parseEquipment(text || "");
}

const CATEGORY = [[/musical instrument/i, TOOLS.instrument], [/artisan'?s tools/i, TOOLS.artisan], [/gaming set/i, TOOLS.gaming]];
const expand = part => { for (const [re, list] of CATEGORY) if (re.test(part)) return list; return [part.trim()]; };

export function gearChoice(line, sameAs) {
  const n = String(line.name).replace(/['\u2019]/g, "'").trim();
  const same = /\(same as above\)|chosen for the tool proficiency above/i.test(n);
  const base = n.replace(/\s*\((?:same as above|any)\)/i, "").replace(/\s+(?:of your choice|chosen for the tool proficiency above)$/i, "").trim();
  if (same && sameAs) return { fixed: [].concat(sameAs)[0] };
  if (/^holy symbol$/i.test(base)) return { label: "Holy Symbol", options: ["Amulet", "Emblem", "Reliquary"].map(t => `Holy Symbol (${t})`) };
  const paren = /^(.+?)\s*\(([^)]+ or [^)]+)\)$/i.exec(base);
  if (paren) return { label: paren[1], options: paren[2].split(/\s+or\s+/i).map(x => `${paren[1]} (${x.trim()[0].toUpperCase() + x.trim().slice(1)})`) };
  const parts = base.split(/\s+or\s+/i);
  const isCat = parts.some(p => CATEGORY.some(([re]) => re.test(p)));
  if (parts.length > 1 || isCat) {
    const options = [...new Set(parts.flatMap(expand))];
    if (options.length > 1) return { label: base, options };
  }
  return null;
}

export function gearChoices(app, d) {
  const out = [];
  for (const [which, key, sameAs] of [
    ["class", d.equipClass, d.picks["cls:tool"]],
    ["bg", d.equipBg, d.picks["bg:tool"] || backgroundToolChoice(findByName(app.library.backgrounds, d.background))?.fixed]
  ]) {
    const opt = equipOptions(app, which, d).find(o => o.key === key);
    if (!opt) continue;
    opt.items.forEach((line, i) => {
      const g = gearChoice(line, sameAs);
      if (g) out.push({ id: `gear:${which}:${key}:${i}`, which, index: i, ...g });
    });
  }
  return out;
}

// \u2500\u2500\u2500 Class choices made at creation (the old "Level 1 choices" screen) \u2500\u2500\u2500
export const blankLevelDraft = level => ({
  next: level, fromCreation: true, step: 0, hpMode: "avg", rolled: null, subclass: "",
  asiMode: "asi", asiSplit: "2", a2: "", a1a: "", a1b: "", feat: "",
  style: "", order: "", language: "", expertise: [], mastery: [], options: [], cantrips: [], spells: [],
  query: "", showAll: false, open: null
});
// The character as it stands so far, plus what the class still asks you to choose.
// Returns null until class, species and background are picked.
export function choicePlan(d, app) {
  if (!d.class) return null;
  const tmp = normalize(buildCharacter(d, app), app.library);
  if (!d.lvl || d.lvl.forKey !== d.class + "|" + d.species + "|" + d.background + "|" + d.classSkills.join(",")) {
    const keep = d.lvl && d.lvl.forClass === d.class ? d.lvl : null;
    d.lvl = blankLevelDraft(tmp.level);
    if (keep) { d.lvl.subclass = keep.subclass; d.lvl.style = keep.style; d.lvl.options = keep.options; d.lvl.cantrips = keep.cantrips; d.lvl.spells = keep.spells; d.lvl.mastery = keep.mastery; d.lvl.order = keep.order || ""; d.lvl.language = keep.language || ""; }
    d.lvl.forClass = d.class;
    d.lvl.forKey = d.class + "|" + d.species + "|" + d.background + "|" + d.classSkills.join(",");
  }
  const lvl = d.lvl;
  // drop stale expertise picks (the skills they depend on may have changed)
  lvl.expertise = lvl.expertise.filter(id => (tmp.skillProf || []).includes(id));
  // a cantrip or spell the species, background or a feat now grants is not picked a second time
  const have = new Set((tmp.spellcasting?.spells || []).map(s => s.name));
  lvl.cantrips = lvl.cantrips.filter(n => !have.has(n)); lvl.spells = lvl.spells.filter(n => !have.has(n));
  const plan = levelUpPlan(app.library, tmp, tmp.level, lvl, { fromCreation: true });
  // Expertise needs the skills chosen later (Skills and Gear), so it is asked there; every other class choice comes right after Class.
  const expertise = plan.steps.find(x => x.id === "expertise") || null;
  const steps = plan.steps.filter(x => x.id !== "review" && x.id !== "expertise");
  lvl.step = Math.max(0, Math.min(lvl.step || 0, Math.max(0, steps.length - 1)));
  return { tmp, lvl, plan, steps, expertise, ok: steps.every(st => stepValidFor(tmp, lvl, st)), okAll: steps.every(st => stepValidFor(tmp, lvl, st)) && (!expertise || stepValidFor(tmp, lvl, expertise)) };
}

// Fill ONE class-choice step at random (the Randomize button on each step). Keeps picks already made for spell lists.
export function randomizeStep(app, tmp, lvl, st) {
  const L = app.library, C = app.campaign;
  const any = l => l[Math.floor(Math.random() * l.length)];
  const some = (l, n) => [...l].sort(() => Math.random() - 0.5).slice(0, n);
  if (st.id === "subclass") { const s = subclassesFor(L, tmp.class); if (s.length) lvl.subclass = any(s).name; }
  else if (st.id === "style") { const f = enabledFeats(L, C).filter(f => /^Fighting Style Feat/i.test(f.type || "") && !tmp.feats.includes(f.name)); if (f.length) lvl.style = any(f).name; }
  else if (st.id === "order") lvl.order = any(st.options).name;
  else if (st.id === "language") lvl.language = any(LANGUAGES);
  else if (st.id === "expertise") lvl.expertise = some(expertiseOptions(tmp), st.n).map(x => x.id);
  else if (st.id === "mastery") lvl.mastery = some(allWeapons(L, C).filter(w => masteryOk(tmp.class, w) && !(tmp.masteries || []).includes(w.name)), st.n).map(w => w.name);
  else if (st.id === "options") {
    const ok = st.group.options.filter(o => { const p = optionPrereq(o); return p.level <= lvl.next && !p.needs.length; });
    lvl.options = some(ok, st.n).map(o => o.name);
  } else if (st.id === "cantrips" || st.id === "spells") {
    const key = st.id === "cantrips" ? "cantrips" : "spells", other = st.id === "cantrips" ? lvl.spells : lvl.cantrips;
    const n = st.n == null ? 2 : st.n, have = lvl[key].slice(0, n);
    const list = spellsFor(L, C, tmp, { cantrips: st.id === "cantrips", maxLevel: st.maxLevel || 0, all: false }).filter(s => !have.includes(s.name) && !other.includes(s.name));
    lvl[key] = have.concat(some(list, n - have.length).map(s => s.name));
  }
}
// Fill every class choice at random (used by "make everything random").
export function randomClassChoices(d, app) {
  // An answer can change how many more picks a later step needs (Magician and Thaumaturge add a cantrip), so look again until nothing is open.
  for (let pass = 0; pass < 6; pass++) {
    const cp = choicePlan(d, app); if (!cp) return;
    const open = [...cp.steps, ...(cp.expertise ? [cp.expertise] : [])].filter(st => !stepValidFor(cp.tmp, cp.lvl, st));
    if (!open.length) return;
    for (const st of open) { if (pass === 0 && (st.id === "cantrips" || st.id === "spells")) cp.lvl[st.id] = []; randomizeStep(app, cp.tmp, cp.lvl, st); }
  }
}

// \u2500\u2500\u2500 Validation \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Returns { valid: bool, reasons: string[] } for a single chapter.
// Reasons are user-facing short sentences.

const choicesDone = (app, d, scope) =>
  draftChoices(app, d, scope).every(def => def.kind === "text" || isAnswered(def, d.picks));
// "Pick Size." / "Pick Size, Skill and 2 more." Names what is missing so the message says where to look.
function missingPicks(app, d, scope) {
  const miss = draftChoices(app, d, scope).filter(def => def.kind !== "text" && !isAnswered(def, d.picks)).map(def => String(def.label || "choice").replace(/\s+/g, " ").trim());
  if (!miss.length) return "";
  const shown = miss.slice(0, 2).join(", "), more = miss.length - 2;
  return `Pick ${shown}${more > 0 ? ` and ${more} more` : ""}.`;
}

export function validateChapter(chapterId, d, app) {
  const reasons = [];

  if (chapterId === "abilities") {
    const vals = Object.values(d.base);
    if (vals.some(v => v < 3 || v > 20)) reasons.push("Scores must be 3 to 20.");
    if (d.pointBuy && vals.some(v => !(v in PB_COST))) reasons.push("Point buy scores run from 8 to 15.");
    if (d.pointBuy && pbSpent(d) > PB_BUDGET) reasons.push(`Over budget: ${pbSpent(d)} of ${PB_BUDGET} points spent.`);
    if (!d.scoresSet) reasons.push("Choose how to set your ability scores.");
    if (!d.background) reasons.push("Choose a background first.");
    else {
      const bonusOk = !bgAbilities(app, d).length || d.bonusMode === "111" ||
        (!!d.plus2 && !!d.plus1 && d.plus1 !== d.plus2);
      if (!bonusOk) reasons.push("Choose your background increases.");
    }
  }

  if (chapterId === "class") {
    if (!d.class) reasons.push("Choose a class.");
  }

  if (chapterId === "classOpts") {
    if (!choicesDone(app, d, "class")) reasons.push("Choose your class tool.");
    const { from, n } = classSkillOptions(app, d);
    const avail = from.filter(id => !takenSkills(app, d).includes(id)).length;
    if (d.classSkills.length !== Math.min(n, avail)) reasons.push(`Choose ${Math.min(n, avail)} class skill${n > 1 ? "s" : ""}.`);
    // equipment
    if (!d.equipClass) reasons.push("Choose your class equipment.");
    if (!d.equipBg) reasons.push("Choose your background equipment.");
    const gc = gearChoices(app, d);
    if (gc.some(g => !g.fixed && !d.picks[g.id])) reasons.push("Finish the item picks in your gear.");
    if (d.class && walletLeftCp(app, d) < 0) reasons.push("Your shopping list costs more than your gold.");
    { const cp = d.class ? choicePlan(d, app) : null; if (cp && cp.expertise && !stepValidFor(cp.tmp, cp.lvl, cp.expertise)) reasons.push("Choose your expertise skills."); }
  }

  if (chapterId === "species") {
    if (!d.species) reasons.push("Choose a species.");
    if (d.species && !choicesDone(app, d, "species")) reasons.push(missingPicks(app, d, "species") || "Finish your species picks.");
  }

  if (chapterId === "background") {
    if (!d.background) reasons.push("Choose a background.");
    if (d.background) {
      if (!choicesDone(app, d, "bg")) reasons.push(missingPicks(app, d, "bg") || "Finish your background picks.");
    }
  }

  if (chapterId === "classChoices") {
    const cp = choicePlan(d, app);
    if (!cp) reasons.push("Choose a class first.");
    else if (!cp.ok) reasons.push("Finish every class choice.");
  }

  if (chapterId === "finish") {
    for (const ch of CHAPTERS) {
      if (ch.id === "finish") break;
      const r = validateChapter(ch.id, d, app);
      if (!r.valid) reasons.push(`${ch.short}: ${(r.reasons[0] || "unfinished").replace(/\.$/, "")}.`);
    }
    if (!cleanName(d.name)) reasons.push("Enter a name.");
  }

  return { valid: reasons.length === 0, reasons };
}

// Validate the entire draft across all chapters.
export function validateAll(d, app) {
  const results = {};
  let allValid = true;
  for (const ch of CHAPTERS) {
    results[ch.id] = validateChapter(ch.id, d, app);
    if (!results[ch.id].valid) allValid = false;
  }
  return { valid: allValid, chapters: results };
}

// \u2500\u2500\u2500 Unresolved decisions \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Returns a flat list of { chapter, label, reason } for anything
// that's missing across the whole draft. UI shows this as a checklist.
export function unresolvedDecisions(d, app) {
  const out = [];
  const push = (chapter, label, reason) => out.push({ chapter, label, reason });

  // Abilities: always "resolved" if in range
  // Class
  if (!d.class) push("class", "Class", "No class chosen");
  // Class options
  if (d.class) {
    const defs = draftChoices(app, d, "class");
    for (const def of defs) {
      if (def.kind !== "text" && !isAnswered(def, d.picks))
        push("classOpts", def.label, `Choose ${def.label}`);
    }
    const { from, n } = classSkillOptions(app, d);
    const avail = from.filter(id => !takenSkills(app, d).includes(id)).length;
    const need = Math.min(n, avail);
    if (d.classSkills.length < need)
      push("classOpts", "Class skills", `Choose ${need - d.classSkills.length} more skill${need - d.classSkills.length > 1 ? "s" : ""}`);
    if (!d.equipClass) push("classOpts", "Class gear", "Choose starting gear option");
    if (!d.equipBg) push("classOpts", "Background gear", "Choose starting gear option");
    gearChoices(app, d).forEach(g => {
      if (!g.fixed && !d.picks[g.id]) push("classOpts", g.label, "Choose this item");
    });
  }
  // Species
  if (!d.species) push("species", "Species", "No species chosen");
  else {
    for (const def of draftChoices(app, d, "species")) {
      if (def.kind !== "text" && !isAnswered(def, d.picks))
        push("species", def.label, `Choose ${def.label}`);
    }
  }
  // Background
  if (!d.background) push("background", "Background", "No background chosen");
  else {
    const bonusOk = !bgAbilities(app, d).length || d.bonusMode === "111" ||
      (!!d.plus2 && !!d.plus1 && d.plus1 !== d.plus2);
    if (!bonusOk) push("abilities", "Ability bonuses", "Assign your +2 and +1");
    for (const def of draftChoices(app, d, "bg")) {
      if (def.kind !== "text" && !isAnswered(def, d.picks))
        push("background", def.label, `Choose ${def.label}`);
    }
  }
  // Name
  if (d.class) {
    const cp = choicePlan(d, app);
    if (cp && !cp.ok) push("classChoices", "Class choices", "Make each class choice");
    if (cp && cp.expertise && !stepValidFor(cp.tmp, cp.lvl, cp.expertise)) push("classOpts", "Expertise", "Choose your expertise skills");
  }
  if (!cleanName(d.name)) push("finish", "Name", "Enter a name");
  if (!d.scoresSet) push("abilities", "Ability scores", "Choose how to set your scores");

  return out;
}

// \u2500\u2500\u2500 Dependency invalidation \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// When a major choice changes, downstream picks that are no longer
// valid must be pruned. This function mutates the draft and returns
// a list of { id, label, oldValue } for what was removed, so the
// UI can show "X was removed because Y changed".

export function applyPick(d, app, pickId, value) {
  const removed = [];

  // Set the new value
  const oldVal = d.picks[pickId];
  if (value == null || (Array.isArray(value) && !value.length)) {
    delete d.picks[pickId];
  } else {
    d.picks[pickId] = value;
  }

  // Clear child picks (e.g. a feat's sub-choices when the feat changes)
  const prefix = pickId + ">";
  for (const k of Object.keys(d.picks)) {
    if (k.startsWith(prefix)) {
      removed.push({ id: k, label: k, oldValue: d.picks[k] });
      delete d.picks[k];
    }
  }

  // Re-check all remaining picks: if an option set has changed, prune
  // picks whose values are no longer in the options.
  const allDefs = [
    ...draftChoices(app, d, "species"),
    ...draftChoices(app, d, "bg"),
    ...draftChoices(app, d, "class"),
  ];
  for (const k of Object.keys(d.picks)) {
    const def = allDefs.find(x => x.id === k);
    if (!def) {
      // Orphan pick from a scope that no longer applies
      if (/^(sp|bg):/.test(k)) {
        removed.push({ id: k, label: k, oldValue: d.picks[k] });
        delete d.picks[k];
      }
      continue;
    }
    if (def.kind === "text") continue;
    const validSet = new Set(optionsFor(def, app, d).map(o => o.v));
    const cur = [].concat(d.picks[k]);
    const kept = cur.filter(v => validSet.has(v));
    if (kept.length < cur.length) {
      const dropped = cur.filter(v => !validSet.has(v));
      removed.push({ id: k, label: def.label, oldValue: dropped });
    }
    if (!kept.length) delete d.picks[k];
    else d.picks[k] = def.n > 1 ? kept : kept[0];
  }

  // Class skills may reference skills now taken by species/bg
  const taken = takenSkills(app, d);
  const prunedSkills = d.classSkills.filter(sk => taken.includes(sk));
  if (prunedSkills.length) {
    removed.push({ id: "classSkills", label: "Class skills", oldValue: prunedSkills });
    d.classSkills = d.classSkills.filter(sk => !taken.includes(sk));
  }

  return removed;
}

// High-level mutators for major picks. Each clears the right scope
// and returns the invalidation list.
export function pickSpecies(d, app, name) {
  const old = d.species;
  if (old === name) return [];
  d.species = name;
  // clear species-scope picks
  for (const k of Object.keys(d.picks)) {
    if (k.startsWith("sp:")) delete d.picks[k];
  }
  // re-validate bg picks (duplicate-skill replacements may change)
  return applyPick(d, app, "_species_change", null);
}

export function pickClass(d, app, name) {
  if (d.class === name) return [];
  d.class = name;
  d.classSkills = [];
  d.subclass = "";
  d.equipClass = "A";
  for (const k of Object.keys(d.picks)) {
    if (k.startsWith("cls:") || k.startsWith("gear:class")) delete d.picks[k];
  }
  return [];
}

export function pickBackground(d, app, name) {
  if (d.background === name) return [];
  d.background = name;
  d.plus2 = "";
  d.plus1 = "";
  d.equipBg = "A";
  for (const k of Object.keys(d.picks)) {
    if (k.startsWith("bg:") || k.startsWith("gear:bg")) delete d.picks[k];
  }
  // class skills may be affected by new bg skills
  d.classSkills = d.classSkills.filter(sk => !takenSkills(app, d).includes(sk));
  return [];
}

// \u2500\u2500\u2500 Locked dice rolls \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Roll once, store the result. The draft keeps this so a refresh
// doesn't silently reroll.
export const PB_BUDGET = 27;
export const PB_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const pbSpent = d => ABILITIES.reduce((n, a) => n + (PB_COST[d.base[a]] ?? 0), 0);
export function startPointBuy(d) { d.base = { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }; d.rolls = null; d.pointBuy = true; d.scoresSet = true; }
export function pointBuyStep(d, a, dir) {
  const v = d.base[a], n = v + dir;
  if (!(n in PB_COST) || !d.pointBuy) return false;
  if (dir > 0 && pbSpent(d) - PB_COST[v] + PB_COST[n] > PB_BUDGET) return false;
  d.base[a] = n; d.scoresSet = true; return true;
}
export function startRolling(d) {
  d.rolls = {}; d.pointBuy = false; d.scoresSet = false;
  d.base = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
}
export function rollOne(d, a) {
  if (!d.rolls || d.rolls[a] != null) return null;
  const v = roll4d6DropLowest();
  d.rolls[a] = v; d.base[a] = v;
  if (ABILITIES.every(ab => d.rolls[ab] != null)) d.scoresSet = true;
  return v;
}
export function swapRolled(d, a, b) {
  if (!d.rolls && d.scoresSet && !d.pointBuy) { [d.base[a], d.base[b]] = [d.base[b], d.base[a]]; return true; }
  if (!d.rolls || d.rolls[a] == null || d.rolls[b] == null) return false;
  [d.rolls[a], d.rolls[b]] = [d.rolls[b], d.rolls[a]];
  [d.base[a], d.base[b]] = [d.base[b], d.base[a]];
  return true;
}
export function rolledCount(d) { return d.rolls ? ABILITIES.filter(a => d.rolls[a] != null).length : 0; }

export function applyStandardArray(d, app) {
  const cls = findByName(app.library.classes, d.class);
  // The book's Standard Array by Class table wins; the generic spread is only the fallback for homebrew classes.
  const sug = suggestedArray(app, d.class);
  d.base = sug ? { ...sug } : standardArray(primaryAbility(cls?.primary));
  d.rolls = null; d.pointBuy = false; d.scoresSet = true;
}

// \u2500\u2500\u2500 Auto-equip (from create.js, now shared) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
export function autoEquip(char) {
  const eq = char.equipment = char.equipment || {};
  const inv = char.inventory || [];
  const free = slot => !eq[slot];
  const put = (slot, it) => { if (free(slot) && fitsOk(it, slot, char)) { eq[slot] = it.id; return true; } return false; };
  inv.filter(i => wearKind(i) === "armor" && i.armor).slice(0, 1).forEach(i => put("armor", i));
  const avg = i => { const m = /(\d+)d(\d+)/.exec(i.weapon?.dice || ""); return m ? +m[1] * (+m[2] + 1) / 2 : 0; };
  const melee = inv.filter(i => i.weapon && i.weapon.kind !== "Ranged").sort((a, b) => avg(b) - avg(a));
  const ranged = inv.filter(i => i.weapon && i.weapon.kind === "Ranged");
  const shield = inv.find(i => wearKind(i) === "shield");
  const main = (shield ? melee.find(i => !/two-handed/i.test(i.weapon.props || "")) : null) || melee[0];
  if (main) put("main", main);
  if (shield) put("off", shield);
  if (ranged[0]) put("ranged", ranged[0]);
  return char;
}

// \u2500\u2500\u2500 Build final character from draft \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// This is the same logic as buildCharacterFromDraft in create.js,
// extracted so all modes share one build path.
export function buildCharacter(d, app) {
  const { library: L, campaign: C } = app;
  const cls = findByName(L.classes, d.class);
  const sp = findByName(L.species, d.species);
  const level = Math.min(20, Math.max(1, Number(C.startingLevel) || 1));
  const abilities = finalAbilities(app, d);
  const conMod = abilityMod(abilities.con);
  const hd = cls ? cls.hd : 8;
  const maxHp = Math.max(1, hd + conMod) + (level - 1) * hpAverageGain(hd, conMod);
  const saves = cls ? parseList(cls.saves).map(l =>
    ({ Strength: "str", Dexterity: "dex", Constitution: "con", Intelligence: "int", Wisdom: "wis", Charisma: "cha" }[l])
  ).filter(Boolean) : [];
  const bg = findByName(L.backgrounds, d.background);
  const tool = backgroundToolChoice(bg);
  const feats = backgroundFeatNames(bg);
  const bgFeat = feats.length > 1 ? d.picks["bg:feat"] : feats[0];

  const char = {
    schema: 2, id: newId(), name: cleanName(d.name).slice(0, 60), species: d.species, class: d.class,
    subclass: d.subclass || "", level, background: d.background,
    abilities, saveProf: saves,
    skillProf: [...new Set([...bgSkills(app, d), ...d.classSkills])], skillExpertise: [],
    profsText: cls ? [cls.armorProf, cls.weaponProf,
      toolSplit(cls.toolProf).fixed, tool?.fixed].filter(Boolean).join(". ") : "",
    languages: "Common", feats: bgFeat ? [bgFeat] : [],
    hp: { max: maxHp, cur: maxHp, temp: 0, base: hd + (level - 1) * hpAverageGain(hd, 0), adjust: 0 },
    ac: { base: 10, bonus: 0, shield: false, dexCap: null, armorName: "", override: null },
    speed: sp ? speciesSpeed(sp.traits) : 30, initBonus: 0, size: sp ? speciesSize(sp.traits) : "",
    hitDice: { total: level, spent: 0, die: hd },
    deathSaves: { success: 0, fail: 0 }, conditions: [], exhaustion: 0, concentration: null,
    spellcasting: { slotsUsed: Array(10).fill(0), spells: [] },
    resources: [], weapons: [], inventory: [], equipment: {},
    coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    classFeatureNotes: "", notes: "",
    alignment: d.alignment || "", phys: physOf(d), physAsked: true, appearance: (d.appearance || "").trim(), backstory: (d.backstory || "").trim(),
  };
  if (tool?.options && d.picks["bg:tool"]) char.profsText = [char.profsText, d.picks["bg:tool"]].filter(Boolean).join(". ");

  // Species/background/feat choices + granted spells
  const defs = [...draftChoices(app, d, "species"), ...draftChoices(app, d, "bg"), ...draftChoices(app, d, "class")]
    .filter(x => x.id !== "bg:tool");
  const featTexts = [...char.feats, ...defs.filter(x => x.kind === "feat").flatMap(x => [].concat(d.picks[x.id] || []))]
    .map(f => [L.feats.find(x => x.name === f.replace(/\s*\(.*$/, ""))?.text || "", f]);
  applyChoices(char, defs, d.picks, L, [[speciesBaseText(sp, L, C), d.species], ...featTexts]);
  // Starting gear
  const W = allWeapons(L, C), I = allItems(L, C);
  for (const [which, key] of [["class", d.equipClass], ["bg", d.equipBg]]) {
    const opt = equipOptions(app, which, d).find(o => o.key === key);
    if (!opt) continue;
    const picks = gearChoices(app, d).filter(g => g.which === which);
    opt.items.forEach((line0, i) => {
      const g = picks.find(x => x.index === i);
      const line = g ? { ...line0, name: g.fixed || d.picks[g.id] || line0.name } : line0;
      const r = resolveItem(line, W, I);
      const it = makeItem(r.name, { weapons: W, items: I }, newId);
      it.qty = r.qty; if (r.note) it.notes = r.note;
      const same = char.inventory.find(x => x.name === it.name && !x.weapon === !it.weapon && !it.notes);
      if (same) same.qty += it.qty; else char.inventory.push(it);
    });
    char.coins.gp += Math.floor(opt.gp);
    char.coins.sp += Math.round((opt.gp % 1) * 10);
  }
  // Gear bought in the creation shop comes out of the gold from the equipment options
  for (const x of cartRows(app, d)) {
    const paid = pay(char.coins, priceCp(app, d, x.row) * x.qty); if (!paid) continue;
    char.coins = paid;
    const it = makeItem(x.name, { weapons: W, items: I }, newId); it.qty = x.qty;
    const same = char.inventory.find(i => i.name === it.name && !i.weapon === !it.weapon && !it.notes);
    if (same) same.qty += it.qty; else char.inventory.push(it);
  }
  syncLineageSpells(char, L, C);
  autoEquip(char);
  if (char.inventory.some(i => i.armor && char.equipment.armor === i.id))
    char.ac.armorName = char.inventory.find(i => i.id === char.equipment.armor).name;
  if (restAutoGains(L, char, findFeat).includes("Heroic Inspiration")) char.inspiration = true;
  return char;
}

// \u2500\u2500\u2500 Creation shop \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Gold from the chosen equipment options can be spent on gear the character is trained to use. Training comes from the
// class (armor, weapons, tools) and the background tool. Adventuring gear has no training, so all of it is listed.
const normTool = s => String(s || "").replace(/[\u2018\u2019]/g, "'").trim().toLowerCase();

export function trainingFor(app, d) {
  const L = app.library, cls = findByName(L.classes, d.class), bg = findByName(L.backgrounds, d.background);
  const { profs, rest } = parseProfs([cls?.armorProf, cls?.weaponProf].filter(Boolean).join(". "));
  const tools = new Set(), addList = list => String(list || "").split(/,/).map(normTool).filter(Boolean).forEach(t => tools.add(t));
  if (cls) addList(toolSplit(cls.toolProf).fixed);
  if (d.class) for (const def of draftChoices(app, d, "class")) if (def.kind === "tool") [].concat(d.picks[def.id] || []).forEach(t => tools.add(normTool(t)));
  const bt = bg ? backgroundToolChoice(bg) : null;
  if (bt && bt.fixed) addList([].concat(bt.fixed)[0]); else if (d.picks["bg:tool"]) tools.add(normTool(d.picks["bg:tool"]));
  const order = d.lvl && d.lvl.forClass === d.class ? d.lvl.order : ""; // Warden and Protector add training that shows up in the shop
  if (order === "Warden" || order === "Protector") { profs.weapons.push("martial"); profs.armor.push(order === "Warden" ? "medium" : "heavy"); }
  return { armor: new Set(profs.armor), weapons: new Set(profs.weapons), martialFinesseLight: /martial weapons that have[^.]*finesse or light/i.test(rest), tools };
}
export function trainingSummary(t) {
  const names = { light: "Light armor", medium: "Medium armor", heavy: "Heavy armor", shield: "Shields", simple: "Simple weapons", martial: "Martial weapons" };
  return [...[...t.armor].map(k => names[k]), ...[...t.weapons].map(k => names[k]), ...(t.martialFinesseLight ? ["Martial weapons with Finesse or Light"] : []),
    ...[...t.tools].map(x => x.replace(/(^|\s)(\w)/g, (m, sp, ch) => sp + ch.toUpperCase()))].filter(Boolean).join(", ") || "no armor or weapons";
}
export function weaponTrained(w, t) {
  if (w.cat === "Simple") return t.weapons.has("simple");
  if (w.cat === "Martial") return t.weapons.has("martial") || (t.martialFinesseLight && /finesse|light/i.test(w.props || ""));
  return false;
}
const armorSub = n => { const a = ARMOR[n]; return a ? `${a.cat} armor \u00b7 AC ${a.base}${a.dexCap == null ? " + Dex" : a.dexCap ? ` + Dex (max ${a.dexCap})` : ""}${a.str ? ` \u00b7 Str ${a.str}` : ""}` : ""; };

// Training of an existing character (the shop on the sheet): the armor and weapon boxes plus the tools named in the training line.
export function trainingFromChar(c) {
  const p = c.profs || { armor: [], weapons: [] }, text = String(c.profsText || "");
  const tools = new Set(ALL_TOOLS.filter(t => normTool(text).includes(normTool(t))).map(normTool));
  return { armor: new Set(p.armor || []), weapons: new Set(p.weapons || []), martialFinesseLight: /martial weapons that have[^.]*finesse or light/i.test(text), tools };
}
const toolNameSet = () => new Set(ALL_TOOLS.map(normTool));
// The shop group of a row: Weapons | Armor | Tools | Gear | Magic.
export function rowGroup(row) {
  if (row.magic || row.cat === "Magic & potions") return "Magic";
  if (row.cat === "Weapons" || row.cat === "Armor") return row.cat;
  return toolNameSet().has(normTool(row.name)) ? "Tools" : "Gear";
}
// Is this row something the trained character may use? Adventuring gear and magic items have no training, so they pass.
export function isTrained(app, t, row) {
  const g = rowGroup(row);
  if (g === "Weapons") { const w = allWeapons(app.library, app.campaign).find(x => x.name === row.name); return !!w && weaponTrained(w, t); }
  if (g === "Armor") return row.name === "Shield" ? t.armor.has("shield") : t.armor.has(String(ARMOR[row.name]?.cat || "").toLowerCase());
  if (g === "Tools") return t.tools.has(normTool(row.name));
  return true;
}

// Everything the player can buy right now: [{ name, gp, group: Weapons | Armor | Tools | Gear, sub }]
export function creationStock(app, d) {
  if (!d.class) return [];
  const L = app.library, C = app.campaign, t = trainingFor(app, d), out = [];
  for (const r of shopStock(L, C, allWeapons(L, C), allItems(L, C), Object.keys(ARMOR).filter(a => a !== "Clothing"))) {
    const g = rowGroup(r); if (g === "Magic" || !isTrained(app, t, r)) continue;
    out.push({ ...r, group: g, sub: g === "Armor" ? (r.name === "Shield" ? "Shield \u00b7 +2 AC" : armorSub(r.name)) : r.sub });
  }
  return out;
}
export function priceCp(app, d, row) {
  const bg = findByName(app.library.backgrounds, d.background);
  const crafter = bg && backgroundFeatNames(bg).some(f => /^Crafter\b/.test(f));
  return Math.round((crafter && !row.magic ? Math.round(row.gp * 80) / 100 : row.gp) * 100);
}
export function startCp(app, d) {
  let gp = 0;
  for (const [which, key] of [["class", d.equipClass], ["bg", d.equipBg]]) { const o = equipOptions(app, which, d).find(x => x.key === key); if (o) gp += o.gp; }
  return Math.round(gp * 100);
}
export function cartRows(app, d) {
  const by = new Map(creationStock(app, d).map(r => [r.name, r]));
  return (d.cart || []).map(c => ({ ...c, row: by.get(c.name) })).filter(x => x.row);
}
export const cartCp = (app, d) => cartRows(app, d).reduce((t, x) => t + priceCp(app, d, x.row) * x.qty, 0);
export const walletLeftCp = (app, d) => startCp(app, d) - cartCp(app, d);
export function cartAdd(app, d, name) {
  const row = creationStock(app, d).find(r => r.name === name); if (!row) return false;
  if (priceCp(app, d, row) > walletLeftCp(app, d)) return false;
  const e = (d.cart = d.cart || []).find(c => c.name === name);
  if (e) { if (e.qty >= 99) return false; e.qty++; } else d.cart.push({ name, qty: 1 });
  return true;
}
export function cartRemove(d, name) {
  const i = (d.cart || []).findIndex(c => c.name === name); if (i < 0) return false;
  if (--d.cart[i].qty <= 0) d.cart.splice(i, 1);
  return true;
}
// After the class, background or equipment option changes: drop anything no longer sold or trained, then trim from the end until it fits the gold.
export function pruneCart(app, d) {
  d.cart = d.cart || [];
  const count = () => d.cart.reduce((t, c) => t + c.qty, 0), before = count();
  const sold = new Set(creationStock(app, d).map(r => r.name));
  d.cart = d.cart.filter(c => sold.has(c.name));
  while (d.cart.length && walletLeftCp(app, d) < 0) { const last = d.cart[d.cart.length - 1]; if (--last.qty <= 0) d.cart.pop(); }
  return before - count();
}

// \u2500\u2500\u2500 Random generation \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// Fills the entire draft randomly with optional constraints.
// constraints: { class?, species?, background? } - pin any of these.
export function generateRandom(d, app, constraints = {}) {
  const L = app.library, C = app.campaign;
  const any = list => list[Math.floor(Math.random() * list.length)];

  // Pin or pick
  d.species = constraints.species || any(enabledSpecies(L, C)).name;
  for (const k of Object.keys(d.picks)) { if (k.startsWith("sp:")) delete d.picks[k]; }

  d.class = constraints.class || any(enabledClasses(L, C)).name;
  d.classSkills = [];
  d.subclass = "";
  d.equipClass = "A";
  for (const k of Object.keys(d.picks)) { if (k.startsWith("cls:") || k.startsWith("gear:class")) delete d.picks[k]; }

  d.background = constraints.background || any(enabledBackgrounds(L, C)).name;
  d.plus2 = ""; d.plus1 = ""; d.equipBg = "A";
  for (const k of Object.keys(d.picks)) { if (k.startsWith("bg:") || k.startsWith("gear:bg")) delete d.picks[k]; }

  // Ability scores: use suggested array if available, else standard
  const sug = suggestedArray(app, d.class);
  if (sug) d.base = { ...sug };
  else {
    const cls = findByName(L.classes, d.class);
    d.base = standardArray(primaryAbility(cls?.primary));
  }
  d.rolls = null; d.scoresSet = true; d.cart = [];

  // Background bonuses
  const bgAb = bgAbilities(app, d);
  if (bgAb.length) {
    d.bonusMode = "21";
    const cls = findByName(L.classes, d.class);
    const pri = primaryAbility(cls?.primary);
    if (bgAb.includes(pri)) { d.plus2 = pri; d.plus1 = bgAb.find(a => a !== pri) || ""; }
    else { d.plus2 = bgAb[0]; d.plus1 = bgAb[1] || ""; }
  }

  // Species/bg/class choices (repeat for dependent choices)
  for (let i = 0; i < 4; i++) {
    randomize(draftChoices(app, d, "species"), app, d);
    randomize(draftChoices(app, d, "bg"), app, d);
    randomize(draftChoices(app, d, "class"), app, d);
  }

  // Class skills
  const taken = takenSkills(app, d);
  const { from, n } = classSkillOptions(app, d);
  const pool = from.filter(id => !taken.includes(id)).sort(() => Math.random() - 0.5);
  d.classSkills = pool.slice(0, n);

  // Equipment: random gear picks
  for (const g of gearChoices(app, d)) {
    if (!g.fixed && g.options?.length && !d.picks[g.id]) {
      d.picks[g.id] = g.options[Math.floor(Math.random() * g.options.length)];
    }
  }

  d.lvl = null;
  randomClassChoices(d, app);
  d.mode = "generate";
  return d;
}
