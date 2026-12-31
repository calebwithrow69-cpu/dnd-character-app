// The Studio bench and inspector. The bench is the stat block itself: every line on it is a tool target. The inspector
// shows all the tools for the part that was tapped, and only that part. Also the History and Details panels. The page looks
// like views/statblock.js. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as fg from "../foegen.js";
import * as ft from "../foetools.js";
import * as sf from "../studiofields.js";
import { abilMod, CRS, CONDITIONS } from "../dmmode.js";
import { hasRoom, sameBody, body, MAX_VERS } from "../monver.js";
import { SKILL_AB, link } from "./statblock.js";
import * as p from "./studioparts.js";

const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n), AB = ["str", "dex", "con", "int", "wis", "cha"], ABN = ["Str", "Dex", "Con", "Int", "Wis", "Cha"];
const FULL = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"], SKILLS = Object.keys(SKILL_AB);
const strong = t => esc(t).replace(/((?:Melee or Ranged|Melee|Ranged) Attack Roll: [+-]\d+|\d+ \([0-9d+\- ]+?\)(?: [A-Z][a-z]+)? damage|DC \d+)/g, "<b>$1</b>");

// was = the monster as it was opened: a part that is different has a gold edge. ro = the merge result: { from, off }.
export function page(m, g, was, ro) {
  const chg = (a, b) => (was && String(a) !== String(b) ? " chg" : "");
  const num = (k, v, label, min, max, old) => (ro ? `<b data-fl="${k}">${v}</b>` : `<button class="sw-num${g.pick === k ? " on" : ""}${chg(v, old)}" data-a="swPick" data-v="${k}" data-scrub="${k}" data-fl="${k}" role="slider" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${v}">${v}</button>`);
  const part = (k, html, label, old, now, cls = "") => (ro ? `<span class="${cls}">${html}</span>` : `<button class="sw-part ${cls}${g.pick === k ? " on" : ""}${chg(now, old)}" data-a="swPick" data-v="${k}" data-fl="${k}" aria-label="${label}">${html}</button>`);
  const o = was || m, list = (k, x) => (x[k] || []).join(", ");
  const guard = [["dr", "Resistances"], ["dv", "Vulnerabilities"], ["di", "Immunities"], ["ci", "Condition Immunities"]].filter(([k]) => list(k, m)).map(([k, l]) => `<span class="sw-ln"><b>${l}</b> ${esc(list(k, m))}</span>`).join("");
  const skills = x => Object.entries(x.skills || {}).map(([k, v]) => `${k} ${sgn(v)}`).join(", ");
  const word = (k, label) => part(k, esc(m[k] || (k === "align" ? "no alignment" : "-")), label, o[k], m[k]);
  const ability = (a, i) => {
    const on = !ro && g.pick === "ab:" + i, save = m.saves && m.saves[a] != null ? m.saves[a] : abilMod(m.abil[i]);
    const md = (v, cls = "") => (ro ? `<span class="sw-md${cls}">${v}</span>` : `<button class="sw-part sw-md${cls}" data-a="swPick" data-v="ab:${i}" aria-label="${ABN[i]}">${v}</button>`);
    return `<div class="sbc${on ? " on" : ""}"><span class="sba">${ABN[i]}</span>${num("ab:" + i, m.abil[i], ABN[i], 1, 30, o.abil[i])}${md(sgn(abilMod(m.abil[i])))}${md(sgn(save), m.saves && m.saves[a] != null ? " pro" : "")}</div>`;
  };
  const empty = [];
  const entries = p.SECTIONS.map(([sec, title, one]) => {
    const items = (m[sec] || []).map((e, i) => {
      const at = `${sec}:${i}`, key = `${sec}:${e.n}`, before = was && (was[sec] || []).find(x => x.n === e.n), text = `<b><i>${esc(e.n)}${e.u ? ` (${esc(e.u)})` : ""}.</i></b> ${strong(e.d)}`;
      if (ro) { const f = ro.from[key], off = ro.off.includes(key); return `<button class="sw-entry src-${f || "x"}${off ? " off" : ""}" data-a="swMixOff" data-v="${esc(key)}" data-fl="${esc(key)}" aria-pressed="${!off}">${f ? `<em>${f === "ab" ? "A B" : f.toUpperCase()}</em>` : ""}<span>${text}</span></button>`; }
      return `<button class="sw-entry${g.pick === at ? " on" : ""}${was && (!before || before.d !== e.d) ? " chg" : ""}" data-a="swPick" data-v="${at}" data-entry="${at}" data-drag="entry" data-fl="${esc(key)}">${text}</button>`;
    }).join("");
    if (!items) { empty.push([sec, one]); return ""; }
    return `<h3 class="sbh">${title}${ro ? "" : ` <button class="sw-plus" data-a="swAddTo" data-v="${sec}" aria-label="Add ${one}">${ICONS.plus}</button>`}</h3><div class="sw-sec" data-sec="${sec}">${items}</div>`;
  }).join("");
  const adds = ro || !empty.length ? "" : `<div class="sw-adds">${empty.map(([sec, one]) => `<button data-a="swAddTo" data-v="${sec}">${ICONS.plus}${one}</button>`).join("")}</div>`;
  const line = (label, k, text, old) => `<p class="sbl"><b>${label}</b> ${part(k, esc(text || "None"), label, old || "None", text || "None")}</p>`;
  return `<article class="sbpage sw-page${ro ? " ro" : ""}"${ro ? "" : ' data-drop="weapon armor trait entry"'}>
    <header>${ro ? `<h2>${esc(m.name)}</h2>` : `<h2>${part("name", esc(m.name), "Name", o.name, m.name)}</h2>`}<p class="sbsub">${word("size", "Size")} ${word("type", "Type")}, ${word("align", "Alignment")}</p></header><div class="sbrule"></div>
    <p class="sbl"><b>AC</b> ${num("ac", m.ac, "AC", 1, 40, o.ac)}${m.acNote ? ` (${esc(m.acNote)})` : ""} <span class="sbgap"></span><b>Initiative</b> ${part("init", sgn(sf.initOf(m)), "Initiative", sf.initOf(o), sf.initOf(m))}</p>
    <p class="sbl"><b>HP</b> ${num("hp", m.hp, "HP", 1, 9999, o.hp)}${m.hpRoll ? ` (${esc(m.hpRoll)})` : ""}</p>
    <p class="sbl"><b>Speed</b> ${part("speed", esc(m.speed || "-"), "Speed", o.speed, m.speed)}</p><div class="sbrule"></div>
    <div class="sbabs">${AB.map(ability).join("")}</div><div class="sbrule"></div>
    ${line("Skills", "skills", skills(m), skills(o))}
    <p class="sbl">${part("def", guard || "<b>Resistances</b> None", "Resistances and immunities", ["dr", "dv", "di", "ci"].map(k => list(k, o)).join("|"), ["dr", "dv", "di", "ci"].map(k => list(k, m)).join("|"), "sw-block")}</p>
    ${line("Senses", "senses", m.senses, o.senses)}${line("Languages", "langs", m.langs, o.langs)}
    <p class="sbl"><b>CR</b> ${part("cr", esc(m.cr), "CR", o.cr, m.cr)} (XP ${Number(m.xp || 0).toLocaleString("en-US")}; PB ${sgn(m.pb)})</p>
    ${line("Gear", "gear", m.gear, o.gear)}
    ${entries}${adds}</article>`;
}

export function bench(app, s, g, m) {
  const base = g.base ? JSON.parse(g.base) : null;
  return `${fg.shieldClash(m, p.weaponsFor(app)) ? `<p class="bst-warn sw-warn" role="status">A two-handed weapon cannot be used with a Shield.</p>` : ""}${page(m, g, base)}`;
}

// ---- inspector
const head = (t, x = "") => `<div class="sw-ih"><h2>${t}</h2>${x}</div>`;
const when = at => (at ? new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
export function versions(g, m) {
  const rows = (m.vers || []).map(v => `<li class="sw-ver"><span class="sw-cn"><span class="sw-ct">${esc(v.name)}</span><span class="sub2">${esc(when(v.at))} \u00b7 CR ${esc(v.m.cr)} \u00b7 HP ${v.m.hp}</span></span>${sameBody(m, v.m) ? `<span class="st-now">Current</span>` : `<button class="btn sm" data-a="swVerLoad" data-id="${esc(v.id)}" aria-label="Load ${esc(v.name)}">Load</button>`}<button class="iconbtn" data-a="swVerDelete" data-id="${esc(v.id)}" aria-label="Delete ${esc(v.name)}">${ICONS.trash}</button></li>`).join("");
  return `${hasRoom(m) ? `<div class="sw-row"><input class="f" maxlength="40" value="${esc(g.vname)}" placeholder="Version name" aria-label="Version name" data-dmf="g-vname" autocomplete="off"><button class="btn" data-a="swVerSave">Save version</button></div>` : `<p class="sub2">${MAX_VERS} versions. Delete one first.</p>`}
    ${g.vtrash && g.vtrash.mid === m.id ? `<button class="btn sm" data-a="swVerRestore">Undo delete</button>` : ""}<ul class="sw-vers">${rows}</ul>`;
}
const clock = at => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export function changes(g, m) {
  const list = g.hist[m.id] || [], now = JSON.stringify(body(m)), at = list.map(e => e.body).lastIndexOf(now);
  const rows = list.map((e, i) => `<li><button class="sw-step" data-a="swStep" data-i="${i}"${i === at ? ' aria-current="true"' : ""}><span class="sw-ct">${esc(e.label)}</span><span class="sub2">${clock(e.at)}${i === at ? " \u00b7 Now" : ""}</span></button></li>`).reverse().join("");
  return rows ? `<ul class="sw-steps">${rows}</ul><p class="sub2">Kept until you exit.</p>` : `<p class="sub2">No changes yet.</p>`;
}
// Tags are the words a search can use. The first ones are offered; any other word can be typed.
export const TAGS = ["Warrior", "Brute", "Skirmisher", "Archer", "Defender", "Leader", "Spellcaster", "Boss", "Minion", "Flyer"];
export function details(m) {
  const tags = m.tags || [], all = [...TAGS, ...tags.filter(t => !TAGS.includes(t))];
  return `${p.field("name", "Name", m.name, 60)}
    <label class="field"><span class="lab">Description</span><textarea class="f" rows="6" maxlength="2000" data-dmf="g-desc">${esc(m.desc || "")}</textarea></label>
    <h3 class="sw-sub">Tags</h3><div class="sw-chips" role="group" aria-label="Tags">${all.map(t => p.chip("swTag", t, esc(t), tags.includes(t))).join("")}</div>
    ${p.field("newtag", "New tag", "", 20)}${p.field("folder", "Folder", m.folder || "", 24)}`;
}

// The top of the HP slider: well above what the CR suggests, so it does not move while the slider is dragged.
const hpTop = m => { const row = fg.TABLE[Math.max(0, CRS.indexOf(String(m.cr)))] || [0, 0, 50]; return Math.max(60, Math.ceil(row[2] * 3 / 10) * 10, m.hp); };
const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
const TYPES = ["Aberration", "Beast", "Celestial", "Construct", "Dragon", "Elemental", "Fey", "Fiend", "Giant", "Humanoid", "Monstrosity", "Ooze", "Plant", "Undead"];
const ALIGNS = ["Unaligned", "Lawful Good", "Neutral Good", "Chaotic Good", "Lawful Neutral", "Neutral", "Chaotic Neutral", "Lawful Evil", "Neutral Evil", "Chaotic Evil"];
const low = l => l.map(v => [v.toLowerCase(), v]);
const armorList = () => Object.keys(fg.ARMORS).map(a => [a, a === "None" ? "No armor" : a]);
const flag = (a, v, label, on) => `<button class="sw-flag" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}"><span>${label}</span><i aria-hidden="true">${on ? ICONS.check : ""}</i></button>`;
const note = t => `<p class="sw-fact">${esc(t)}</p>`;

function abilityPanel(m, i) {
  const ab = AB[i], mine = SKILLS.filter(k => SKILL_AB[k] === ab), save = sf.hasSave(m, ab) ? m.saves[ab] : abilMod(m.abil[i]);
  return `${head(FULL[i])}${p.marked("ab:" + i, "Score", m.abil[i], 1, 30)}
    <p class="sw-big2"><span>Modifier</span><b>${sgn(abilMod(m.abil[i]))}</b></p>
    ${flag("swSave2", ab, `Saving throw ${sgn(save)}`, sf.hasSave(m, ab))}
    ${mine.length ? `<h3 class="sw-sub">Skills</h3>${mine.map(k => skillRow(m, k)).join("")}` : ""}`;
}
const LEVELS = [["\u2013", "None"], ["P", "Proficient"], ["E", "Expertise"]];
const skillRow = (m, k, tag = "") => { const at = sf.skillLevel(m, k); return `<div class="sw-skill"><span>${k}${tag ? ` <small>${tag}</small>` : ""}</span><b>${sgn(sf.skillBonus(m, k))}</b><div class="seg" role="group" aria-label="${k}">${LEVELS.map(([l, full], n) => `<button data-a="swSkill" data-v="${k}" data-n="${n}" aria-pressed="${at === n}" aria-label="${k}, ${full}" title="${full}">${l}</button>`).join("")}</div></div>`; };

function entryPanel(g, m, sec, i, e) {
  const a = ft.readAttack(e.d), reach = sf.reachOf(e.d), n = m[sec].length, rolls = a.hit != null || a.dc != null || !!a.dice;
  const die = a.dice ? `<div class="sw-chips sw-dice" role="group" aria-label="Die">${[...ft.DICE, 20].map(d => p.chip("swDie", d, "d" + d, a.die === d)).join("")}<label class="sw-other">d<input class="f num" type="number" min="2" max="1000" data-dmf="g-n:die" value="${a.die}" aria-label="Die size"></label></div>` : "";
  const text = `<label class="field"><span class="lab">Text</span><textarea class="f" rows="${rolls ? 4 : 7}" maxlength="4000" data-dmf="g-ed">${esc(e.d)}</textarea></label>`;
  return `${head(p.SECTIONS.find(x => x[0] === sec)[2])}${p.field("en", "Name", e.n)}
    <div class="sw-pairrow">${p.usesSelect(e)}${p.select("sec", "Kind", p.SECTIONS.map(x => [x[0], x[2]]), sec)}</div>
    ${a.hit != null ? p.qty("hit", "Attack", a.hit) : ""}${reach ? p.qty("reach", reach.kind, reach.ft, 5, "ft.") : ""}${a.dc != null ? p.qty("dc", "Save DC", a.dc) : ""}
    ${a.dice ? `${p.qty("dice", "Dice", a.dice)}${die}${p.qty("flat", "Bonus", a.flat)}${p.select("dtype", "Damage type", [["", "None"], ...ft.DAMAGE], a.type)}` : ""}
    ${!e.d.trim() && sec !== "traits" ? `<button class="btn" data-a="swAttack">Add attack roll</button>` : ""}
    ${rolls ? `<p class="sbpage sw-test"><b>Test</b> ${link(e.d, e.n, `data-r="" data-mid="${esc(m.id)}"`)}</p>` : ""}
    ${rolls && !g.showText ? `<button class="btn sm" data-a="swText">Edit text</button>` : text}
    <div class="sw-row"><button class="btn sm" data-a="swMove" data-v="-1"${i ? "" : " disabled"}>Move up</button><button class="btn sm" data-a="swMove" data-v="1"${i < n - 1 ? "" : " disabled"}>Move down</button><button class="btn sm danger" data-a="swRemove" title="Delete">Remove</button></div>`;
}

export function inspector(app, s, g, m) {
  const k = g.pick, hit = p.entryAt(m, k);
  if (hit) return entryPanel(g, m, ...hit);
  if (k.startsWith("ab:")) return abilityPanel(m, +k.slice(3));
  if (k === "name") return `${head("Name")}${p.field("name", "", m.name, 60, "Name")}`;
  if (k === "size") return `${head("Size")}${p.select("size", "", SIZES, m.size, "Size")}`;
  if (k === "type") return `${head("Creature type")}${p.select("type", "", low(TYPES), m.type, "Creature type")}`;
  if (k === "align") return `${head("Alignment")}${p.select("align", "", low(ALIGNS), m.align || "", "Alignment")}`;
  if (k === "ac") return `${head("Armor Class")}${p.qty("ac", "AC", m.ac)}${p.select("armor", "Armor", armorList(), ft.wornArmor(m))}${flag("swShield", "", "Shield", ft.hasShield(m))}${m.acNote ? "" : note("Natural armor")}`;
  if (k === "hp") { const hd = sf.hitDiceOf(m); return `${head("Hit Points")}${p.slider("hp", "HP", m.hp, 1, hpTop(m))}${p.qty("hd", "Hit Dice", hd.n, 1, "d" + hd.die)}${note(m.hpRoll || "Set by hand")}`; }
  if (k === "init") {
    const mode = sf.initMode(m);
    return `${head("Initiative")}${p.select("initmode", "Based on", [["dex", "Dexterity"], ["pb", "Dexterity + PB"], ["pb2", "Dexterity + twice PB"], ["custom", "Custom"]], mode)}${mode === "custom" ? p.qty("init", "Bonus", sf.initOf(m)) : note(`${sgn(sf.initOf(m))}, score ${10 + sf.initOf(m)}`)}`;
  }
  if (k === "speed") return `${head("Speed")}${sf.MOVES.map(v => p.qty("spd:" + v, v, sf.speedOf(m.speed, v), 5, "ft.")).join("")}`;
  if (k === "skills") return `${head("Skills")}<div class="sw-skills">${[...SKILLS].sort().map(x => skillRow(m, x, ABN[AB.indexOf(SKILL_AB[x])])).join("")}</div>`;
  if (k === "def") return `${head("Damage Types")}<div class="seg" role="group" aria-label="Brush">${ft.BRUSH.map(([b, l]) => `<button data-a="swBrush" data-v="${b}" aria-pressed="${g.brush === b}">${l}</button>`).join("")}</div>
    <div class="sw-chips paint">${ft.DAMAGE.map(t => { const as = ft.paintedAs(m, t); return `<button class="chip chipbtn ${as}" data-a="swPaint" data-v="${t}" aria-pressed="${!!as}" aria-label="${t}${as ? ", " + ft.BRUSH.find(b => b[0] === as)[1] : ""}">${t}${as ? ` <em>${{ dr: "R", di: "I", dv: "V" }[as]}</em>` : ""}</button>`; }).join("")}</div>
    <h3 class="sw-sub">Condition Immunities</h3><div class="sw-chips">${CONDITIONS.map(c => p.chip("swCond", c, c, (m.ci || []).some(x => x.toLowerCase() === c.toLowerCase()))).join("")}</div>`;
  if (k === "senses") return `${head("Senses")}${sf.SENSES.map(v => p.qty("sense:" + v, v, sf.senseOf(m.senses, v), 10, "ft.")).join("")}${note((/Passive Perception \d+/.exec(m.senses || "") || ["No passive Perception"])[0])}`;
  if (k === "langs") {
    const list = sf.languageList(app.library && app.library.monsters);
    return `${head("Languages")}${p.qty("tele", "Telepathy", sf.teleOf(m.langs), 10, "ft.")}<div class="sw-chips" role="group" aria-label="Languages">${list.map(l => p.chip("swLang", l, esc(l), sf.hasLang(m.langs, l))).join("")}</div>${p.field("langs", "All languages", m.langs || "", 200)}`;
  }
  if (k === "cr") {
    const base = g.base ? JSON.parse(g.base) : null, at = Math.max(0, CRS.indexOf(String(m.cr)));
    return `${head("Challenge Rating")}<div class="sw-marked"><span class="lab">CR</span><div class="sw-rule"><input type="range" min="0" max="${CRS.length - 1}" step="1" value="${at}" data-sl="cr" aria-label="CR" aria-valuetext="CR ${esc(m.cr)}"><span class="sw-ticks" aria-hidden="true">${CRS.map((c, i) => `<i${i % 5 ? "" : ' class="five"'}></i>`).join("")}</span></div></div>
      ${p.select("crset", "", CRS, m.cr, "CR number")}<div class="sw-reads sw-crreads">${p.reads(m, base)}</div>${base && String(base.cr) !== String(m.cr) ? note(`Opened at CR ${base.cr}`) : ""}`;
  }
  if (k === "gear") {
    const list = p.weaponsFor(app), carried = (m.actions || []).map((e, i) => [e, i]).filter(([e]) => fg.isWeapon(e, list));
    return `${head("Gear")}${p.select("armor", "Armor", armorList(), ft.wornArmor(m))}${flag("swShield", "", "Shield", ft.hasShield(m))}
      <h3 class="sw-sub">Weapons</h3>${carried.map(([e, i]) => `<button class="btn" data-a="swPick" data-v="actions:${i}">${ICONS.sword}${esc(e.n)}</button>`).join("") || note("None")}
      <button class="btn sm" data-a="swGo" data-v="weapons">${ICONS.plus}Add weapon</button>`;
  }
  return "";
}
