// Build Planner core (pure, no DOM): a plan is the choices a character intends to make at future levels.
// c.plan = { levels: { "5": {subclass, feat, ...} }, from? }. Sparse: only what the player planned.
// Validation reuses the level-up code (levelUpPlan, stepValidFor, featEligible, commitLevel); no second rules engine.
import { levelUpPlan, stepValidFor, featEligible, expertiseOptions, masteryOk, optionPrereq, spellsFor } from "./progression.js";
import { enabledFeats, findFeat, subclassesFor, allWeapons } from "./data.js";
import { commitLevel } from "./levelcommit.js";
import { ASI_FEAT, featAbilityIncrease } from "./featfx.js";
import { ABILITIES } from "./rules.js";

export const MAX_LEVEL = 20;
const TEXT = ["subclass", "feat", "featAb", "style", "order", "language"];
const LISTS = ["expertise", "mastery", "options", "cantrips", "spells"];
export const PLAN_FIELDS = [...TEXT, "asiMode", "asiSplit", "a2", "a1a", "a1b", "gapMode", ...LISTS];
// which draft fields belong to which level-up step (clearing a step clears these)
export const STEP_FIELDS = {
  subclass: ["subclass"], asi: ["feat", "featAb", "asiMode", "asiSplit", "a2", "a1a", "a1b"], subgap: ["gapMode", "feat", "featAb"],
  style: ["style"], order: ["order"], language: ["language"], expertise: ["expertise"], mastery: ["mastery"],
  options: ["options"], cantrips: ["cantrips"], spells: ["spells"]
};
const PLANNABLE = Object.keys(STEP_FIELDS);

const str = (v, n = 80) => typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, "").trim().slice(0, n) : "";
const list = v => (Array.isArray(v) ? v : []).map(x => str(x)).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 24);
const ab = v => ABILITIES.includes(v) ? v : "";

export function cleanLevel(raw) {
  if (!raw || typeof raw !== "object") return null;
  const o = {};
  for (const k of TEXT) { const s = str(raw[k]); if (s) o[k] = s; }
  if (raw.asiMode === "asi" || raw.asiMode === "feat") o.asiMode = raw.asiMode;
  if (raw.asiSplit === "1" || raw.asiSplit === "2") o.asiSplit = raw.asiSplit;
  if (raw.gapMode === "dm" || raw.gapMode === "feat") o.gapMode = raw.gapMode;
  for (const k of ["a2", "a1a", "a1b"]) { const a = ab(raw[k]); if (a) o[k] = a; }
  if (o.featAb && !ab(o.featAb)) delete o.featAb;
  for (const k of LISTS) { const l = list(raw[k]); if (l.length) o[k] = l; }
  return Object.keys(o).length ? o : null;
}
export function cleanPlan(raw) {
  const out = { levels: {} };
  const src = raw && typeof raw === "object" && raw.levels && typeof raw.levels === "object" ? raw.levels : {};
  for (const k of Object.keys(src)) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 2 || n > MAX_LEVEL) continue;
    const l = cleanLevel(src[k]); if (l) out.levels[String(n)] = l;
  }
  const f = raw && str(raw.from, 40); if (f) out.from = f;
  return out;
}
export const planEmpty = p => !p || !p.levels || !Object.keys(p.levels).length;
export const plannedLevels = p => Object.keys((p && p.levels) || {}).map(Number).sort((a, b) => a - b);

// proposed = in the plan, above the character's level; confirmed = at or below it (it has a level log entry)
export const stateOf = (c, lv) => lv <= c.level ? "confirmed" : "proposed";
// drop entries for levels the character has reached (they are applied)
export function trim(c, plan) {
  const out = { levels: {} }; if (plan && plan.from) out.from = plan.from;
  for (const k of Object.keys((plan && plan.levels) || {})) if (+k > c.level) out.levels[k] = plan.levels[k];
  return out;
}
export function setLevel(plan, lv, fields) {
  const p = cleanPlan(plan); const l = cleanLevel({ ...(p.levels[lv] || {}), ...fields });
  if (l) p.levels[String(lv)] = l; else delete p.levels[String(lv)];
  return p;
}
export function clearStep(plan, lv, stepId) {
  const p = cleanPlan(plan), l = { ...(p.levels[lv] || {}) };
  for (const f of STEP_FIELDS[stepId] || []) delete l[f];
  if (Object.keys(l).length) p.levels[String(lv)] = l; else delete p.levels[String(lv)];
  return p;
}

// the level-up draft a plan entry stands for (same shape as newLevelDraft)
export function draftFor(level, entry) {
  const e = entry || {};
  return {
    next: level, fromCreation: false, step: 0, hpMode: "avg", rolled: null, subclass: "",
    asiMode: "asi", asiSplit: "2", a2: "", a1a: "", a1b: "", feat: "", featAb: "", featNeedsAb: false, fxOpen: false, gapMode: "",
    style: "", order: "", language: "", expertise: [], mastery: [], options: [], cantrips: [], spells: [],
    ...JSON.parse(JSON.stringify(e))
  };
}

const clone = c => JSON.parse(JSON.stringify(c));
const featOf = (env, name) => findFeat(enabledFeats(env.library, env.campaign || {}), name) || findFeat(env.library.feats || [], name);
const mkEnv = (env, steps) => ({ library: env.library, campaign: env.campaign || {}, steps, now: env.now || "", featDef: n => featOf(env, n) });

// A feat that raises an ability: settle which one, the way the level-up screen does.
export function settleFeat(d, ch, env) {
  if (!d.feat || d.feat === ASI_FEAT) return d;
  const f = featOf(env, d.feat), inc = f && featAbilityIncrease(f, ch);
  if (!inc) return d;
  const open = inc.options.filter(a => ch.abilities[a] < inc.cap);
  if (!d.featAb || !open.includes(d.featAb)) { d.featAb = ""; if (open.length === 1) d.featAb = open[0]; else if (open.length > 1) d.featNeedsAb = true; }
  return d;
}

// Take one level on a projected character: planned levels use their steps, unplanned ones only advance (level and average HP).
function advance(ch, plan, L, env, errors) {
  const entry = (plan.levels || {})[L];
  const d = settleFeat(draftFor(L, entry), ch, env);
  try {
    const steps = entry ? levelUpPlan(env.library, ch, L, d, {}).steps : [];
    commitLevel(ch, d, mkEnv(env, steps));
  } catch (e) { errors.push({ level: L, why: String(e && e.message || e) }); ch.level = L; }
}
// The character after taking the planned choices through `level`.
export function projectTo(c, plan, level, env) {
  const ch = clone(c); const errors = [];
  for (let L = ch.level + 1; L <= Math.min(level, MAX_LEVEL); L++) advance(ch, plan, L, env, errors);
  return { char: ch, errors };
}

export const stepSet = (id, d) => {
  switch (id) {
    case "subclass": return !!d.subclass;
    case "asi": return !!d.feat;
    case "subgap": return !!d.gapMode;
    case "style": return !!d.style;
    case "order": return !!d.order;
    case "language": return !!d.language;
    default: return (d[id] || []).length > 0;
  }
};
// Is what was planned for this step something the rules allow right now? Returns "" or a reason.
function problem(step, d, ch, env) {
  const L = env.library, C = env.campaign || {};
  switch (step.id) {
    case "subclass": return subclassesFor(L, ch.class).some(s => s.name === d.subclass) ? "" : "Not an enabled subclass";
    case "asi": case "subgap": {
      if (step.id === "subgap" && d.gapMode === "dm") return "";
      if (step.id === "asi" && d.feat === ASI_FEAT) {
        if (d.asiSplit === "2") return d.a2 && ch.abilities[d.a2] < 20 ? "" : "Ability at 20 or not picked";
        return d.a1a && d.a1b && d.a1a !== d.a1b ? "" : "Pick two different abilities";
      }
      const f = enabledFeats(L, C).find(x => x.name === d.feat);
      if (!f) return "Feat not enabled";
      if (!/^General|^Epic|^Origin/i.test(f.type || "")) return "Not a general feat";
      if ((ch.feats || []).includes(f.name) && !/Repeatable/i.test(f.text || "")) return "Already taken";
      const e = featEligible(f, ch, step.id === "asi" ? d.next : d.next);
      return e.ok ? "" : e.why || "Prerequisite not met";
    }
    case "style": {
      const f = enabledFeats(L, C).find(x => x.name === d.style);
      return f && /^Fighting Style Feat/i.test(f.type || "") && !(ch.feats || []).includes(f.name) ? "" : "Not an available style";
    }
    case "order": return (step.options || []).some(o => o.name === d.order) ? "" : "Not an option";
    case "language": return "";
    case "expertise": { const ok = new Set(expertiseOptions(ch).map(x => x.id)); return d.expertise.every(x => ok.has(x)) ? "" : "Skill not available"; }
    case "mastery": {
      const ok = new Set(allWeapons(L, C).filter(w => masteryOk(ch.class, w) && !(ch.masteries || []).includes(w.name)).map(w => w.name));
      return d.mastery.every(x => ok.has(x)) ? "" : "Weapon not available";
    }
    case "options": {
      const ok = new Map(step.group.options.map(o => [o.name, o]));
      for (const n of d.options) { const o = ok.get(n); if (!o) return "Not an option"; const p = optionPrereq(o); if (p.level > d.next) return `Needs level ${p.level}`; }
      return "";
    }
    case "cantrips": case "spells": {
      const have = new Set(((ch.spellcasting && ch.spellcasting.spells) || []).map(s => s.name));
      const pool = new Set(spellsFor(L, C, ch, { cantrips: step.id === "cantrips", maxLevel: step.maxLevel || 0, all: false }).map(s => s.name));
      return (step.id === "cantrips" ? d.cantrips : d.spells).every(n => pool.has(n) && !have.has(n)) ? "" : "Spell not available";
    }
  }
  return "";
}

// One planned level checked against the character as it would stand after the levels before it.
// status per step: ok | open (nothing planned) | partial (planned but incomplete) | invalid (rules refuse it).
export function checkLevel(plan, c, level, env) {
  const base = projectTo(c, plan, level - 1, env);
  const r = checkAt(plan, base.char, level, env, c.level);
  r.errors = base.errors;
  return r;
}
// Every level above the character's, checked in one pass (each level is projected once).
export function checkLevels(plan, c, env) {
  const out = [], ch = clone(c), errors = [];
  for (let L = c.level + 1; L <= MAX_LEVEL; L++) {
    const r = checkAt(plan, ch, L, env, c.level); out.push(r);
    advance(ch, plan, L, env, errors);
  }
  return out;
}
function checkAt(plan, ch, level, env, realLevel) {
  const entry = (plan.levels || {})[level];
  const d = settleFeat(draftFor(level, entry), ch, env);
  const info = levelUpPlan(env.library, ch, level, d, {});
  const out = [];
  for (const s of info.steps) {
    if (!PLANNABLE.includes(s.id)) continue;
    if (s.id === "subclass" && level !== Math.max(3, realLevel + 1)) continue; // later levels depend on it instead
    const optional = s.id === "spells" && !s.n; // spells are required up to the level's count (none when the table is open)
    let status, why = "";
    if (!stepSet(s.id, d)) status = "open";
    else {
      why = problem(s, d, ch, env);
      status = why ? "invalid" : stepValidFor(ch, d, s) ? "ok" : "partial";
      if (s.id === "spells" && s.n && !why) { const n = d.spells.length; if (n > s.n) { status = "invalid"; why = "Too many spells"; } else if (n < s.n) status = "partial"; }
    }
    out.push({ id: s.id, label: s.label, status, why, optional });
  }
  const subs = subclassesFor(env.library, ch.class);
  const depends = !!(subs.length && !ch.subclass && !d.subclass && level > 3);
  const blocking = out.filter(s => !s.optional);
  return {
    level, planned: !!entry, steps: out, depends,
    invalid: out.filter(s => s.status === "invalid").length,
    complete: !!entry && blocking.length > 0 && blocking.every(s => s.status === "ok") && !depends,
    errors: []
  };
}
export function checkBuild(plan, c, env) {
  const levels = plannedLevels(plan).filter(l => l > c.level).map(l => checkLevel(plan, c, l, env));
  return { levels, invalid: levels.reduce((n, l) => n + l.invalid, 0), complete: levels.filter(l => l.complete).length };
}
// Keep only what the rules allow now; returns the cleaned plan and what was dropped.
export function keepValid(plan, c, env) {
  let p = cleanPlan(plan); const dropped = [];
  for (const l of plannedLevels(p)) {
    if (l <= c.level) { delete p.levels[l]; dropped.push({ level: l, step: "level", why: "Already reached" }); continue; }
    const r = checkLevel(p, c, l, env);
    for (const s of r.steps) if (s.status === "invalid") { p = clearStep(p, l, s.id); dropped.push({ level: l, step: s.id, why: s.why }); }
  }
  return { plan: p, dropped };
}

// What a real level-up starts from when the character has a plan for this level.
// draft = the plan's valid choices (invalid ones dropped and listed); landing = first step still to do.
export function levelPrefill(plan, c, level, env) {
  const entry = (plan.levels || {})[level];
  if (!entry) return null;
  const r = checkLevel(plan, c, level, env);
  const e = { ...entry }, dropped = [];
  for (const s of r.steps) if (s.status === "invalid") { for (const f of STEP_FIELDS[s.id] || []) delete e[f]; dropped.push({ step: s.id, label: s.label, why: s.why }); }
  const d = settleFeat(draftFor(level, e), c, env);
  const ids = r.steps.filter(s => s.status === "ok" || s.status === "partial").map(s => s.id);
  const open = r.steps.find(s => !s.optional && s.status !== "ok");
  return { draft: d, entry: e, ids, dropped, total: r.steps.length, firstOpen: open ? open.id : null, complete: r.complete && !dropped.length };
}
