// DM mode stat block, laid out like the printed 2024 Monster Manual block. Every number that can be rolled is a button; with a fight row
// the row's conditions and custom effects change what it shows and how it rolls (js/monfx.js). ASCII only.
import { esc } from "../ui.js";
import * as mf from "../monfx.js";
import { ARROW } from "../statfx.js";

const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const mod = s => Math.floor((s - 10) / 2);
const AB = ["str", "dex", "con", "int", "wis", "cha"], ABN = { str: "Str", dex: "Dex", con: "Con", int: "Int", wis: "Wis", cha: "Cha" };
export const SKILL_AB = { Athletics: "str", Acrobatics: "dex", "Sleight of Hand": "dex", Stealth: "dex", Arcana: "int", History: "int", Investigation: "int", Nature: "int", Religion: "int",
  "Animal Handling": "wis", Insight: "wis", Medicine: "wis", Perception: "wis", Survival: "wis", Deception: "cha", Intimidation: "cha", Performance: "cha", Persuasion: "cha" };

// Rollable pieces of a stat block line become buttons: "Attack Roll: +4" and "5 (1d6 + 2) Slashing damage".
export function link(text, name, at) {
  let h = esc(text);
  h = h.replace(/\b(Melee or Ranged|Melee|Ranged) Attack Roll: ([+-]\d+)/g, (x, k, b) => `<button class="sbr" data-a="sbRoll" data-k="atk" data-b="${b}" data-n="${esc(name)}" ${at}>${x}</button>`);
  h = h.replace(/(\d+) \(([0-9d+\- ]+?)\) ([A-Za-z]+) damage/g, (x, n, d, t) => `<button class="sbr" data-a="sbRoll" data-k="dmg" data-d="${d.replace(/\s+/g, "")}" data-t="${t.toLowerCase()}" data-n="${esc(name)}" ${at}>${x}</button>`);
  return h;
}
const entries = (title, list, at) => (list && list.length ? `<h3 class="sbh">${title}</h3>${list.map(e => `<p class="sbe"><b><i>${esc(e.n)}${e.u ? ` (${esc(e.u)})` : ""}.</i></b> ${link(e.d, e.n, at)}</p>`).join("")}` : "");
const badge = k => `<i class="rb ${k}" aria-hidden="true">${k === "r" ? "R" : k === "v" ? "V" : k === "i" ? "I" : "C"}</i>`;
const tagFor = (md, kind) => (md.mode === "adv" ? `<em class="sbt up">Adv</em>` : md.mode === "dis" ? `<em class="sbt down">Dis</em>` : "");

// The stat block. mon = library stat block, row = fight row or null.
export function statBlock(app, s, mon, row) {
  const m = mf.modsOf(row || { conds: [], fx: [] }), ui = s.ui, manual = ui.adv || "", at = `data-r="${esc(row ? row.id : "")}" data-mid="${esc(mon.id)}"`;
  const baseAc = row ? row.ac : mon.ac, ac = mf.effAc(row || { ac: mon.ac }, m);
  const mark = (v, base, unit = "") => (v === base ? `<b>${v}${unit}</b>` : `<span class="sbv ${v > base ? "up" : "down"}">${v}${unit}</span> <s>${base}${unit}</s>`);
  const ini = (row ? row.bonus : (mon.init != null ? mon.init : mod(mon.abil[1]))) + m.init, imd = mf.modeFor(m, "init", manual);
  const speeds = mf.speedNow(mon, m).map(x => `${x.mode === "Walk" ? "" : x.mode + " "}${mark(x.now, x.ft)} ft.${x.tail ? " " + esc(x.tail) : ""}`).join(", ");
  const chips = row && m.parts.length ? `<div class="sbfx" aria-label="Effects">${m.parts.map(p => `<span class="fxc ${p.dir}">${ARROW[p.dir]}<b>${esc(p.src)}</b> ${esc(p.text)}${p.r != null ? ` \u00b7 ${p.r} rd` : ""}</span>`).join("")}</div>
      ${m.others.length ? `<details class="sbag"><summary>Against it</summary>${m.others.map(o => `<p><b>${esc(o.src)}.</b> ${esc(o.text)}</p>`).join("")}</details>` : ""}` : "";
  const cell = (a, i) => {
    const sc = mon.abil[i], md = mod(sc), sv = mon.saves && mon.saves[a] != null ? mon.saves[a] : md, cm = mf.modeFor(m, "check." + a, manual), sm = mf.modeFor(m, "save." + a, manual), fail = mf.autoFail(m, "save." + a);
    return `<div class="sbc"><span class="sba">${ABN[a]}</span><b class="sbs">${sc}</b>
      <button class="sbr" data-a="sbRoll" data-k="check" data-ab="${a}" data-b="${md}" data-l="${ABN[a]} check" ${at} aria-label="${ABN[a]} check ${sgn(md)}">${sgn(md)}</button>${tagFor(cm)}
      <button class="sbr${mon.saves && mon.saves[a] != null ? " pro" : ""}" data-a="sbRoll" data-k="save" data-ab="${a}" data-b="${sv}" data-l="${ABN[a]} save" ${at} aria-label="${ABN[a]} save ${sgn(sv)}">${sgn(sv)}</button>${fail ? `<em class="sbt down">Fail</em>` : tagFor(sm)}</div>`;
  };
  const skills = Object.entries(mon.skills || {}).map(([k, v]) => `<button class="sbr" data-a="sbRoll" data-k="skill" data-ab="${SKILL_AB[k] || "str"}" data-b="${v}" data-l="${esc(k)}" ${at}>${esc(k)} ${sgn(v)}</button>`);
  const line = (label, v) => (v ? `<p class="sbl"><b>${label}</b> ${v}</p>` : "");
  const uniq = a => a.filter((x, i) => a.indexOf(x) === i);
  const imm = (label, k, base, extra) => { const all = uniq([].concat(base || [], extra || [])); return all.length ? `<p class="sbl"><b>${label}</b> ${all.map(t => `${badge(k)}${esc(t)}`).join(", ")}</p>` : ""; };
  const amd = mf.modeFor(m, "atk", manual);
  const tr = ui.lastCrit ? `<div class="sbtray"><p class="sbcrit">Next damage is a critical hit <button class="chip chipbtn" data-a="dmCritClear">Clear</button></p></div>` : "";
  const adv = `<div class="seg dmadv" role="group" aria-label="Rolls">${[["", "Normal"], ["adv", "Advantage"], ["dis", "Disadvantage"]].map(([v, l]) => `<button data-a="dmAdv" data-v="${v}" aria-pressed="${manual === v}">${l}</button>`).join("")}</div>`;
  return `<div class="sbd">${tr}${adv}<article class="sbpage">
    <header><h2>${esc(row ? row.name : mon.name)}</h2><p class="sbsub">${esc(mon.size)} ${esc(mon.type)}${mon.align ? ", " + esc(mon.align) : ""}</p></header>${chips}
    <div class="sbrule"></div>
    <p class="sbl"><b>AC</b> ${mark(ac, baseAc)}${mon.acNote ? ` (${esc(mon.acNote)})` : ""} <span class="sbgap"></span><b>Initiative</b> <button class="sbr" data-a="sbRoll" data-k="init" data-b="${ini}" data-l="Initiative" ${at}>${sgn(ini)}</button>${tagFor(imd)} (${10 + ini})</p>
    <p class="sbl"><b>HP</b> ${row ? `${row.cur}/${row.hp}` : mon.hp}${mon.hpRoll ? ` (${esc(mon.hpRoll)})` : ""}</p>
    <p class="sbl"><b>Speed</b> ${speeds || "-"}</p>
    <div class="sbrule"></div>
    ${mon.noAbil ? "" : `<div class="sbabs">${AB.map(cell).join("")}</div>
    <div class="sbrule"></div>`}
    ${line("Skills", skills.join(", "))}${imm("Resistances", "r", mon.dr, m.res)}${imm("Vulnerabilities", "v", mon.dv, m.vuln)}${imm("Immunities", "i", mon.di, m.imm)}${imm("Condition Immunities", "c", mon.ci, [])}
    ${mon.senses == null ? "" : line("Senses", esc(mon.senses || "None"))}${mon.langs == null ? "" : line("Languages", esc(mon.langs || "None"))}
    ${mon.summon ? "" : mon.companion ? `<p class="sbl"><b>CR</b> None; PB equals your Proficiency Bonus</p>` : `<p class="sbl"><b>CR</b> ${esc(mon.cr)} (XP ${mon.xp.toLocaleString("en-US")}${mon.xpLair ? `, or ${mon.xpLair.toLocaleString("en-US")} in lair` : ""}; PB ${sgn(mon.pb)})</p>`}
    ${mon.gear ? line("Gear", esc(mon.gear)) : ""}
    ${entries("Traits", mon.traits, at)}${entries("Actions", mon.actions, at)}${entries("Bonus Actions", mon.bonus, at)}${entries("Reactions", mon.reactions, at)}${entries("Legendary Actions", mon.legendary, at)}
    ${amd.mode ? `<p class="sbnote">Attacks roll with ${amd.mode === "adv" ? "advantage" : "disadvantage"}: ${esc((amd.mode === "adv" ? amd.adv : amd.dis).join(", "))}</p>` : ""}${m.atk ? `<p class="sbnote">Attack rolls ${sgn(m.atk)} from effects</p>` : ""}
  </article></div>`;
}
