// DM mode table screen: for a TV, a second window or a phone. Friendly side on the left, enemies on the right, initiative
// order in the middle; what shows is set in Screen options (state `d.table`). Wide screens show columns, narrow ones stack. ASCII only.
import { esc, fxIcon, ICONS } from "../ui.js";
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
// Enemies stand in name and number order, so "Goblin 2" keeps its place all fight; defeated ones go last.
const byName = l => l.slice().sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || shownName(a).localeCompare(shownName(b), "en", { numeric: true }));
// "Goblin Warrior 2" -> ["Goblin Warrior", "2"]: the number is what the players say, so it is drawn on its own and never cut off.
const split = r => { const m = shownName(r).match(/^(.*\S)\s+(\d{1,3})$/); return r.kind !== "pc" && m ? [m[1], m[2]] : [shownName(r), ""]; };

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
// Bloodied escalates in four steps as HP falls: 50%, 35%, 20%, 10% (or down). Each step beats a little faster and a little harder; nothing else moves.
export const bloodTier = (state, pct) => state === "down" ? 4 : state !== "bloodied" ? 0 : pct <= 10 ? 4 : pct <= 20 ? 3 : pct <= 35 ? 2 : 1;
const bloodied = (state, part, pct) => { const t = bloodTier(state, pct == null ? 50 : pct); return t ? `<i class="vblood t${t}${part ? " " + part : ""}" aria-hidden="true"></i>` : ""; };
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
  return `${open}${bloodied(state, "", pct)}
    <div class="vpic">${K ? picLayers(r, party, friend, T) : portrait(r, party, friend)}${state === "down" ? `<b class="vtag">Down</b>` : state === "out" ? `<b class="vtag">${friend ? "Out" : "Defeated"}</b>` : ""}</div>${split(r)[1] ? `<b class="vnum">${split(r)[1]}</b>` : ""}
    <div class="vname" style="--w:${Math.max(6, ...split(r)[0].split(/[\s-]+/).map(w => w.length))}">${esc(split(r)[0])}</div>${showAc ? acShield(r.ac) : ""}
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
    <div class="vpic">${picLayers(r, party, friend, T)}${state === "down" ? `<b class="vtag">Down</b>` : state === "out" ? `<b class="vtag">${friend ? "Out" : "Defeated"}</b>` : ""}</div>${split(r)[1] ? `<b class="vnum">${split(r)[1]}</b>` : ""}
    <div class="vrb">${bloodied(state, "", pct)}<div class="vnrow"><div class="vname">${esc(split(r)[0])}</div>${showAc ? acShield(r.ac, "inline") : ""}</div>${bar ? `<div class="vbar ${tone}" role="img" aria-label="${esc(label)}"><s style="width:${pct}%"></s><i style="width:${pct}%;--hh:${hpHue(pct)}"></i></div>` : ""}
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
    const st = raw && { ...raw, friends: hideOut ? raw.friends.filter(r => !r.out) : raw.friends, foes: byName(hideOut ? raw.foes.filter(r => !r.out) : raw.foes) };
    const attrs = `data-theme="${T.theme}" data-accent="${T.accent}" data-size="${T.size}" data-text="${T.text}" data-fxk="${K}" data-snd="${T.snd ? 1 : 0}" data-shk="${T.shk ? 1 : 0}" data-nums="${T.nums ? 1 : 0}" data-cid="${esc(s.d.combat ? s.d.combat.id : "")}" data-don="${T.death.on ? 1 : 0}" data-dstyle="${T.death.style}" data-dxp="${T.death.xp ? 1 : 0}" data-dms="${T.death.ms}"`;
    const boss = st && T.show.foes ? st.foes.find(r => r.boss && !r.out) || st.foes.find(r => r.boss) : null;
    const cls = "vstage fx" + (prev ? " prev" : "") + (st ? "" : " empty") + (boss ? " bossmode" : "") + (s.d.opts && s.d.opts.calm ? " calm" : "");
    const msg = T.msg.on && (T.msg.title || T.msg.text) ? `<div class="vmsg" role="status"><div>${T.msg.title ? `<h2>${esc(T.msg.title)}</h2>` : ""}${T.msg.text ? `<p>${esc(T.msg.text).replace(/\n/g, "<br>")}</p>` : ""}</div></div>` : "";
    const root = body => `<div class="${cls}" ${attrs}>${body}${msg}${prev ? "" : `<span class="vcorner" aria-hidden="true"></span>`}</div>`;
    if (T.blank) return root(`<div class="vwait"></div>`);
    if (!st) return root(exploring(app, T));
    if (s.d.combat.over && T.show.party) return root(breakdown(app, T));
    return root(boss ? bossBoard(app, st, T, boss) : inner(app, st, T, false));
  } finally { K = ""; }
}

// No fight: the party in dungeon order (the DM's turn too, when the campaign has one), with whose turn it is.
function exploring(app, T) {
  const s = app.dmm, d = s.d, ids = dm.walkList(d), players = ids.filter(id => id !== dm.DM_SEAT);
  if (!players.length || !T.show.party) return `<div class="vwait"><h1>No fight running</h1></div>`;
  const at = ids.includes(d.walk.at) ? d.walk.at : "", st = { turnId: at }, dmName = d.rules.dmName || "DM";
  const seat = id => id === dm.DM_SEAT
    ? `<article class="vcard vseat friend${at === id ? " turn" : ""}" aria-label="${esc(dmName)}"><div class="vpic"><i aria-hidden="true">${ICONS.flag}</i></div><div class="vname">${esc(dmName)}</div></article>`
    : card(dm.cardRow(d, d.party[id]), st, d.party, true, T);
  const now = !at || !T.show.now ? "" : at === dm.DM_SEAT ? dmName : d.party[at].name;
  return `<header class="vtop vxtop"><div class="vround"><b>Exploring</b>${at && T.show.round ? ` \u00b7 Round <b>${d.walk.n}</b>` : ""}</div><div class="vnow">${esc(now)}</div></header>
    <div class="vboard vexp" style="--tc:1fr"><section class="vside friend" style="--cols:${ids.length > 6 ? Math.ceil(ids.length / 2) : ids.length};--rows:${ids.length > 6 ? 2 : 1}" aria-label="Party"><h2>Party<span>${players.length}</span></h2>
      <div class="vgrid">${ids.map(seat).join("")}</div></section></div>`;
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
  return `<header class="vtop"><div class="vround"><b>Fight over</b></div><div class="vnow">${f.count} defeated \u00b7 Round ${f.round}</div></header>
    <div class="vboard vexp" style="--tc:1fr"><section class="vside friend vresl" aria-label="Results"><div class="vreslist">${f.heroes.map(hero).join("") || `<p class="vnone">No heroes</p>`}</div></section></div>`;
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
      <div class="vbb" role="img" aria-label="${esc(label)}">${bloodied(state, "bar", pct)}<s style="width:${pct}%"></s><i style="width:${pct}%;--hh:${hpHue(pct)}"></i></div>${nums ? `<div class="vbh"><b>${b.cur}</b>/${b.hp}${b.temp ? ` <em>+${b.temp}</em>` : ""}</div>` : ""}</div>` : ""}`;
}

// The part both screens share: header (table screen only) and the three-column board.
function inner(app, st, T, dmx) {
  const s = app.dmm, party = s.d.party;
  const turnRow = s.d.combat.rows[s.d.combat.turn], hereNow = st.started && turnRow && !turnRow.hid ? turnRow : null;
  const nxId = st.started && st.order.length > 1 ? st.order[1].id : "";
  // The list starts at the current turn; a thin line marks where the next round begins.
  const top = s.d.combat.rows.find(r => st.order.some(o => o.id === r.id)), wrapId = st.started && top && top.id !== st.order[0].id ? top.id : "";
  const rowsHtml = st.order.length ? st.order.map(r => { const fr = dm.isFriend(r), now = r.id === st.turnId, nm = split(r);
    return (r.id === wrapId ? `<li class="vrd"><span>Round ${st.round + 1}</span></li>` : "") + `<li class="vo ${fr ? "friend" : "foe"}${now ? " now" : ""}"${now ? ` aria-current="true"` : ""} data-id="${esc(r.id)}"><i class="vk" role="img" aria-label="${fr ? "Friend" : "Enemy"}">${fr ? ICONS.shield : ICONS.sword}</i><span class="vn"><span>${esc(nm[0])}</span>${nm[1] ? ` <b>${nm[1]}</b>` : ""}</span>${r.id === nxId && T.show.next ? `<em class="vtg">Next</em>` : ""}${T.initNums ? `<span class="vi">${r.init == null ? "--" : r.init}</span>` : ""}</li>`; }).join("")
    : `<li class="vo"><span class="vn">Nobody left</span></li>`;
  const side = (list, friend, title) => `<section class="vside ${friend ? "friend" : "foe"}" style="--cols:${cols(list.length)};--rows:${rowsOf(list.length)}" aria-label="${title}"><h2>${title}<span>${list.length}</span></h2>
      <div class="vgrid">${list.map(r => card(r, st, party, friend, T, dmx)).join("") || `<p class="vnone">None</p>`}</div></section>`;
  const parts = [T.show.party && "1fr", T.show.order && "minmax(16em,26%)", T.show.foes && "1fr"].filter(Boolean);
  const mid = T.show.order ? `<section class="vmid" aria-label="Initiative order"><h2>Initiative</h2><ol class="vlist" style="--n:${st.order.length}">${rowsHtml}</ol></section>` : "";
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
  return `<div class="vstage dmb${app.dmm.d.opts && app.dmm.d.opts.calm ? " calm" : ""}" data-theme="dark" data-accent="gold" data-size="m" data-text="m">${inner(app, st, T, true)}</div>`;
}
