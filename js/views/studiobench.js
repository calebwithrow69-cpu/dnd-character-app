// The Studio bench and inspector. The bench is the stat block itself: each number and entry on it is a tool target. The
// inspector shows only the part that was tapped. Also the History and Details panels. The page looks like
// views/statblock.js. ASCII only.
import { esc, ICONS } from "../ui.js";
import * as fg from "../foegen.js";
import * as ft from "../foetools.js";
import { abilMod, CRS } from "../dmmode.js";
import { hasRoom, sameBody, body, MAX_VERS } from "../monver.js";
import { link } from "./statblock.js";
import * as p from "./studioparts.js";

const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n), AB = ["str", "dex", "con", "int", "wis", "cha"], ABN = ["Str", "Dex", "Con", "Int", "Wis", "Cha"];
const strong = t => esc(t).replace(/((?:Melee or Ranged|Melee|Ranged) Attack Roll: [+-]\d+|\d+ \([0-9d+\- ]+?\)(?: [A-Z][a-z]+)? damage|DC \d+)/g, "<b>$1</b>");

// was = the monster as it was opened: a part that is different has a gold edge. ro = the merge result: { from, off }.
export function page(m, g, was, ro) {
  const chg = (a, b) => (was && String(a) !== String(b) ? " chg" : "");
  const num = (k, v, label, min, max, old) => (ro ? `<b data-fl="${k}">${v}</b>` : `<button class="sw-num${g.pick === k ? " on" : ""}${chg(v, old)}" data-a="swPick" data-v="${k}" data-scrub="${k}" data-fl="${k}" role="slider" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${v}">${v}</button>`);
  const part = (k, html, label, old, now, cls = "") => (ro ? `<span class="${cls}">${html}</span>` : `<button class="sw-part ${cls}${g.pick === k ? " on" : ""}${chg(now, old)}" data-a="swPick" data-v="${k}" data-fl="${k}" aria-label="${label}">${html}</button>`);
  const o = was || m, list = (k, x) => (x[k] || []).join(", ");
  const guard = [["dr", "Resistances"], ["dv", "Vulnerabilities"], ["di", "Immunities"], ["ci", "Condition Immunities"]].filter(([k]) => list(k, m)).map(([k, l]) => `<span class="sw-ln"><b>${l}</b> ${esc(list(k, m))}</span>`).join("");
  const skills = Object.entries(m.skills || {}).map(([k, v]) => `${esc(k)} ${sgn(v)}`).join(", ");
  const kind = `${m.size} ${m.type}${m.align ? ", " + m.align : ""}`, kindWas = `${o.size} ${o.type}${o.align ? ", " + o.align : ""}`;
  const entries = p.SECTIONS.map(([sec, title]) => {
    const items = (m[sec] || []).map((e, i) => {
      const at = `${sec}:${i}`, key = `${sec}:${e.n}`, before = was && (was[sec] || []).find(x => x.n === e.n), text = `<b><i>${esc(e.n)}${e.u ? ` (${esc(e.u)})` : ""}.</i></b> ${strong(e.d)}`;
      if (ro) { const f = ro.from[key], off = ro.off.includes(key); return `<button class="sw-entry src-${f || "x"}${off ? " off" : ""}" data-a="swMixOff" data-v="${esc(key)}" data-fl="${esc(key)}" aria-pressed="${!off}">${f ? `<em>${f === "ab" ? "A B" : f.toUpperCase()}</em>` : ""}<span>${text}</span></button>`; }
      return `<button class="sw-entry${g.pick === at ? " on" : ""}${was && (!before || before.d !== e.d) ? " chg" : ""}" data-a="swPick" data-v="${at}" data-entry="${at}" data-drag="entry" data-fl="${esc(key)}">${text}</button>`;
    }).join("");
    return items ? `<h3 class="sbh">${title}</h3><div class="sw-sec" data-sec="${sec}">${items}</div>` : "";
  }).join("");
  return `<article class="sbpage sw-page${ro ? " ro" : ""}"${ro ? "" : ' data-drop="weapon armor trait entry"'}>
    <header>${ro ? `<h2>${esc(m.name)}</h2>` : `<h2>${part("name", esc(m.name), "Name", o.name, m.name)}</h2>`}<p class="sbsub">${part("kind", esc(kind), "Size and type", kindWas, kind)}</p></header><div class="sbrule"></div>
    <p class="sbl"><b>AC</b> ${num("ac", m.ac, "AC", 1, 40, o.ac)}${m.acNote ? ` (${esc(m.acNote)})` : ""} <span class="sbgap"></span><b>Initiative</b> ${sgn(m.init != null ? m.init : abilMod(m.abil[1]))}</p>
    <p class="sbl"><b>HP</b> ${num("hp", m.hp, "HP", 1, 9999, o.hp)}${m.hpRoll ? ` (${esc(m.hpRoll)})` : ""}</p>
    <p class="sbl"><b>Speed</b> ${part("speed", esc(m.speed || "-"), "Speed", o.speed, m.speed)}</p><div class="sbrule"></div>
    <div class="sbabs">${AB.map((a, i) => `<div class="sbc"><span class="sba">${ABN[i]}</span>${num("ab:" + i, m.abil[i], ABN[i], 1, 30, o.abil[i])}<span class="sw-md">${sgn(abilMod(m.abil[i]))}</span><span class="sw-md${m.saves && m.saves[a] != null ? " pro" : ""}">${sgn(m.saves && m.saves[a] != null ? m.saves[a] : abilMod(m.abil[i]))}</span></div>`).join("")}</div><div class="sbrule"></div>
    ${skills ? `<p class="sbl"><b>Skills</b> ${skills}</p>` : ""}
    <p class="sbl">${part("def", guard || "<b>Resistances</b> None", "Resistances and immunities", ["dr", "dv", "di", "ci"].map(k => list(k, o)).join("|"), ["dr", "dv", "di", "ci"].map(k => list(k, m)).join("|"), "sw-block")}</p>
    <p class="sbl"><b>Senses</b> ${part("senses", esc(m.senses || "None"), "Senses", o.senses, m.senses)}</p><p class="sbl"><b>Languages</b> ${part("langs", esc(m.langs || "None"), "Languages", o.langs, m.langs)}</p>
    <p class="sbl"><b>CR</b> ${esc(m.cr)} (XP ${Number(m.xp || 0).toLocaleString("en-US")}; PB ${sgn(m.pb)})</p>${m.gear ? `<p class="sbl"><b>Gear</b> ${esc(m.gear)}</p>` : ""}
    ${entries}</article>`;
}

export function bench(app, s, g, m) {
  const base = g.base ? JSON.parse(g.base) : null;
  return `${fg.shieldClash(m, p.weaponsFor(app)) ? `<p class="bst-warn sw-warn" role="status">A two-handed weapon cannot be used with a Shield.</p>` : ""}${page(m, g, base)}
    <div class="sw-adds" role="group" aria-label="Add">${p.SECTIONS.map(([sec, , one]) => `<button class="chip chipbtn" data-a="swAdd" data-v="${sec}">${ICONS.plus}${one}</button>`).join("")}</div>`;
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
const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
const sizes = m => `<div class="sw-chips" role="group" aria-label="Size">${SIZES.map(z => p.chip("swSize", z, z, String(m.size).toLowerCase().startsWith(z.toLowerCase()))).join("")}</div>`;
export const details = m => `${p.field("name", "Name", m.name, 60)}${sizes(m)}
    <div class="grid2">${p.field("type", "Type", m.type)}${p.field("align", "Alignment", m.align || "")}</div>${p.field("speed", "Speed", m.speed)}${p.field("senses", "Senses", m.senses || "", 200)}${p.field("langs", "Languages", m.langs || "", 200)}${p.field("folder", "Folder", m.folder || "", 24)}`;
// The top of the HP slider: well above what the CR suggests, so it does not move while the slider is dragged.
const hpTop = m => { const row = fg.TABLE[Math.max(0, CRS.indexOf(String(m.cr)))] || [0, 0, 50]; return Math.max(60, Math.ceil(row[2] * 3 / 10) * 10, m.hp); };
// Parts that are one typed field.
const ONE = { name: ["name", "Name", 60], speed: ["speed", "Speed", 80], senses: ["senses", "Senses", 200], langs: ["langs", "Languages", 200] };

export function inspector(app, s, g, m) {
  const k = g.pick, hit = p.entryAt(m, k);
  if (hit) {
    const [sec, i, e] = hit, a = ft.readAttack(e.d), n = m[sec].length;
    const bars = [a.hit != null && p.slider("hit", "Attack", a.hit, -5, 30), a.dc != null && p.slider("dc", "Save DC", a.dc, 1, 35), a.dice && p.slider("dice", "Dice", a.dice, 1, 40), a.dice && p.slider("flat", "Bonus", a.flat, -5, 40)].filter(Boolean).join("");
    return `${head(p.SECTIONS.find(x => x[0] === sec)[2])}${p.field("en", "Name", e.n)}
      ${bars ? bars : sec === "traits" || e.n === "Multiattack" ? "" : `<button class="btn" data-a="swAttack">Add attack roll</button>`}
      ${a.dice ? `<div class="sw-chips" role="group" aria-label="Die">${ft.DICE.map(d => p.chip("swDie", d, "d" + d, a.die === d)).join("")}</div><div class="sw-chips" role="group" aria-label="Damage type">${ft.DAMAGE.map(t => p.chip("swType", t, t, a.type === t)).join("")}</div>` : ""}
      ${a.hit != null || a.dice ? `<h3 class="sw-sub">Test roll</h3><p class="sbpage sw-test">${link(e.d, e.n, `data-r="" data-mid="${esc(m.id)}"`)}</p>` : ""}
      <label class="field"><span class="lab">Text</span><textarea class="f" rows="6" maxlength="4000" data-dmf="g-ed">${esc(e.d)}</textarea></label>
      <div class="sw-row"><button class="btn sm" data-a="swMove" data-v="-1"${i ? "" : " disabled"}>Move up</button><button class="btn sm" data-a="swMove" data-v="1"${i < n - 1 ? "" : " disabled"}>Move down</button><button class="btn sm danger" data-a="swRemove" title="Delete">Remove</button></div>`;
  }
  if (k === "ac") return `${head("Armor Class")}${p.slider("ac", "AC", m.ac, 1, 40)}<p class="sw-fact">${esc(m.acNote || "No armor")}</p><div class="sw-chips">${p.chip("swShield", "", "Shield", ft.hasShield(m))}</div>`;
  if (k === "hp") return `${head("Hit Points")}${p.slider("hp", "HP", m.hp, 1, hpTop(m))}<p class="sw-fact">${m.hpRoll ? esc(m.hpRoll) : "No Hit Dice"}</p>`;
  if (k.startsWith("ab:")) return `${head("Ability Scores")}${ABN.map((a, i) => `<div class="sw-ab${k === "ab:" + i ? " on" : ""}">${p.slider("ab:" + i, a, m.abil[i], 1, 30)}</div>`).join("")}`;
  if (k === "def") return `${head("Damage Types")}<div class="seg" role="group" aria-label="Brush">${ft.BRUSH.map(([b, l]) => `<button data-a="swBrush" data-v="${b}" aria-pressed="${g.brush === b}">${l}</button>`).join("")}</div>
    <div class="sw-chips paint">${ft.DAMAGE.map(t => { const as = ft.paintedAs(m, t); return `<button class="chip chipbtn ${as}" data-a="swPaint" data-v="${t}" aria-pressed="${!!as}" aria-label="${t}${as ? ", " + ft.BRUSH.find(b => b[0] === as)[1] : ""}">${t}${as ? ` <em>${{ dr: "R", di: "I", dv: "V" }[as]}</em>` : ""}</button>`; }).join("")}</div>`;
  if (k === "kind") return `${head("Size and type")}${sizes(m)}<div class="grid2">${p.field("type", "Type", m.type)}${p.field("align", "Alignment", m.align || "")}</div>`;
  const one = ONE[k];
  return one ? `${head(one[1])}${p.field(one[0], "", m[one[0]] || "", one[2], one[1])}` : "";
}
