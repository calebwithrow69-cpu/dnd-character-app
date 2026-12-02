// DM mode table screen: for a TV, a second window or a phone. Friendly side on the left, enemies on the right, initiative
// order in the middle; what shows is set on the Table tab (state `d.table`). Wide screens show columns, narrow ones stack. ASCII only.
import { esc, fxIcon } from "../ui.js";
import { portraitFor } from "../portraits.js";
import { imageFor } from "../dmimages.js";
import * as dm from "../dmmode.js";
import { fxFor, groupKey, rage, hpHue } from "../tvfx.js";
import { XP_TABLE } from "../rules.js";

// Which screen is being drawn: "tv" (the table screen), "prev" (its preview) or "" (the DM's own board). Only the first two get the
// fighting-game markup that js/tvstage.js animates. Set for the length of one synchronous render.
let K = "";

// A steady colour for a creature with no portrait, from its name.
function hue(name) { let h = 0; for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
const base = name => String(name).replace(/\s+\d+$/, "");
// The name the table sees: the alias when the DM set one.
export const shownName = r => r.alias || r.name;

// The armor class symbol: a small shield with the number inside. It sits under the name, so a long name never hides it.
export const acShield = (n, cls = "") => `<span class="vacs${cls ? " " + cls : ""}" role="img" aria-label="Armor class ${n}"><svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1.5l9.5 3.4v8.1c0 6.2-4 10.6-9.5 13.5C6.5 23.600 2.500 19.200 2.500 13V4.900z"/></svg><b>${n}</b></span>`;
export function portrait(r, party, friend) {
  const sp = r.card && party[r.card], key = r.kind === "pc" ? "" : groupKey(r);
  const mine = sp && !r.alias ? imageFor("pc:" + r.card) : "";
  if (mine) return `<img src="${esc(mine)}" alt="">`;
  // A creature's own picture (shared by its group) shows unless the DM gave it a table name without choosing a group.
  const own = key && (!r.alias || r.grp) ? imageFor(key) : "";
  if (own) return `<img class="vcut" src="${esc(own)}" alt="">`;
  const img = sp && !r.alias ? portraitFor(sp.species) : "";
  if (img) return `<img src="${esc(img)}" alt="">`;
  const nm = shownName(r), h = friend ? 150 + hue(nm) % 90 : 340 + hue(base(nm)) % 40;
  return `<span class="vmono" style="--h:${h % 360}" aria-hidden="true">${esc(Array.from(base(nm))[0] || "?").toUpperCase()}</span>`;
}
// Picture with the layers the screen animates: hit reaction (.vsh) around the condition pose (.vimg), auras on top.
function picLayers(r, party, friend, T) {
  const fx = T.conds ? fxFor(r.conds, T.conc && r.conc) : { auras: [], bodies: [] };
  return `<div class="vsh"><div class="vimg ${fx.bodies.map(b => "b-" + b).join(" ")}">${portrait(r, party, friend)}</div></div>${fx.auras.map(a => `<span class="vaura a-${a}"></span>`).join("")}`;
}
// Conditions on the screen: up to two as words; more collapse into one icon with a count (the auras on the picture keep stacking).
const condChips = (r, T) => {
  if (!T.conds) return "";
  const items = r.conds.map(c => `${esc(c.n)}${T.condRounds && c.r != null ? " " + c.r : ""}`); if (T.conc && r.conc) items.push("Concentrating");
  if (items.length > 2 || items.join("").length > 16) return `<span class="vc vcmany" role="img" aria-label="${esc(items.join(", "))}">${fxIcon("active")}<b>${items.length}</b></span>`;
  return items.map(t => `<span class="vc">${t}</span>`).join("");
};
// Bloodied: a red outline on the box and blood over the name and bar, so nobody has to ask what is wrong.
const DRIPS_T = [[6, .5, 2.2, 0, 3.4], [15, .35, 1.4, 1.1, 2.6], [26, .55, 3, .4, 4.2], [39, .4, 1.8, 2, 3], [52, .5, 2.6, .8, 3.8], [64, .35, 1.3, 1.7, 2.8], [76, .55, 2.9, .2, 4], [88, .4, 1.7, 1.4, 3.2], [95, .35, 1.2, 2.3, 2.7]];
const DRIPS_B = [[9, 1.1, .9, 0, 3.1], [27, .8, .6, 1.2, 2.6], [47, 1.4, 1.1, .5, 3.6], [68, .9, .7, 1.8, 2.9], [86, 1.2, .9, .9, 3.3]];
// Bloodied: a red outline, blood running down from the top and welling up from the bottom. Nobody has to ask what is wrong.
const bloodied = (state, part) => state === "bloodied" || state === "down"
  ? `<i class="vblood${part ? " " + part : ""}" aria-hidden="true">${DRIPS_T.map(([x, w, l, d, t]) => `<b class="bd t" style="--x:${x}%;--w:${w}em;--l:${l}em;--d:${d}s;--s:${t}s"></b>`).join("")}${DRIPS_B.map(([x, w, h, d, t]) => `<b class="bd b" style="--x:${x}%;--w:${w}em;--l:${h}em;--d:${d}s;--s:${t}s"></b>`).join("")}</i>` : "";
const hpAttrs = r => `data-id="${esc(r.id)}" data-cur="${r.cur}" data-temp="${r.temp}" data-max="${r.hp}" data-out="${r.out ? 1 : 0}" data-kind="${r.kind === "pc" ? "pc" : "mon"}" data-xp="${r.xp || 0}"`;

function card(r, st, party, friend, T, dmx = false) {
  const state = dm.hpState(r), pct = Math.max(0, Math.min(100, Math.round(100 * r.cur / r.hp)));
  const tone = pct > 50 ? "ok" : pct > 25 ? "mid" : "low", mode = friend ? T.partyHp : T.foeHp, nums = mode === "numbers";
  const bar = mode !== "none", words = !friend && mode === "bloodied";
  const conds = condChips(r, T);
  const showAc = T.ac === "all" || (T.ac === "party" && friend);
  const label = `${shownName(r)}, ${nums ? `hit points ${r.cur} of ${r.hp}` : state === "bloodied" ? "bloodied" : state === "down" ? "down" : "in the fight"}`;
  const hp = nums ? `<b>${r.cur}</b>/${r.hp}${r.temp ? ` <em>+${r.temp}</em>` : ""}` : words && state === "bloodied" ? "Bloodied" : state === "down" ? "Down" : "&nbsp;";
  const open = dmx ? `<button type="button" class="vcard dmx ${friend ? "friend" : "foe"} s-${state}${r.id === st.turnId ? " turn" : ""}${r.hid ? " hid" : ""}" data-a="dmRowOpen" data-id="${esc(r.id)}" aria-label="${esc(label)}">` : `<article class="vcard ${friend ? "friend" : "foe"} s-${state}${r.id === st.turnId ? " turn" : ""}" ${K ? hpAttrs(r) + " " : ""}aria-label="${esc(label)}">`;
  return `${open}${bloodied(state)}
    <div class="vpic">${K ? picLayers(r, party, friend, T) : portrait(r, party, friend)}${state === "down" ? `<b class="vtag">Down</b>` : state === "out" ? `<b class="vtag">${friend ? "Out" : "Defeated"}</b>` : ""}</div>
    <div class="vname">${esc(shownName(r))}</div>${showAc ? acShield(r.ac) : ""}
    ${bar ? `<div class="vbar ${tone}" role="img" aria-label="${esc(label)}">${K ? `<s style="width:${pct}%"></s>` : ""}<i style="width:${pct}%;--hh:${hpHue(pct)}"></i>${r.temp && nums ? `<u style="width:${Math.min(100, Math.round(100 * r.temp / r.hp))}%"></u>` : ""}</div>` : ""}
    ${bar || state === "down" ? `<div class="vhp">${hp}</div>` : ""}
    ${conds || (dmx && r.hid) ? `<div class="vconds">${conds}${dmx && r.hid ? `<span class="vc hidc">Hidden</span>` : ""}</div>` : ""}${dmx ? "</button>" : "</article>"}`;
}

// Compact row for boss mode: portrait (with its armor class on the corner), then the name over the hit point bar.
function rowCard(r, st, party, friend, T) {
  const state = dm.hpState(r), pct = Math.max(0, Math.min(100, Math.round(100 * r.cur / r.hp))), tone = pct > 50 ? "ok" : pct > 25 ? "mid" : "low";
  const mode = friend ? T.partyHp : T.foeHp, nums = mode === "numbers", bar = mode !== "none", showAc = T.ac === "all" || (T.ac === "party" && friend);
  const conds = condChips(r, T);
  const label = `${shownName(r)}, ${nums ? `hit points ${r.cur} of ${r.hp}` : state === "bloodied" ? "bloodied" : state === "down" ? "down" : "in the fight"}`;
  const hp = nums ? `<b>${r.cur}</b>/${r.hp}${r.temp ? ` <em>+${r.temp}</em>` : ""}` : !friend && state === "bloodied" ? "Bloodied" : state === "down" ? "Down" : "";
  return `<article class="vrow ${friend ? "friend" : "foe"} s-${state}${r.id === st.turnId ? " turn" : ""}" ${hpAttrs(r)} aria-label="${esc(label)}">
    <div class="vpic">${picLayers(r, party, friend, T)}${state === "down" ? `<b class="vtag">Down</b>` : state === "out" ? `<b class="vtag">${friend ? "Out" : "Defeated"}</b>` : ""}</div>
    <div class="vrb">${bloodied(state)}<div class="vnrow"><div class="vname">${esc(shownName(r))}</div>${showAc ? acShield(r.ac, "inline") : ""}</div>${bar ? `<div class="vbar ${tone}" role="img" aria-label="${esc(label)}"><s style="width:${pct}%"></s><i style="width:${pct}%;--hh:${hpHue(pct)}"></i></div>` : ""}
      ${hp || conds ? `<div class="vhp">${hp}${conds ? `<span class="vconds">${conds}</span>` : ""}</div>` : ""}</div></article>`;
}

// One to three creatures sit side by side, bigger groups wrap into rows.
const cols = n => (n <= 1 ? 1 : n <= 3 ? n : n === 4 ? 2 : n <= 9 ? 3 : 4);
const rowsOf = n => Math.max(1, Math.ceil(n / cols(n)));

// opts.preview: a small copy for the TV tab (not fixed to the screen). The screen has no buttons: keys and a hidden corner do the work (dmactions.js).
export function renderDmView(app, opts = {}) {
  const prev = !!opts.preview; K = prev ? "prev" : "tv";
  try {
    const s = app.dmm, T = s.d.table;
    const raw = dm.stageOf(s.d.combat), hideOut = T.defeated === "hide";
    const st = raw && { ...raw, friends: hideOut ? raw.friends.filter(r => !r.out) : raw.friends, foes: hideOut ? raw.foes.filter(r => !r.out) : raw.foes };
    const attrs = `data-theme="${T.theme}" data-accent="${T.accent}" data-size="${T.size}" data-text="${T.text}" data-fxk="${K}" data-cid="${esc(s.d.combat ? s.d.combat.id : "")}" data-don="${T.death.on ? 1 : 0}" data-dstyle="${T.death.style}" data-dxp="${T.death.xp ? 1 : 0}" data-dms="${T.death.ms}"`;
    const boss = st && T.show.foes ? st.foes.find(r => r.boss && !r.out) || st.foes.find(r => r.boss) : null;
    const cls = "vstage fx" + (prev ? " prev" : "") + (st ? "" : " empty") + (boss ? " bossmode" : "");
    const msg = T.msg.on && (T.msg.title || T.msg.text) ? `<div class="vmsg" role="status"><div>${T.msg.title ? `<h2>${esc(T.msg.title)}</h2>` : ""}${T.msg.text ? `<p>${esc(T.msg.text).replace(/\n/g, "<br>")}</p>` : ""}</div></div>` : "";
    const root = body => `<div class="${cls}" ${attrs}>${body}${msg}${prev ? "" : `<span class="vcorner" aria-hidden="true"></span>`}</div>`;
    if (T.blank) return root(`<div class="vwait"></div>`);
    if (!st) return root(exploring(app, T));
    if (s.d.combat.over && T.show.party) return root(breakdown(app, T));
    return root(boss ? bossBoard(app, st, T, boss) : inner(app, st, T, false));
  } finally { K = ""; }
}

// No fight: the party alone, the way the table sees dungeon turns.
function exploring(app, T) {
  const s = app.dmm, rows = dm.partyRows(s.d);
  if (!rows.length || !T.show.party) return `<div class="vwait"><h1>No fight running</h1></div>`;
  const st = { turnId: "" };
  return `<header class="vtop"><div class="vround"><b>Exploring</b></div><div class="vnow"></div></header>
    <div class="vboard vexp" style="--tc:1fr"><section class="vside friend" style="--cols:${cols(rows.length)};--rows:${rowsOf(rows.length)}" aria-label="Party"><h2>Party<span>${rows.length}</span></h2>
      <div class="vgrid">${rows.map(r => card(r, st, s.d.party, true, T)).join("")}</div></section></div>`;
}

// After a fight: each hero with health at the start and now, and the XP each gets. The XP is already at the DM's pace; the screen never says so.
function breakdown(app, T) {
  const s = app.dmm, d = s.d, f = dm.fightResults(d), gp = dm.splitEven(d.rw.gp, dm.recipients(d).n).each;
  const hero = ({ r, lost, gets }) => {
    const card = r.card && d.party[r.card], pct = Math.max(0, Math.min(100, Math.round(100 * r.cur / r.hp)));
    const up = gets && card && (card.xp > 0 || card.level === 1) && dm.levelFor(card.xp + f.each, XP_TABLE) > card.level;
    const hp = lost > 0 ? `<b class="neg">-${lost} HP</b>` : lost < 0 ? `<b class="pos">+${-lost} HP</b>` : `<b>Unhurt</b>`;
    return `<article class="vres${r.cur <= 0 ? " down" : ""}" aria-label="${esc(r.name)}">
      <div class="vpic">${portrait(r, d.party, true)}</div><div class="vrbody"><div class="vname">${esc(r.name)}</div>
      <div class="vbar ${pct > 50 ? "ok" : pct > 25 ? "mid" : "low"}" role="img" aria-label="Hit points ${r.cur} of ${r.hp}"><i style="width:${pct}%;--hh:${hpHue(pct)}"></i></div>
      <div class="vrhp"><span>${r.start} to ${r.cur} of ${r.hp}</span>${hp}</div></div>
      <div class="vrxp">${gets ? `<b>+${f.each}</b><span>XP</span>${gp ? `<em>+${gp} gp</em>` : ""}${up ? `<i class="vlvl">Level up</i>` : ""}` : `<span>-</span>`}</div></article>`;
  };
  return `<header class="vtop"><div class="vround"><b>Fight over</b></div><div class="vnow">${f.count} defeated · Round ${f.round}</div></header>
    <div class="vboard vexp" style="--tc:1fr"><section class="vside friend vresl" aria-label="Results"><div class="vreslist">${f.heroes.map(hero).join("") || `<p class="vnone">No heroes</p>`}</div></section></div>`;
}

// The initiative wheel: whoever acts now sits at the pointer, the ones before and after curve away above and below. The ring turns on each turn (js/tvstage.js).
function wheel(st, T) {
  const n = st.order.length; if (!n) return "";
  const step = Math.min(24, 360 / n), items = st.order.map((r, i) => ({ r, p: i > n / 2 ? i - n : i })).filter(x => Math.abs(x.p) <= 4);
  return `<div class="vwheel" data-step="${step}" data-cur="${esc(st.turnId)}" style="--st:${step}deg"><ul class="vring" aria-label="Initiative order">${items.map(({ r, p }) =>
    `<li class="vw vo ${dm.isFriend(r) ? "friend" : "foe"}${r.id === st.turnId ? " now" : ""}${st.started && p === 1 ? " nx" : ""}" data-id="${esc(r.id)}" data-p="${p}" style="--p:${p}">${T.initNums ? `<span class="vi">${r.init == null ? "--" : r.init}</span>` : ""}<span class="vn">${esc(shownName(r))}</span></li>`).join("")}</ul></div>`;
}

// Boss mode: the boss in a big portrait that moves more wildly as its hit points fall, the long boss bar under it,
// the party on one side and the rest of the enemies on the other. Everything about the anger is movement and scale (css vars), never a change of the picture.
function bossBoard(app, st, T, b) {
  const s = app.dmm, party = s.d.party, rg = rage(b.hp ? b.cur / b.hp : 0), state = dm.hpState(b);
  const pct = Math.max(0, Math.min(100, Math.round(100 * b.cur / b.hp))), nums = T.foeHp === "numbers", bar = T.foeHp !== "none";
  const others = st.foes.filter(r => r.id !== b.id), turnRow = s.d.combat.rows[s.d.combat.turn], hereNow = st.started && turnRow && !turnRow.hid ? turnRow : null;
  const conds = condChips(b, T);
  const vars = `--rg:${rg.lvl};--tilt:${rg.tilt};--jit:${rg.jit};--sc:${rg.sc};--per:${rg.period}s;--pul:${rg.pulse}s`;
  const strip = T.show.order ? `<ol class="vstrip" aria-label="Initiative order">${st.order.map(r => `<li class="vo ${dm.isFriend(r) ? "friend" : "foe"}${r.id === st.turnId ? " now" : ""}">${esc(shownName(r))}</li>`).join("")}</ol>` : "";
  const side = (list, friend, title) => list.length ? `<section class="vside ${friend ? "friend" : "foe"}" style="--cols:1;--rows:${list.length}" aria-label="${title}"><h2>${title}<span>${list.length}</span></h2><div class="vgrid">${list.map(r => rowCard(r, st, party, friend, T)).join("")}</div></section>` : `<section class="vside empty"></section>`;
  const label = `${shownName(b)}, ${nums ? `hit points ${b.cur} of ${b.hp}` : state === "bloodied" ? "bloodied" : state === "down" ? "down" : "boss"}`;
  return `<header class="vtop"><div class="vround">${T.show.round ? `Round <b>${st.round}</b>` : ""}</div><div class="vnow">${T.show.now ? (hereNow ? esc(shownName(hereNow)) : st.started ? "" : "Not started") : ""}</div></header>${strip}
    <div class="vbmain">${T.show.party ? side(st.friends, true, "Party") : `<section class="vside empty"></section>`}
      <div class="vboss s-${state} tier-${rg.tier} pers-${b.pers || "calm"}" ${hpAttrs(b)} style="${vars}" role="img" aria-label="${esc(label)}">
        <div class="vbossp"><div class="vrage"><div class="vjit">${picLayers(b, party, false, T)}</div></div>${state === "down" || state === "out" ? `<b class="vtag">${b.out ? "Defeated" : "Down"}</b>` : ""}</div>
      </div>${side(others, false, "Enemies")}</div>
    ${bar ? `<div class="vbossbar s-${state} tier-${rg.tier}" ${hpAttrs(b)} style="${vars}"><div class="vbn"><b>${esc(shownName(b))}</b>${conds ? `<span class="vconds">${conds}</span>` : ""}</div>
      <div class="vbb" role="img" aria-label="${esc(label)}">${bloodied(state, "bar")}<s style="width:${pct}%"></s><i style="width:${pct}%;--hh:${hpHue(pct)}"></i></div>${nums ? `<div class="vbh"><b>${b.cur}</b>/${b.hp}${b.temp ? ` <em>+${b.temp}</em>` : ""}</div>` : ""}</div>` : ""}`;
}

// The part both screens share: header (table screen only) and the three-column board.
function inner(app, st, T, dmx) {
  const s = app.dmm, party = s.d.party;
  const turnRow = s.d.combat.rows[s.d.combat.turn], hereNow = st.started && turnRow && !turnRow.hid ? turnRow : null;
  const idx = st.order.findIndex(r => r.id === st.turnId), next = st.started && st.order.length > 1 ? st.order[(idx < 0 ? 0 : idx + 1) % st.order.length] : null;
  const rowsHtml = st.order.length ? st.order.map(r => `<li class="vo ${dm.isFriend(r) ? "friend" : "foe"}${r.id === st.turnId ? " now" : ""}">${T.initNums ? `<span class="vi">${r.init == null ? "--" : r.init}</span>` : ""}<span class="vn">${esc(shownName(r))}</span></li>`).join("")
    : `<li class="vo"><span class="vn">Nobody left</span></li>`;
  const side = (list, friend, title) => `<section class="vside ${friend ? "friend" : "foe"}" style="--cols:${cols(list.length)};--rows:${rowsOf(list.length)}" aria-label="${title}"><h2>${title}<span>${list.length}</span></h2>
      <div class="vgrid">${list.map(r => card(r, st, party, friend, T, dmx)).join("") || `<p class="vnone">None</p>`}</div></section>`;
  const parts = [T.show.party && "1fr", T.show.order && "minmax(16em,26%)", T.show.foes && "1fr"].filter(Boolean);
  const mid = T.show.order ? `<section class="vmid" aria-label="Initiative order"><h2>Initiative</h2>${K ? wheel(st, T) : ""}<ol class="vlist">${rowsHtml}</ol>${T.show.next && next ? `<div class="vnext">Next <b>${esc(shownName(next))}</b></div>` : ""}</section>` : "";
  return (dmx ? "" : `<header class="vtop"><div class="vround">${T.show.round ? `Round <b>${st.round}</b>` : ""}</div><div class="vnow">${T.show.now ? (hereNow ? esc(shownName(hereNow)) : st.started ? "" : "Not started") : ""}</div></header>`) + `
    <div class="vboard" style="--tc:${parts.join(" ") || "1fr"}">
      ${T.show.party ? side(st.friends, true, "Party") : ""}${mid}${T.show.foes ? side(st.foes, false, "Enemies") : ""}
    </div>`;
}

// The DM's own board for the Combat tab: the same layout with the real numbers, every creature (hidden ones tagged), tap a portrait to edit it.
export function renderDmBoard(app) {
  const s = app.dmm, st = dm.stageOf(s.d.combat, { hidden: true }); if (!st) return "";
  const T = dm.cleanTable({ partyHp: "numbers", foeHp: "numbers", ac: "all", show: { next: true } }), real = r => ({ ...r, alias: "" });
  st.friends = st.friends.map(real); st.foes = st.foes.map(real); st.order = st.order.map(real);
  return `<div class="vstage dmb" data-theme="dark" data-accent="gold" data-size="m" data-text="m">${inner(app, st, T, true)}</div>`;
}
