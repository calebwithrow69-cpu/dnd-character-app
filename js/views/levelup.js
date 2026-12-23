// Full-screen level-up, one decision per step (Baldur's Gate style).
import { subclassSpellGrants } from "../subclassspells.js";
import { subRow, subList } from "./subclass.js";
import { esc, topbar, modalShell, formatText, searchBox, infoRow, glossaryEntry, kGroup, snipOf } from "../ui.js";
import { detailFor, spellSub } from "./sheet.js";
import { ABILITIES, ABILITY_LABEL, SKILLS, abilityMod, fmtMod, hpAverageGain, slotRows, parseList } from "../rules.js";
import { findFeat, enabledFeats, allWeapons } from "../data.js";
import { levelUpPlan, featEligible, optionPrereq, spellsFor, stepValidFor, expertiseOptions, masteryOk } from "../progression.js";
import { lineageSpells, LANGUAGES } from "../choices.js";
import { recommendFeats } from "../featfit.js";
import { renderFeatControls, renderFeatGrid, renderFeatSheet } from "./feats.js";
import { featAbilityIncrease, previewFeat, ASI_FEAT } from "../featfx.js";
import { STEP_FIELDS, cleanLevel } from "../buildplan.js";
import { asiResult } from "../levelcommit.js";
export { asiResult };

// A Read button for a random pick, so the player can see what it does before keeping it.
function readBtn(app, stepId, name) {
  const L = app.library || {}, has = k => (L[k] || []).some(e => e.name === name || name.startsWith(e.name + " ("));
  const b = (a, extra) => `<button class="btn sm" data-a="${a}" ${extra}>Read</button>`;
  if (stepId === "subclass") return b("scOpen", `data-name="${esc(name)}"`);
  if (stepId === "spells" || stepId === "cantrips") return has("spells") ? b("showDetail", `data-kind="spell" data-name="${esc(name)}"`) : "";
  if ((stepId === "options" || stepId === "style") && has("feats")) return b("showDetail", `data-kind="feat" data-name="${esc(name)}"`);
  return "";
}

// ---- planned choices (Build Planner): d.plan = {entry, ids, dropped, total, complete, firstOpen} when this level had a plan
export function planState(app, stepId) {
  const d = app.lvl, pl = d && d.plan;
  if (!pl || !pl.ids.includes(stepId)) return null;
  const keys = (STEP_FIELDS[stepId] || []).filter(k => k in pl.entry);
  return keys.every(k => JSON.stringify(d[k]) === JSON.stringify(pl.entry[k])) ? "planned" : "changed";
}
export const planTag = st => st ? `<span class="plbadge ${st}">${st === "planned" ? "Planned" : "Changed"}</span>` : "";
export function planRows(app) {
  const d = app.lvl, p = plan(app), lab = x => SKILLS.find(s => s.id === x)?.label || x;
  const val = {
    subclass: () => d.subclass, style: () => d.style, order: () => d.order, language: () => d.language,
    asi: () => d.feat === ASI_FEAT ? (d.asiSplit === "2" ? `+2 ${ABILITY_LABEL[d.a2] || ""}` : `+1 ${ABILITY_LABEL[d.a1a] || ""}, +1 ${ABILITY_LABEL[d.a1b] || ""}`) : d.feat,
    subgap: () => d.gapMode === "dm" ? "Ask the DM" : d.feat,
    expertise: () => d.expertise.map(lab).join(", "), mastery: () => d.mastery.join(", "), options: () => d.options.join(", "),
    cantrips: () => d.cantrips.join(", "), spells: () => d.spells.join(", ")
  };
  return p.steps.filter(s => d.plan.ids.includes(s.id) && val[s.id]).map(s => [s.label, val[s.id]() || "Partly planned"]);
}

const LINE_STEP = { Subclass: "subclass", Feat: "asi", Abilities: "asi", "Fighting style": "style", Language: "language", Expertise: "expertise", "Weapon mastery": "mastery", Cantrips: "cantrips", Spells: "spells" };
const lineStep = (k, p) => LINE_STEP[k] || (p.steps.find(s => (s.id === "order" || s.id === "options") && s.label === k) || {}).id || "";

export function newLevelDraft(char, { fromCreation = false } = {}) {
  const next = fromCreation ? char.level : char.level + 1;
  // a hit-die roll is kept on the character, so closing and reopening level up cannot re-roll or swap to the average
  const kept = !fromCreation && char.hpRoll && char.hpRoll.level === next ? char.hpRoll.v : null;
  return {
    next, fromCreation, step: 0,
    hpMode: kept ? "roll" : "avg", rolled: kept, subclass: "",
    asiMode: "asi", asiSplit: "2", a2: "", a1a: "", a1b: "", feat: "", featAb: "", fxOpen: false,
    style: "", expertise: [], mastery: [], options: [], cantrips: [], spells: [],
    query: "", showAll: false, open: null
  };
}

// Every step the rules give this level, including Expertise: what applyLevelUp reads.
export function fullPlan(app) {
  const d = app.lvl;
  return levelUpPlan(app.library, app.char, d.next, d, { fromCreation: d.fromCreation || !!d.forClass });
}
// The steps the screen walks. Creation asks Expertise on Skills and Gear and has no review step, so they are left out there.
export function plan(app) {
  const out = fullPlan(app);
  if (app.lvl.forClass) out.steps = out.steps.filter(x => x.id !== "review" && x.id !== "expertise");
  if (app.lvl.planMode) out.steps = out.steps.filter(x => x.id !== "hp"); // planning a future level: no hit die
  return out;
}

export function hpGain(c, d) {
  const conMod = abilityMod(asiResult(c, d).con);
  const die = c.hitDice.die || 8;
  return d.hpMode === "roll" && d.rolled ? Math.max(1, d.rolled + conMod) : hpAverageGain(die, conMod);
}

export function stepValid(app, step) { return stepValidFor(app.char, app.lvl, step); }
const why = {
  gains: "", order: "Choose one.", language: "Choose a language.", hp: "Roll or take the average.", subclass: "Choose a subclass.", asi: "Choose an ability increase or a feat.",
  style: "Choose a fighting style.", cantrips: "Choose all your cantrips.", expertise: "Choose your expertise skills.", mastery: "Choose your weapons.", options: "Make your picks."
};

const expertiseChoices = expertiseOptions;

let APPREF = null; // set at render time so pickers can read which rows are expanded
function pickList(items, chosen, action, { max, render, disabled, detail, kind = action }) {
  return items.map(it => {
    const on = chosen.includes(it.name);
    const off = disabled ? disabled(it) : null;
    const full = !on && max != null && chosen.length >= max;
    const key = kind + ":" + it.name, open = !!APPREF?.info.has(key);
    return infoRow({ key, action, data: { name: it.name }, title: it.name, sub: render ? render(it, off) : "", snip: snipOf(it.text), pressed: on,
      disabled: !!(off || full), open, detail: open && detail ? detail(it) : "",
      badge: on ? `<span class="tag amber">Chosen</span>` : "" });
  }).join("");
}
const masteryDetail = w => `<p class="sub2" style="margin-bottom:8px">${esc([w.cat, w.kind, w.dice + " " + (w.dtype || ""), w.props].filter(Boolean).join(" \u00b7 "))}</p>${formatText(glossaryEntry(w.mastery)?.text || "")}`;


function asiFeatItems(app) {
  const c = app.char, d = app.lvl;
  const base = enabledFeats(app.library, app.campaign).filter(f => f.name !== ASI_FEAT || !d.gapMode).filter(f => /^General|^Epic|^Origin/i.test(f.type || "") && (!c.feats.includes(f.name) || /Repeatable/i.test(f.text || "")))
    .map(f => { const e = featEligible(f, { ...c }, d.next); return { f, ok: e.ok, why: e.why || "" }; });
  const rec = recommendFeats(c, base);
  return base.map(i => ({ ...i, rec: rec.get(i.f.name) || null }));
}
function styleFeatItems(app) {
  const c = app.char;
  return enabledFeats(app.library, app.campaign).filter(f => /^Fighting Style Feat/i.test(f.type || "") && !c.feats.includes(f.name))
    .map(f => ({ f, ok: true, why: "" }));
}

const sgn = n => (n >= 0 ? "+" : "") + n;
const MAG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>';
export function featDef(app, name) { return findFeat(enabledFeats(app.library, app.campaign), name) || findFeat(app.library.feats || [], name); }

// The selected feat: choose the ability it raises, and see what changes (magnifier).
function renderFeatChosen(app) {
  const d = app.lvl, c = app.char;
  if (!d.feat) return `<p class="sub2" style="margin-top:8px">No feat picked yet.</p>`;
  const f = featDef(app, d.feat);
  let pick = "";
  if (d.feat === ASI_FEAT) {
    const res = asiResult(c, d);
    pick = `<div class="seg" style="margin-top:10px" role="group"><button data-a="lvlAsiSplit" data-v="2" aria-pressed="${d.asiSplit === "2"}">+2 to one</button>
        <button data-a="lvlAsiSplit" data-v="11" aria-pressed="${d.asiSplit === "11"}">+1 to two</button></div>
      <div class="grid3" style="margin-top:10px">${ABILITIES.map(a => {
        const picked = d.asiSplit === "2" ? d.a2 === a : (d.a1a === a || d.a1b === a);
        const capped = c.abilities[a] >= 20;
        return `<button class="abil ${picked ? "picked" : ""}" data-a="lvlAsiPick" data-ab="${a}" ${capped && !picked ? "disabled" : ""}>
          <span class="an">${ABILITY_LABEL[a]}</span><span class="am" style="display:block">${res[a]}</span>
          <span class="as">${res[a] !== c.abilities[a] ? `was ${c.abilities[a]}` : capped ? "max 20" : fmtMod(abilityMod(res[a]))}</span></button>`;
      }).join("")}</div><p class="sub2" style="margin-top:8px">Scores can't go above 20.</p>`;
  } else if (f) {
    const inc = featAbilityIncrease(f, c);
    if (inc && inc.options.length > 1) pick = `<p class="small" style="margin-top:10px">${inc.saveProf ? "Choose the ability (and its saving throws) to raise:" : "This feat raises one ability by 1. Choose which:"}</p>
      <div class="grid3" style="margin-top:6px">${inc.options.map(a => `<button class="abil ${d.featAb === a ? "picked" : ""}" data-a="lvlFeatAb" data-ab="${a}" ${c.abilities[a] >= inc.cap ? "disabled" : ""}>
        <span class="an">${ABILITY_LABEL[a]}</span><span class="am" style="display:block">${d.featAb === a ? Math.min(inc.cap, c.abilities[a] + 1) : c.abilities[a]}</span>
        <span class="as">${d.featAb === a ? `was ${c.abilities[a]}` : c.abilities[a] >= inc.cap ? "max " + inc.cap : fmtMod(abilityMod(c.abilities[a]))}</span></button>`).join("")}</div>`;
  }
  let fx = "";
  if (d.feat !== ASI_FEAT && f) {
    const rows = previewFeat(f, c, d.next, d.featAb);
    if (d.fxOpen) fx = rows.length ? `<dl class="kv" style="margin-top:10px">${rows.map(r => r.delta != null
        ? `<dt>${esc(r.label)}</dt><dd>${sgn(r.delta)}${r.extra ? ` <span class="sub2">${esc(r.extra)}</span>` : ""}</dd>`
        : `<dt>${esc(r.label)}</dt><dd>${esc(r.from)} \u2192 <b>${esc(r.to)}</b>${r.extra ? ` <span class="sub2">${esc(r.extra)}</span>` : ""}</dd>`).join("")}</dl>`
      : `<p class="sub2" style="margin-top:10px">${featAbilityIncrease(f, c) && !d.featAb ? "Choose an ability above to see the result." : "This feat doesn't change your scores or hit points."}</p>`;
  }
  return `<div class="panel" style="margin-top:12px"><div class="panel-body">
    <div style="display:flex;align-items:center;gap:8px"><b class="grow">${esc(d.feat)}</b>
      ${d.feat !== ASI_FEAT ? `<button class="iconbtn" data-a="fxToggle" aria-label="What this feat changes" aria-pressed="${!!d.fxOpen}">${MAG}</button>` : ""}
      <button class="btn sm" data-a="lvlFeatClear">Change</button></div>${pick}${fx}</div></div>`;
}

export function renderLevelResults(app) {
  APPREF = app;
  const d = app.lvl, c = app.char, L = app.library;
  const p = plan(app), step = p.steps[d.step];
  const q = (d.query || "").trim().toLowerCase();
  const match = x => !q || x.name.toLowerCase().includes(q);
  if (step.id === "asi" || step.id === "subgap") {
    return renderFeatGrid(app, asiFeatItems(app), d.feat);
  }
  if (step.id === "cantrips" || step.id === "spells") {
    const list = spellsFor(L, app.campaign, c, { cantrips: step.id === "cantrips", maxLevel: step.maxLevel || 0, all: d.showAll })
      .filter(s => !(step.id === "spells" ? d.cantrips : d.spells).includes(s.name)).filter(match);
    const chosen = step.id === "cantrips" ? d.cantrips : d.spells;
    if (!list.length) return `<p class="muted small">No spells match.</p>`;
    return pickList(list.slice(0, 120), chosen, step.id === "cantrips" ? "lvlCantrip" : "lvlSpell",
      { kind: "spell", max: step.n, render: s => esc(spellSub(s)), detail: s => detailFor(app, "spell", s.name).body });
  }
  return "";
}

// The body of the current step (shared with character creation)
export function levelBody(app) {
  APPREF = app;
  const d = app.lvl, c = app.char, L = app.library;
  const p = plan(app);
  if (d.step >= p.steps.length) d.step = p.steps.length - 1;
  const step = p.steps[d.step];
  const cls = p.cls;
  let body = "";

  if (step.id === "gains") {
    const feats = p.features, oldSlots = slotRows(c.class, c.level), newSlots = slotRows(c.class, d.next);
    const prof = lv => Math.ceil(lv / 4) + 1;
    const facts = [];
    facts.push([prof(c.level) === prof(d.next) ? "Proficiency (same)" : "Proficiency bonus", prof(c.level) === prof(d.next) ? `+${prof(d.next)}` : `+${prof(c.level)} \u2192 +${prof(d.next)}`]);
    const os = oldSlots.map(r => r.max).join("/"), ns = newSlots.map(r => r.max).join("/");
    if (ns && os !== ns) facts.push(["Spell slots", `${os || "none"} \u2192 ${ns}`]);
    facts.push(["Hit die gained", `+1d${c.hitDice.die || 8}`]);
    body = `
      <div class="quick" style="grid-template-columns:repeat(${facts.length},1fr);margin:0 0 8px">${facts.map(([k, v]) => `<div><b style="font-size:${String(v).length > 12 ? ".95rem" : "1.15rem"}">${esc(v)}</b><span>${esc(k)}</span></div>`).join("")}</div>
      ${feats.length ? kGroup("New features", feats.length, { tone: "amber" }) + `<div class="sp-traits">${feats.map(f => `<div class="sp-trait open"><div class="sp-tbtn static"><span class="grow"><b>${esc(f.name)}</b><small>${esc(f.from === c.class ? "Class feature" : f.from)}</small></span></div><div class="about">${formatText(f.text || "")}</div></div>`).join("")}</div>`
        : p.open ? `<p class="sub2">Rules data ends at level 10.</p>` : `<p class="sub2">No new class features.</p>`}`;
  }

  else if (step.id === "hp") {
    const die = c.hitDice.die || 8, conMod = abilityMod(c.abilities.con);
    body = `<p>Each level adds hit points: one d${die} plus your Constitution modifier (${fmtMod(conMod)}).</p>
      <div class="lvl-choice-row">
        <button class="bigchoice" data-a="lvlHp" data-mode="avg" aria-pressed="${d.hpMode === "avg"}" ${d.rolled ? "disabled" : ""}><b>+${hpAverageGain(die, conMod)}</b><span>Take the average</span></button>
        <button class="bigchoice" data-a="lvlHp" data-mode="roll" aria-pressed="${d.hpMode === "roll" && (!!d.rolled || !!d.askRoll)}"><b>${d.rolled ? "+" + Math.max(1, d.rolled + conMod) : "d" + die}</b><span>${d.rolled ? `Rolled ${d.rolled} ${fmtMod(conMod)}` : "Roll for it"}</span></button>
      </div>
      ${d.askRoll && !d.rolled ? `<div class="panel" style="margin-top:12px"><div class="panel-body stack">
        <b>Roll d${die}?</b>
        <p class="sub2">Final once rolled. Range +${Math.max(1, 1 + conMod)} to +${Math.max(1, die + conMod)}, average +${hpAverageGain(die, conMod)}.</p>
        <div class="btnrow"><button class="btn" data-a="lvlRollCancel">Cancel</button><button class="btn pri" data-a="lvlRollGo">Roll</button></div>
      </div></div>` : `<p class="sub2" style="margin-top:10px">${d.rolled ? "Roll is final." : "A roll is final once made."}</p>`}`;
  }

  else if (step.id === "subclass") {
    const subs = subList(app);
    body = `<div class="sclist">` + subs.map(sc => subRow(app, sc)).join("") + `</div>`;
  }

  else if (step.id === "subgap") {
    const fi = d.gapMode === "feat" ? asiFeatItems(app) : [];
    body = `<p class="gapnote"><b>Level ${step.lv}</b> ${esc(step.sub)}: not in the game yet.</p>
      <div class="seg" role="group" aria-label="Instead">
        <button data-a="lvlGap" data-v="dm" aria-pressed="${d.gapMode === "dm"}">Tell my DM</button>
        <button data-a="lvlGap" data-v="feat" aria-pressed="${d.gapMode === "feat"}">Take a feat</button></div>
      ${d.gapMode === "dm" ? `<p class="sub2" style="margin-top:10px">Nothing is gained now. The DM can add the feature.</p>` : ""}
      ${d.gapMode === "feat" ? `${renderFeatChosen(app)}<div style="margin-top:12px">${searchBox("lvl", d.query, "Search feats")}</div>${renderFeatControls(app, fi)}
      <div id="lvl-results">${renderLevelResults(app)}</div>${renderFeatSheet(app, fi, d.feat, "lvlFeat")}` : ""}`;
  }

  else if (step.id === "asi") {
    const fi = asiFeatItems(app);
    body = `
      ${renderFeatChosen(app)}
      <div style="margin-top:12px">${searchBox("lvl", d.query, "Search feats")}</div>${renderFeatControls(app, fi)}
      <div id="lvl-results">${renderLevelResults(app)}</div>${renderFeatSheet(app, fi, d.feat, "lvlFeat")}`;
  }

  else if (step.id === "order") {
    body = `<p class="small muted">${esc(step.label)}: choose one. The text is the book's.</p><div class="optlist" style="margin-top:8px">${step.options.map(o => `<button class="optcard" data-a="lvlOrder" data-name="${esc(o.name)}" aria-pressed="${d.order === o.name}"><span class="grow"><b>${esc(o.name)}</b><span>${esc(o.text)}</span></span>${d.order === o.name ? `<span class="tag amber">Chosen</span>` : ""}</button>`).join("")}</div>`;
  }

  else if (step.id === "language") {
    body = `<p class="small muted">You know Thieves' Cant and one other language of your choice.</p><div class="chips" style="margin-top:8px">${LANGUAGES.map(l => `<button class="chipbtn" data-a="lvlLanguage" data-name="${esc(l)}" aria-pressed="${d.language === l}">${esc(l)}</button>`).join("")}</div>`;
  }

  else if (step.id === "style") {
    const si = styleFeatItems(app);
    body = renderFeatControls(app, si) + renderFeatGrid(app, si, d.style) + renderFeatSheet(app, si, d.style, "lvlStyle");
  }

  else if (step.id === "expertise") {
    const opts = expertiseChoices(c);
    body = `<p class="small muted">Choose ${Math.min(step.n, opts.length)} \u00b7 ${d.expertise.length}/${Math.min(step.n, opts.length)}</p>
      <div class="optlist">${opts.map(s => {
        const on = d.expertise.includes(s.id);
        return `<button class="optcard" data-a="lvlExpertise" data-id="${s.id}" aria-pressed="${on}" ${!on && d.expertise.length >= step.n ? "disabled" : ""}>
          <span class="grow"><b>${s.label}</b><span>${ABILITY_LABEL[s.ability]}</span></span>${on ? `<span class="tag amber">Chosen</span>` : ""}</button>`;
      }).join("") || `<p class="muted">No proficient skills to choose from.</p>`}</div>`;
  }

  else if (step.id === "mastery") {
    const have = c.masteries || [];
    const ws = allWeapons(L, app.campaign).filter(w => masteryOk(c.class, w) && !have.includes(w.name)).sort((a, b) => a.name.localeCompare(b.name));
    body = `<p class="small muted">Choose ${step.n} \u00b7 ${d.mastery.length}/${step.n}</p>
      <div class="optlist">${pickList(ws, d.mastery, "lvlMastery", { kind: "mastery", max: step.n, detail: masteryDetail, render: w => `${esc(w.mastery)} \u00b7 ${esc(w.cat || "")} ${esc(w.kind || "")}` })}</div>`;
  }

  else if (step.id === "options") {
    const g = step.group;
    const have = c.choices[g.key] || [];
    const picked = new Set([...have, ...d.options]);
    const opts = g.options.filter(o => !have.includes(o.name));
    body = `<p class="small muted">Choose ${step.n} \u00b7 ${d.options.length}/${step.n}</p>
      <div class="optlist">${opts.map(o => {
        const pre = optionPrereq(o);
        const lockedLevel = pre.level > d.next;
        const missing = pre.needs.filter(n => !picked.has(n) && g.options.some(x => x.name === n));
        const off = lockedLevel ? `Needs level ${pre.level}` : missing.length ? `Needs ${missing.join(", ")}` : null;
        const on = d.options.includes(o.name), key = "option:" + o.name;
        return infoRow({ key, action: "lvlOption", data: { name: o.name }, title: o.name, sub: esc(off || pre.text || "No prerequisite"), snip: snipOf(o.text),
          pressed: on, disabled: !!(off || (!on && d.options.length >= step.n)), open: app.info.has(key) || on,
          detail: app.info.has(key) || on ? formatText(o.text) : "", badge: on ? `<span class="tag amber">Chosen</span>` : "" });
      }).join("")}</div>`;
  }

  else if (step.id === "cantrips" || step.id === "spells") {
    const chosen = step.id === "cantrips" ? d.cantrips : d.spells;
    body = `<p class="small muted">${step.n == null
        ? `Your rules data has no table for level ${d.next}, so pick as many as your class allows.`
        : step.id === "cantrips" ? `Learn ${step.n} new cantrip${step.n === 1 ? "" : "s"}.` : `You can prepare ${step.n} more spell${step.n === 1 ? "" : "s"}, up to level ${step.maxLevel}.`}
        ${chosen.length}${step.n != null ? "/" + step.n : ""} chosen. You can also add spells later on the Spells tab.</p>

      <div style="margin-top:10px">${searchBox("lvl", d.query, "Search spells")}</div>
      <label class="rowline" style="cursor:pointer"><span class="nm small">Include other classes' spells</span><input type="checkbox" data-a="lvlShowAll" ${d.showAll ? "checked" : ""}></label>
      <div class="optlist" id="lvl-results">${renderLevelResults(app)}</div>`;
  }

  else if (step.id === "review") {
    const lines = [];
    if (!d.fromCreation) lines.push(["Hit points", `+${hpGain(c, d)} (max ${c.hp.max} \u2192 ${c.hp.max + hpGain(c, d)})`]);
    if (d.subclass) lines.push(["Subclass", d.subclass]);
    { const g = p.steps.find(x => x.id === "subgap"); if (g && d.gapMode === "dm") lines.push([`Level ${g.lv} ${g.sub}`, "Ask the DM"]); }
    if (d.feat && d.feat !== ASI_FEAT) {
      lines.push(["Feat", d.feat]);
      const f = featDef(app, d.feat);
      if (f) previewFeat(f, c, d.next, d.featAb).forEach(r => lines.push([r.label, r.delta != null ? sgn(r.delta) : `${r.from} \u2192 ${r.to}`]));
    }
    if (d.feat === ASI_FEAT && (d.a2 || d.a1a)) { const r = asiResult(c, d); lines.push(["Abilities", ABILITIES.filter(a => r[a] !== c.abilities[a]).map(a => `${ABILITY_LABEL[a]} ${c.abilities[a]} \u2192 ${r[a]}`).join(", ")]); }
    if (d.style) lines.push(["Fighting style", d.style]);
    { const os = p.steps.find(s => s.id === "order"); if (os && d.order) lines.push([os.label, d.order]); }
    if (d.language) lines.push(["Language", d.language]);
    if (d.expertise.length) lines.push(["Expertise", d.expertise.map(id => SKILLS.find(s => s.id === id).label).join(", ")]);
    if (d.mastery.length) lines.push(["Weapon mastery", d.mastery.join(", ")]);
    if (d.options.length) lines.push([p.steps.find(s => s.id === "options")?.label || "Choices", d.options.join(", ")]);
    if (d.cantrips.length) lines.push(["Cantrips", d.cantrips.join(", ")]);
    if (d.spells.length) lines.push(["Spells", d.spells.join(", ")]);
    const fromSpecies = lineageSpells(c, app.library, app.campaign).filter(x => x.level <= d.next && x.level > c.level && !(c.lineageGranted || []).includes(x.name));
    if (fromSpecies.length) lines.push(["Species spells", fromSpecies.map(x => x.name).join(", ") + " (always prepared)"]);
    { const sub = d.subclass || c.subclass;
      const scDef = sub && app.library.subclasses.find(s => s.name === sub && s.cls === c.class);
      const gain = scDef ? subclassSpellGrants(scDef, app.library).filter(g => g.lv <= d.next && (!c.subclass || c.subclass !== sub || g.lv > c.level)).flatMap(g => g.spells) : [];
      if (gain.length) lines.push(["Subclass spells", gain.join(", ") + " (always prepared)"]); }
    const oldSlots = slotRows(c.class, c.level).map(r => r.max).join("/"), newSlots = slotRows(c.class, d.next).map(r => r.max).join("/");
    if (!d.fromCreation && oldSlots !== newSlots) lines.push(["Spell slots", `${oldSlots || "none"} \u2192 ${newSlots}`]);
    const feats = p.features;
    body = `<dl class="kv">${lines.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}${planTag(planState(app, lineStep(k, p)))}</dd>`).join("") || "<dt>Changes</dt><dd>None to choose this level.</dd>"}</dl>
      ${feats.length ? `<p class="lab" style="margin-top:6px">New features</p><div>${feats.map(f => `<button class="rowline rollable" data-a="showDetail" data-kind="${f.kind}" data-name="${esc(f.name)}" data-from="${esc(f.from)}"><span class="nm">${esc(f.name)}</span><span class="sub2">${f.from === c.class ? "" : esc(f.from)}</span></button>`).join("")}</div>`
        : p.open ? `<p class="sub2">Rules data ends at level 10.</p>` : ""}`;
  }

  const RAND = { subclass: "subclass", style: "fighting style", expertise: "expertise", mastery: "weapons", options: "picks", cantrips: "cantrips", spells: "spells" };
  if (d && d.rnd && d.rnd.step !== step.id) d.rnd = null;
  if (RAND[step.id] && d && d.rnd && d.rnd.step === step.id) {
    const lab = x => SKILLS.find(s => s.id === x)?.label || x;
    const picks = { subclass: [d.subclass], style: [d.style], order: [d.order], language: [d.language], expertise: d.expertise.map(lab), mastery: d.mastery, options: d.options, cantrips: d.cantrips, spells: d.spells }[step.id].filter(Boolean);
    const lastStep = d.step === p.steps.length - 1;
    return { body: `<div class="rndres big"><span class="lab">Random ${RAND[step.id]}</span><ul class="rndlist">${picks.map(x => `<li><span>${esc(x)}</span>${readBtn(app, step.id, x)}</li>`).join("") || "<li>Nothing available</li>"}</ul>
      <div class="btnrow"><button class="btn" data-a="lvlRndUndo">Undo</button><button class="btn" data-a="lvlRandomStep">Reroll</button><button class="btn pri" data-a="lvlRndKeep">${lastStep ? "Keep" : "Continue"}</button></div></div>`, step, plan: p };
  }
  if (RAND[step.id]) body = `<div class="randrow"><button class="btn sm" data-a="lvlRandomStep">Randomize ${RAND[step.id]}</button></div>` + body;
  return { body, step, plan: p };
}
export const levelWhy = id => why[id] || "";

export function renderLevelUp(app) {
  const { body, step, plan: p } = levelBody(app);
  const d = app.lvl, c = app.char;
  const pm = !!d.planMode;
  const valid = pm || stepValid(app, step);
  const last = d.step === p.steps.length - 1;
  const title = pm ? `Plan level ${d.next}` : d.fromCreation ? "Level 1 choices" : `Level ${c.level} \u2192 ${d.next}`;
  return `
    ${topbar(title, `${c.name} \u00b7 ${c.class}${d.subclass || c.subclass ? " \u00b7 " + (d.subclass || c.subclass) : ""}`, { back: "lvlCancel" })}
    <main class="wrap page has-stickybar">
      <ol class="lvl-steps" aria-label="Steps">${p.steps.map((s, i) => `<li><button data-a="lvlGoto" data-i="${i}" aria-label="${esc(s.label)}" ${i === d.step ? 'aria-current="step"' : ""} class="${i === d.step ? "now" : i < d.step ? "done" : ""}${planState(app, s.id) ? " pl " + planState(app, s.id) : ""}" ${!pm && i > d.step && !p.steps.slice(0, i).every(x => stepValid(app, x)) ? "disabled" : ""}>${i < d.step ? "\u2713" : i + 1}</button></li>`).join("")}</ol>
      ${d.plan ? `<div class="plbar"><b>Plan</b><span>${d.plan.ids.length} of ${d.plan.total} steps planned</span><button class="btn ghost sm" data-a="planIgnore">Ignore plan</button></div>` : ""}
      <div class="panel"><div class="panel-head"><h2>${esc(step.label)}</h2>${planTag(planState(app, step.id))}<span class="sub2">Step ${d.step + 1} of ${p.steps.length}</span>${d.fromCreation ? "" : `<button class="btn ghost sm" data-a="lvlClassInfo">Class summary</button>`}</div>
        <div class="panel-body">${body}</div></div>
    </main>
    <div class="stickybar"><div class="wrap">
      ${valid ? "" : `<p class="why">${why[step.id] || ""}</p>`}
      <div class="btnrow">
        ${d.step > 0 ? `<button class="btn" data-a="lvlPrev">Back</button>` : ""}
        ${pm && step.id in STEP_FIELDS ? `<button class="btn ghost" data-a="planClearStep">Clear step</button>` : ""}
        <button class="btn pri" data-a="${last ? (pm ? "planSave" : "lvlConfirm") : "lvlNext"}" ${valid ? "" : "disabled"}>${last ? (pm ? "Save plan" : d.fromCreation ? "Save choices" : `Become level ${d.next}`) : "Next"}</button>
      </div>
    </div></div>`;
}

// The class as the creation screen shows it: description, core facts, and every feature by level (this level's gains marked New).
export function renderClassSummary(app) {
  const c = app.char, d = app.lvl, cls = (app.library.classes || []).find(x => x.name === c.class);
  if (!cls) return modalShell("Class summary", `<p class="sub2">No class data.</p>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
  const next = d ? d.next : c.level + 1;
  const facts = [["Hit Point Die", "d" + cls.hd], ["Primary ability", cls.primary], ["Saving throws", parseList(cls.saves).join(", ")], ["Armor training", cls.armorProf || "None"], ["Weapon training", cls.weaponProf], cls.toolProf ? ["Tool training", cls.toolProf] : null].filter(f => f && f[1]);
  const feats = (cls.features || []).filter(f => !f.opt).sort((a, b) => a.lv - b.lv);
  const row = f => `<div class="sp-trait${f.lv === next ? " open" : ""}"><div class="sp-tbtn static"><span class="grow"><b>${esc(f.name)}</b><small>Level ${f.lv}${f.lv === next ? " \u00b7 New" : f.lv <= c.level ? " \u00b7 Have" : ""}</small></span></div><div class="sp-tbody">${formatText(f.text || "")}</div></div>`;
  return modalShell(`${esc(cls.name)} summary`, `<div class="sp-detail">
    ${cls.desc ? `<div class="sp-desc open">${formatText(cls.desc)}</div>` : ""}
    <dl class="sp-facts">${facts.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join("")}</dl>
    <div class="sp-sechead"><h3>Features</h3></div><div class="sp-traits">${feats.map(row).join("")}</div></div>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
}
