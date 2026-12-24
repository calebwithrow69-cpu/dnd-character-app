// The classic character sheet: one page laid out like the printed 2024 sheet
// (header, vitals, six ability blocks with their saves and skills, weapons,
// class features, species traits, feats, training). Everything is tappable.
import { featuresView } from "./features.js";
import { layoutOf, plan, fullOf } from "../sheetlayout.js";
import { PHYS } from "../phys.js";
import { toolGrid } from "./tools.js";
import { esc, ICONS, tabBanner } from "../ui.js";
import { toolIco } from "./tools.js";
import { skillIcon, SKILL_SORTS, sortSkills } from "../skillicons.js";
import { ABILITIES, ABILITY_LABEL, fmtMod, deriveCharacter } from "../rules.js";
import { findByName, enabledSpells } from "../data.js";
import { grantsOf } from "../effects.js";
import { optionNames, optionGroup } from "../progression.js";
import { profsChecks, profsBody } from "./profs.js";
import { cantripRow, attacksPanel, needsFirstChoices, spellsTab, coinsPanel, weightBar, hotbar } from "./sheet.js";
import { statCard, skillsMain } from "./stats.js";
import { statFx, fxClass, fxMark } from "../statfx.js";
import { SLOTS, itemById, attunedCount } from "../gear.js";
import { classicGear } from "./classicgear.js";
import { subclassesFor } from "../data.js";
import { trackersPanel } from "./trackers.js";
import { rationsNeed } from "../rest.js";
import { playTab } from "./play.js";

// A write-in block with nothing in it is one row; the form opens on tap and stays open.
const fold = (app, id, title, has, body) => has || (app.slOpen || {})[id] ? body
  : `<div class="panel slfold"><button class="rowline" data-a="slFold" data-id="${id}"><span class="nm">${title}</span><span class="sub2">Add</span></button></div>`;
const row = (name, sub, kind, extra = "") => `<button class="rowline rollable" data-a="showDetail" data-kind="${kind}" ${extra}><span class="nm">${esc(name)}</span><span class="sub2">${esc(sub)}</span></button>`;

// Default view: six ability tiles (check + save) and one A-Z list of skills with the ability tag.
function abilityFlat(app, c, d) {
  const sfx = statFx(c), only = app.stF === "Proficient";
  const tile = a => `<section class="abt" aria-label="${ABILITY_LABEL[a]}"><h3 title="${ABILITY_LABEL[a]}">${a.toUpperCase()}</h3>${fxMark(sfx, "abil." + a)}
      <button class="skm" data-a="rollAbility" data-ab="${a}" aria-label="${ABILITY_LABEL[a]} check ${fmtMod(d.checks[a])}"><b>${fmtMod(d.checks[a])}</b><span class="${fxClass(sfx, "abil." + a)}">${d.scores[a]}</span></button>
      <div class="abr"><button class="abs ${c.saveProf.includes(a) ? "pr" : ""}" data-a="rollSave" data-ab="${a}" aria-label="${ABILITY_LABEL[a]} save ${fmtMod(d.saves[a])}"><i></i><span>Save</span><b class="${fxClass(sfx, "save." + a)}">${fmtMod(d.saves[a])}</b></button>${fxMark(sfx, "save." + a)}</div></section>`;
  const how = (app.prefs.skillSort || "name"), sk = sortSkills(d.skills.filter(x => !only || x.proficient || x.expert), how);
  const rows = sk.map(x => `<div class="skr ${x.expert ? "ex" : x.proficient ? "pr" : ""}"><button class="skp" data-a="cycleSkill" data-id="${x.id}" aria-label="${esc(x.label)} proficiency: ${x.expert ? "expertise" : x.proficient ? "proficient" : "none"}"><i></i></button>
      <button class="skn" data-a="rollSkill" data-id="${x.id}">${skillIcon(x.id)}<span class="skt"><b>${esc(x.label)}</b><em>${esc(x.ability.toUpperCase())}</em></span></button><button class="skv" data-a="rollSkill" data-id="${x.id}" aria-label="Roll ${esc(x.label)}"><span class="${fxClass(sfx, "skill." + x.id)}">${fmtMod(x.bonus)}</span></button>${fxMark(sfx, "skill." + x.id)}</div>`).join("");
  return `<div class="panel"><div class="panel-head"><h2>Abilities and skills</h2><span class="phbtns">${SKILL_SORTS.map(([v, l]) => `<button class="chipbtn" data-a="skSort" data-v="${v}" aria-pressed="${how === v}">${l}</button>`).join("")}<button class="chipbtn" data-a="stFilter" data-k="${only ? "All" : "Proficient"}" aria-pressed="${only}">Proficient only</button></span></div>
    <div class="panel-body"><div class="abtg">${ABILITIES.map(tile).join("")}</div><div class="skl">${rows}</div></div></div>`;
}

function skillCards(app, c, d) {
  const sfx = statFx(c);
  const only = app.stF === "Proficient";
  const card = a => {
    const sk = d.skills.filter(s => s.ability === a && (!only || s.proficient || s.expert));
    const rows = sk.map(s => `<div class="skr ${s.expert ? "ex" : s.proficient ? "pr" : ""}"><button class="skp" data-a="cycleSkill" data-id="${s.id}" aria-label="${esc(s.label)} proficiency: ${s.expert ? "expertise" : s.proficient ? "proficient" : "none"}"><i></i></button>
      <button class="skn" data-a="rollSkill" data-id="${s.id}">${esc(s.label)}</button><button class="skv" data-a="rollSkill" data-id="${s.id}" aria-label="Roll ${esc(s.label)}"><span class="${fxClass(sfx, "skill." + s.id)}">${fmtMod(s.bonus)}</span></button>${fxMark(sfx, "skill." + s.id)}</div>`).join("");
    return `<section class="skc" aria-label="${ABILITY_LABEL[a]}"><header><h3>${ABILITY_LABEL[a]}</h3>
        <button class="skm" data-a="rollAbility" data-ab="${a}" aria-label="${ABILITY_LABEL[a]} check ${fmtMod(d.checks[a])}"><b>${fmtMod(d.checks[a])}</b><span class="${fxClass(sfx, "abil." + a)}">${d.scores[a]}</span></button>${fxMark(sfx, "abil." + a)}</header>
      <div class="skr sv ${c.saveProf.includes(a) ? "pr" : ""}"><span class="skp static"><i></i></span><button class="skn" data-a="rollSave" data-ab="${a}">Saving throw</button><button class="skv" data-a="rollSave" data-ab="${a}" aria-label="Roll ${ABILITY_LABEL[a]} save"><span class="${fxClass(sfx, "save." + a)}">${fmtMod(d.saves[a])}</span></button>${fxMark(sfx, "save." + a)}</div>
      ${rows ? `<div class="sk-rows">${rows}</div>` : ""}</section>`;
  };
  return `<div class="panel"><div class="panel-head"><h2>Abilities and skills</h2><span class="phbtns"><button class="chipbtn" data-a="stFilter" data-k="${only ? "All" : "Proficient"}" aria-pressed="${only}">Proficient only</button><button class="chipbtn" data-a="skView" data-v="list" aria-pressed="true">By ability</button></span></div>
    <div class="panel-body"><div class="skg">${ABILITIES.map(card).join("")}</div></div></div>`;
}


export { profsChecks };

// Cantrips sit in the weapons list like the printed sheet: name, casting time and range, a Cast button.
function cantripRows(app, c, d) {
  const L = app.library;
  const rows = (c.spellcasting.spells || []).map(s => ({ s, r: findByName(enabledSpells(L, app.campaign), s.name) || findByName(L.spells, s.name) })).filter(x => x.r && x.r.level === 0);
  return rows.map(({ s, r }) => cantripRow(app, c, d, s, r)).join("");
}

// Passive scores, senses and damage defenses: the boxes the printed sheet keeps beside the skills.
function sensesPanel(c, d) {
  const sk = id => (d.skills.find(x => x.id === id) || { bonus: 0 }).bonus;
  const cap = x => x[0].toUpperCase() + x.slice(1);
  const list = k => grantsOf(c, k, { speed: d.speed }).map(g => `<span class="chip"><span class="chip-main" title="${esc(g.src || "")}">${esc(cap(g.name))}${g.v != null ? " " + esc(g.v) + " ft" : ""}</span></span>`).join("");
  const none = `<span class="sub2">None</span>`;
  const senses = list("sense"), res = list("resist"), imm = list("immune"), vul = list("vuln"), move = list("move");
  return `<div class="panel"><div class="panel-head"><h2>Senses and defenses</h2></div><div class="panel-body stack">
    <div class="cvals three"><button class="cval" data-term="Passive Perception"><b>${d.passivePerception}</b><span>Passive Perception</span></button><div class="cval"><b>${10 + sk("investigation")}</b><span>Passive Investigation</span></div><div class="cval"><b>${10 + sk("insight")}</b><span>Passive Insight</span></div></div>
    <div>${senses || res || imm || vul || move
      ? [["Senses", senses], ...(move ? [["Movement", move]] : []), ["Resistances", res], ["Immunities", imm], ...(vul ? [["Vulnerabilities", vul]] : [])].map(([l, h]) => `<div class="defrow"><span>${l}</span><span class="chips">${h || none}</span></div>`).join("")
      : `<div class="defrow"><span>Senses, resistances, immunities</span><span class="chips">${none}</span></div>`}</div>
  </div></div>`;
}

export function slotPips(si, c) {
  if (!si || !si.slots.length) return "";
  const lab = l => (l === 0 ? "Cantrip" : "Level " + l);
  return `<div class="slotbox">${si.slots.map(r => {
    const used = c.spellcasting.slotsUsed[r.level - 1] || 0;
    return `<div class="sp2-slot"><span class="lv">${r.pact ? "Pact " + r.level : lab(r.level)}</span><span class="gems">${Array.from({ length: r.max }, (_, i) => `<button class="pip ${i < r.max - used ? "" : "used"}" data-a="toggleSlot" data-lvl="${r.level}" data-i="${i}" data-max="${r.max}" aria-label="${lab(r.level)} slot ${i + 1}, ${i < r.max - used ? "available" : "used"}"></button>`).join("")}</span></div>`;
  }).join("")}</div>`;
}

function detailsPanel(c) {
  return `<div class="panel"><div class="panel-head"><h2>Character details</h2></div><div class="panel-body stack">
    <div class="field"><label>Alignment</label><input class="f" data-field="alignment" value="${esc(c.alignment)}"></div>
    <div class="field"><label>Appearance</label><textarea class="f" data-field="appearance" style="min-height:70px">${esc(c.appearance)}</textarea></div>
    <div class="field"><label>Backstory and personality</label><textarea class="f" data-field="backstory" style="min-height:110px">${esc(c.backstory)}</textarea></div>
  </div></div>`;
}

function featureRows(app, c) {
  const cls = findByName(app.library.classes, c.class);
  const sub = c.subclass ? findByName(app.library.subclasses, c.subclass) : null;
  const hide = optionNames(cls), group = optionGroup(cls);
  const chosen = group ? (c.choices[group.key] || []) : [];
  return [
    ...((cls?.features) || []).filter(f => f.lv <= c.level && !hide.has(f.name)).map(f => ({ name: f.name, sub: `Lv ${f.lv}`, lv: f.lv, kind: "classFeature", from: c.class })),
    ...((sub?.features) || []).filter(f => f.lv <= c.level && !f.intro).map(f => ({ name: f.name, sub: `${c.subclass} \u00b7 Lv ${f.lv}`, lv: f.lv, kind: "subclassFeature", from: c.subclass })),
    ...chosen.map(n => ({ name: n, sub: group.label, lv: 99, kind: "classFeature", from: c.class }))
  ].sort((a, b) => a.lv - b.lv || a.name.localeCompare(b.name));
}

// Search the character: abilities, skills, features, feats, spells, bag items. Used by the jump palette.
export function sheetHits(app, qRaw) {
  const c = app.char, d = deriveCharacter(c), q = String(qRaw || "").trim().toLowerCase();
  if (!q) return [];
  const has = t => String(t || "").toLowerCase().includes(q);
  const hits = [];
  ABILITIES.forEach(a => { if (has(ABILITY_LABEL[a])) hits.push(["Roll", `${ABILITY_LABEL[a]} check`, fmtMod(d.checks[a]), `data-a="rollAbility" data-ab="${a}"`]); });
  d.skills.forEach(s => { if (has(s.label)) hits.push(["Roll", s.label, fmtMod(s.bonus), `data-a="rollSkill" data-id="${s.id}"`]); });
  featureRows(app, c).forEach(r => { if (has(r.name)) hits.push(["Feature", r.name, r.sub, `data-a="showDetail" data-kind="${r.kind}" data-name="${esc(r.name)}" data-from="${esc(r.from)}"`]); });
  c.feats.forEach((f, i) => { if (has(f)) hits.push(["Feat", f, "", `data-a="showDetail" data-kind="feat" data-name="${esc(f)}" data-i="${i}"`]); });
  (c.spellcasting.spells || []).forEach(s => { if (has(s.name)) hits.push(["Spell", s.name, "", `data-a="showDetail" data-kind="spell" data-name="${esc(s.name)}"`]); });
  (c.inventory || []).forEach(it => { if (has(it.name)) hits.push(["Item", it.name, it.qty > 1 ? "x" + it.qty : "", `data-a="showDetail" data-kind="item" data-name="${esc(it.name)}"`]); });
  [[c.species, "species"], [c.background, "background"]].forEach(([n, k]) => { if (has(n)) hits.push([k === "species" ? "Species" : "Background", n, "", `data-a="showDetail" data-kind="${k}" data-name="${esc(n)}"`]); });
  return hits;
}

export function classicBody(app, c, d) {
  const cls = findByName(app.library.classes, c.class);
  const classRows = featureRows(app, c);
  const hd = c.hitDice, si = d.spellInfo;
  const val = (label, v, attrs = "") => `<${attrs ? "button" : "div"} class="cval" ${attrs}><b>${v}</b><span>${label}</span></${attrs ? "button" : "div"}>`;

  const subs = [["play", "Play"], ["sheet", "Sheet"], ["features", "Features"], si ? ["spells", "Spells"] : null, ["gear", "Gear"]].filter(Boolean);
  const sub = subs.some(x => x[0] === app.classicSub) ? app.classicSub : "sheet";
  const profsBox = `<div class="panel"><div class="panel-head"><h2>Equipment training and proficiencies</h2></div><div class="panel-body stack">
      ${profsBody(app, c)}
    </div></div>`;
  const blk = {
    identity: () => `<div class="panel paperid"><div class="panel-body">
      <div class="idgrid wide4"><div><span>Class</span><b>${esc(c.class)}</b></div><div><span>Subclass</span><b>${esc(c.subclass || "None yet")}</b></div>
        <div><span>Species</span><b>${esc(c.species)}</b></div><div><span>Background</span><b>${esc(c.background)}</b></div></div></div></div>`,
    status: () => `<div class="stv">
      <button class="sx" data-a="toggleInsp" aria-pressed="${!!c.inspiration}"><b>${c.inspiration ? "\u2713" : "\u2013"}</b><span>Heroic Inspiration</span></button>
      <div class="sx"><b>${esc(c.size || "Medium")}</b><span>Size</span></div>
      <div class="sx hd"><span class="hdn"><b>${hd.total - hd.spent}<i> / ${hd.total}</i></b><span>Hit dice d${hd.die}</span></span>
        <span class="btnrow"><button class="btn sm" data-a="openShortRest">Short rest</button><button class="btn sm" data-a="openLongRest">Long rest</button></span></div>
    </div>`,
    abilities: () => (app.prefs.skillView === "ability" ? skillCards : abilityFlat)(app, c, d),
    favorites: () => hotbar(app, c, d),
    physical: () => fold(app, "physical", "Physical traits", PHYS.some(([k]) => (c.phys || {})[k]), `<div class="panel"><div class="panel-head"><h2>Physical traits</h2><button class="btn sm" data-a="physRoll">Roll</button></div><div class="panel-body"><div class="phys-grid">${PHYS.map(([k, l, ph]) => `<label class="phys-f"><span>${l}</span><input class="f" data-phys="${k}" value="${esc((c.phys || {})[k] || "")}" placeholder="${esc(ph)}" maxlength="40" autocomplete="off"></label>`).join("")}</div></div></div>`),
    allies: () => fold(app, "allies", "Allies and organizations", c.allies, `<div class="panel"><div class="panel-head"><h2>Allies and organizations</h2></div><div class="panel-body"><textarea class="f" data-field="allies" aria-label="Allies and organizations" style="min-height:90px">${esc(c.allies || "")}</textarea></div></div>`),
    weapons: () => attacksPanel(app, c, d, { head: "Weapons and damage", extra: cantripRows(app, c, d) }),
    spellcasting: () => si ? `<div class="panel"><div class="panel-head"><h2>Spellcasting</h2></div><div class="panel-body">
      <div class="cvals three">${val("Ability", ABILITY_LABEL[si.ability])}${val("Modifier", fmtMod(si.mod))}${val("Spell save DC", `<span class="${fxClass(statFx(c), "spell.dc")}">${si.dc}</span>${fxMark(statFx(c), "spell.dc")}`)}${val("Spell attack", `<span class="${fxClass(statFx(c), "spell.atk")}">${fmtMod(si.attackBonus)}</span>${fxMark(statFx(c), "spell.atk")}`)}</div>${slotPips(si, c)}</div></div>` : "",
    senses: () => sensesPanel(c, d),
    trackers: () => trackersPanel(c, rationsNeed(c, (app.prefs || {}).restRations != null ? app.prefs.restRations : 1)),
    statweb: () => statCard(app, c, d),
    skills: () => skillsMain(app, c, d),
    equipped: () => { const eq = SLOTS.map(sl => [sl.label, itemById(c, c.equipment && c.equipment[sl.key])]).filter(x => x[1]);
      return `<div class="panel"><div class="panel-head"><h2>Equipped</h2></div><div class="panel-body stack"><div class="cg-stats"><div><span>Armor class</span><b>${d.ac}</b></div><div><span>Attuned</span><b>${attunedCount(c)}/3</b></div><div><span>Items</span><b>${c.inventory.length}</b></div></div>${weightBar(c)}
        ${eq.length ? eq.map(([l, it]) => `<div class="rowline"><span class="nm">${esc(it.name)}</span><span class="sub2">${esc(l)}</span></div>`).join("") : `<p class="muted small" style="margin:0">Nothing equipped.</p>`}</div></div>`; },
    coins: () => `<div class="panel"><div class="panel-head"><h2>Coins</h2></div><div class="panel-body">${coinsPanel(c)}</div></div>`,
    feats: () => `<div class="panel"><div class="panel-head"><h2>Feats</h2></div><div class="panel-body flush">${c.feats.length
      ? c.feats.map((f, i) => `<button class="rowline rollable" data-a="showDetail" data-kind="feat" data-name="${esc(f)}" data-i="${i}"><span class="nm">${esc(f)}</span><span class="sub2">Feat</span></button>`).join("")
      : `<p class="muted small" style="padding:12px 0">No feats yet.</p>`}</div></div>`,
    profs: () => profsBox,
    details: () => fold(app, "details", "Character details", c.alignment || c.appearance || c.backstory, detailsPanel(c))
  };
  const lay = layoutOf(app.prefs), shown = id => lay.blocks.some(x => x.id === id && x.on);
  const sheetPage = () => {
    const cell = x => { const h = blk[x.id](); return h ? `<div class="slb ${fullOf(x) ? "wide" : ""}" data-block="${x.id}" style="--o:${x.o}">${h}</div>` : ""; };
    const flow = plan(lay.blocks).map(r => r.full ? cell(r.full)
      : `<div class="cl-seg" style="--o:${Math.min(...[...r.l, ...r.r].map(b => b.o))}"><div class="cl-col">${r.l.map(cell).join("")}</div><div class="cl-col">${r.r.map(cell).join("")}</div></div>`).join("");
    return `${tabBanner("slOpen", toolIco("grid"), "Layout editor")}<div class="cl-flow">${flow}</div>`;
  };
  const pages = {
    sheet: sheetPage,
    features: `${featuresView(app, c)}<div class="cl-cols3 cl-two"><div>
    ${shown("details") ? "" : detailsPanel(c)}</div><div>
    ${shown("profs") ? "" : profsBox}
    </div></div>`,
    spells: () => (si ? spellsTab(app, c, d) : ""),
    gear: () => classicGear(app, c, d),
    tools: () => toolGrid(app, c),
    play: () => playTab(app, c, d)
  };

  const SUBIC = { play: ICONS.play, sheet: ICONS.list, features: ICONS.star, spells: ICONS.spell, gear: ICONS.gear };
  return `<div class="classic">
    <div class="subtabs seg" role="group" aria-label="Sheet sections" style="--n:${subs.length}">
      ${subs.map(([id, label]) => `<button data-a="classicSub" data-sub="${id}" aria-pressed="${sub === id}">${SUBIC[id] || ""}<span>${label}</span></button>`).join("")}</div>
    <div class="tabpanel">
    ${!c.subclass && c.level >= 3 && subclassesFor(app.library, c.class).length ? `<div class="panel"><div class="panel-body"><div class="rowline" style="border:0"><span class="nm" style="color:var(--amber)">No subclass chosen yet</span><button class="btn sm" data-a="openEdit">Choose</button></div></div></div>` : ""}
    ${needsFirstChoices(app, c) ? `<div class="panel"><div class="panel-body"><div class="rowline" style="border:0"><span class="nm" style="color:var(--amber)">Level 1 choices not made yet</span><button class="btn sm pri" data-a="startFirstChoices">Choose</button></div></div></div>` : ""}
    ${typeof pages[sub] === "function" ? pages[sub]() : pages[sub]}
    </div>
  </div>`;
}
