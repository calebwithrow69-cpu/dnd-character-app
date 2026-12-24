// Play Mode: everything you can do this turn in one list, grouped by the kind of action
// it takes. Laptop: sections rail | list | detail panel with a roll log. Phone: one column.
// Tap a name to read it; the button on the right does it. Buttons dim when something
// is missing (the action itself, a spell slot, a use) and tapping one says why.
import { osGuideBtn } from "./oneshot.js";
import { timeline, leftLabel, live, isOn } from "../duration.js";
import { esc, ICONS, formatText, hotbarToggle } from "../ui.js";
import { playEntries, playShow, levelTrack, SOURCES, favRef, favIndex, hitOf } from "../play.js";
import { COST_LABEL, staysOn } from "../combat.js";
import { detailFor } from "./sheet.js";

const GROUPS = [["Action", "Action"], ["Bonus", "Bonus Action"], ["Reaction", "Reaction"], ["Other", "Other"], ["Feat", "Feats"], ["Passive", "Passive"]];
const FILTERS = [["All", "All"], ["Action", "Action"], ["Bonus", "Bonus"], ["Reaction", "Reaction"], ["Avail", "Ready"]];
const PV = [["Action", "Action"], ["Bonus", "Bonus"], ["Reaction", "Reaction"], ["Spells", "Spells"], ["More", "More"]];
const pvOf = e => e.type === "spell" ? "Spells" : ["Action", "Bonus", "Reaction"].includes(grpOf(e)) ? grpOf(e) : "More";
export const SORTS = [["type", "Type"], ["level", "Level"], ["uses", "Uses left"], ["az", "A to Z"]];
export const phoneNow = () => typeof matchMedia === "function" && matchMedia("(max-width:759px)").matches;
const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
const CHECK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function typeIcon(e) {
  if (e.type === "attack") return e.id === "x:swap" ? ICONS.dice : e.ranged ? ICONS.bow : ICONS.sword;
  if (e.type === "spell") return e.level ? `<span class="lvb" title="Level ${e.level}">${e.level}</span>` : ICONS.bolt;
  if (e.type === "item") return e.src === "Scroll" ? ICONS.scroll : e.src === "Magic item" ? ICONS.star : ICONS.flask;
  if (e.type === "std") return ICONS.flag;
  if (e.type === "feat") return ICONS.book;
  return ICONS.star;
}
const TYPE_WORD = { attack: "Attack", spell: "Spell", feature: "Feature", feat: "Feat", item: "Item", std: "Standard action" };

function caption(e) {
  if (e.type === "attack") return e.src === "Attack" ? (e.id === "x:swap" ? "Weapon" : "Attack") : e.src;
  if (e.type === "spell") return (e.level ? ORD[e.level] + " level" : "Cantrip") + (e.conc ? " \u00b7 Conc." : "");
  if (e.type === "item") return e.src;
  if (e.type === "std") return "Standard action";
  if (e.type === "feat") return "Feat";
  const m = /^(.*) (\d+)$/.exec(e.src || "");
  return m ? `${m[1]} \u00b7 Lv ${m[2]}` : (e.src || "Feature");
}

function status(e, d, c) {
  if (e.res) return e.res.max != null ? `${e.res.cur}/${e.res.max}` : `${e.res.cur} ${esc(e.res.label)}`;
  if (e.type === "spell") {
    if (!e.level) return "At will";
    const info = d.spellInfo;
    if (!info) return "";
    const n = info.slots.reduce((t, r) => t + (r.level >= e.level ? Math.max(0, r.max - (c.spellcasting.slotsUsed[r.level - 1] || 0)) : 0), 0);
    return `${n} slot${n === 1 ? "" : "s"}`;
  }
  return "";
}
// A free switch or extra attack that belongs to your attacks (Reckless Attack, Nick) sits with the Actions.
const grpOf = e => e.cost === "Other" && (e.own || e.nick || e.swing || e.free) ? "Action" : e.cost;
const costWord = e => e.swing ? "One attack" : grpOf(e) !== e.cost ? "Free" : COST_LABEL[e.cost] || e.cost;
const verb = e => e.more ? `${e.more} left` : e.type === "attack" ? (e.id === "x:swap" ? "Swap" : "Attack") : e.type === "spell" ? "Cast" : e.strikes ? "Attack" : e.swapMode ? "Change" : staysOn(e) ? "Activate" : "Use";

function row(e, d, c, ctx, kid) {
  const active = ctx.on.has(e.id), dim = !!e.block && !active, sel = ctx.sel === e.id;
  const st = status(e, d, c), open = ctx.open.has(e.id), kids = e.kids || [];
  const toggle = "";
  const go = e.type === "feat"
    ? (kids.length ? `<button class="btn sm r-go" data-a="playFeat" data-id="${esc(e.id)}" aria-expanded="${open}">${open ? "Hide" : "Abilities"}</button>` : "")
    : e.cost === "Passive" ? ""
    : `<button class="btn sm ${dim ? "" : "pri"} r-go ${dim ? "dim" : ""}" data-a="playUse" data-id="${esc(e.id)}" ${dim ? `aria-disabled="true" aria-label="${esc(verb(e))} ${esc(e.name)}, unavailable: ${esc(e.block)}"` : `aria-label="${esc(verb(e))} ${esc(e.name)}"`}>${active ? "End" : verb(e)}</button>`;
  const html = `<div class="row ${e.cost.toLowerCase()} t-${e.type} ${dim ? "off" : ""} ${active ? "fxon" : ""} ${sel ? "sel" : ""} ${kid ? "kid" : ""}" data-row="${esc(e.id)}" data-cost="${grpOf(e)}">
    <button class="r-main" data-a="playSel" data-id="${esc(e.id)}" aria-label="${esc(e.name)}, ${costWord(e)}, ${TYPE_WORD[e.type] || "Feature"}${dim ? ", unavailable: " + esc(e.block) : ""}">
      <span class="r-ic" aria-hidden="true">${typeIcon(e)}</span>
      <span class="nmw"><h4>${esc(e.name)}${e.conc ? `<span class="mk" title="Concentration">C</span>` : ""}${e.ritual ? `<span class="mk" title="Ritual">R</span>` : ""}${ctx.pins && ctx.pins(e) ? `<span class="pinmk" title="Favorite">${ICONS.star}</span>` : ""}</h4><span class="cap">${esc(caption(e))}${(ctx.fav && e.cost !== "Action") || grpOf(e) !== e.cost ? ` \u00b7 ${esc(costWord(e))}` : ""}</span></span>
      ${e.sub && (e.type === "attack" || e.type === "spell" || e.type === "item") ? `<span class="sm">${esc(e.sub)}</span>` : `<span class="sm"></span>`}
      <span class="st">${st}</span>
    </button><span class="go">${toggle}${go}</span>
    ${dim ? `<span class="why">${esc(e.block)}</span>` : ""}</div>`;
  if (e.type === "feat" && open && kids.length) return html + `<div class="kids">${kids.map(k => row(k, d, c, ctx, true)).join("")}</div>`;
  return html;
}

// Great Weapon Master: shown only when it applies (feat taken and a Heavy weapon in the bag).
function gwmRow(app, c) {
  if (!c.feats.includes("Great Weapon Master") || !c.inventory.some(i => /heavy/i.test((i.weapon && i.weapon.props) || ""))) return "";
  return `<div class="panel" style="margin:10px 0"><div class="panel-body" style="padding:0 14px"><div class="setrow"><div class="setinfo"><div class="setlabel">Great Weapon Master</div><div class="sethint">On: Heavy weapon attacks add your Proficiency Bonus to damage.</div></div>
    <button class="switch" role="switch" aria-checked="${app.gwm ? "true" : "false"}" aria-label="Great Weapon Master" data-a="togglePref" data-k="gwm"><i></i></button></div></div></div>`;
}

function slotsRail(c, d, part = "all") {
  const info = d.spellInfo;
  const slots = info && info.slots.length ? `<section><h3>Spell slots</h3><div class="res">${info.slots.map(r => {
    const used = c.spellcasting.slotsUsed[r.level - 1] || 0, left = r.max - used;
    return `<div class="r"><div class="n"><span>${r.pact ? "Pact " + ORD[r.level] : ORD[r.level]}</span><b>${left}/${r.max}</b></div><div class="pips">${Array.from({ length: r.max }, (_, i) =>
      `<button class="pip ${i < left ? "" : "used"}" data-a="toggleSlot" data-lvl="${r.level}" data-i="${i}" data-max="${r.max}" aria-label="${ORD[r.level]} level slot ${i + 1}, ${i < left ? "available" : "used"}"></button>`).join("")}</div></div>`;
  }).join("")}</div></section>` : "";
  const hd = c.hitDice || { total: 0, spent: 0, die: 8 }, hdLeft = hd.total - hd.spent;
  const hdRow = hd.total ? `<div class="r"><div class="n"><span>Hit dice d${hd.die}</span><b>${hdLeft}/${hd.total}</b></div>${hd.total <= 12 ? `<div class="pips">${Array.from({ length: hd.total }, (_, i) => `<span class="pip ${i < hdLeft ? "" : "used"}" aria-hidden="true"></span>`).join("")}</div>` : ""}</div>` : "";
  const inspRow = `<div class="r"><div class="n"><span>Heroic Inspiration</span><b>${c.inspiration ? "1/1" : "0/1"}</b></div><div class="pips"><button class="pip ${c.inspiration ? "" : "used"}" data-a="toggleInsp" aria-pressed="${!!c.inspiration}" aria-label="Heroic Inspiration, ${c.inspiration ? "have it" : "none"}"></button></div></div>`;
  const trk = (c.resources || []).map((r, i) => `<div class="r"><div class="n"><span>${esc(r.name)}</span><b>${r.max - r.used}/${r.max}</b></div>${r.max <= 8
    ? `<div class="pips">${Array.from({ length: r.max }, (_, k) => `<button class="pip ${k < r.max - r.used ? "" : "used"}" data-a="toggleResource" data-i="${i}" data-k="${k}" aria-label="${esc(r.name)} ${k + 1}, ${k < r.max - r.used ? "available" : "used"}"></button>`).join("")}</div>`
    : `<span class="stepper"><button data-a="resStep" data-i="${i}" data-n="1" aria-label="Use one">\u2212</button><b>${r.max - r.used}</b><button data-a="resStep" data-i="${i}" data-n="-1" aria-label="Regain one">+</button></span>`}</div>`).join("");
  const res = `<section><h3>Resources</h3><div class="res">${hdRow}${inspRow}${trk}</div></section>`;
  const rest = `<section class="pm-rest"><div class="btnrow"><button class="btn sm" data-a="openShortRest">Short rest</button><button class="btn sm" data-a="openLongRest">Long rest</button></div>
    <button class="linkbtn pm-lvl" data-a="classicSub" data-sub="features">Level ${c.level} \u00b7 Progression</button></section>`;
  return part === "none" ? "" : part === "slots" ? slots : part === "rest" ? res + rest : res + slots + rest;
}

export function trackHtml(app, c) {
  const trk = levelTrack(app, c), cur = app.playLv || c.level, node = trk.find(t => t.lv === cur) || trk[0];
  const tp = Math.max(0, Math.min(1, (c.level - 1) / (trk.length - 1)));
  const tip = t => `<span class="tip"><b>Level ${t.lv}</b>${t.features.length ? t.features.map(f => esc(f.name)).join(", ") + "<br>" : ""}${t.extra.slice(0, 4).map(esc).join("<br>")}</span>`;
  return `<div class="trackwrap"><div class="track" style="--tp:${tp};--n:${trk.length}" role="group" aria-label="Level progression">${trk.map(t => `<button class="tn ${t.lv <= c.level ? "done" : ""} ${t.lv === c.level ? "cur" : ""}" data-a="playLv" data-lv="${t.lv}" aria-pressed="${t.lv === cur}" aria-label="Level ${t.lv}, ${t.features.length} feature${t.features.length === 1 ? "" : "s"}${t.pbUp ? ", proficiency bonus increases" : ""}${t.spellUp ? ", new spell options" : ""}${t.lv > c.level ? ", not reached" : ""}"><span class="d">${t.lv}</span><span class="c">${t.features.length || "\u2013"}</span><span class="mk">${t.pbUp ? "<i class=\"p\">P</i>" : ""}${t.spellUp ? "<i class=\"s\">\u2726</i>" : ""}</span>${tip(t)}</button>`).join("")}</div></div>
    <div class="trk-read"><b>Level ${node.lv}</b> <span class="sub2">${node.lv > c.level ? "Unlocks at this level" : "Reached"} \u00b7 numbers under each level are features, <b>P</b> = proficiency bonus goes up, \u2726 = new spell options</span>
      <ul class="trk-ex">${node.extra.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      <div class="chips" style="margin:6px 0 0">${node.features.map(f => `<button class="chip ptrk-f ${node.lv > c.level ? "locked" : ""}" data-a="showDetail" data-kind="${f.kind}" data-name="${esc(f.name)}" data-from="${esc(f.from)}">${esc(f.name)}</button>`).join("") || `<span class="sub2">No new class features at this level.</span>`}</div></div>`;
}

export function favBtn(c, e) {
  const f = favRef(e);
  return f ? hotbarToggle(c, f.kind, f.ref, e.name, false) : "";
}

function sideHtml(app, c, d, e) {
  const log = (app.history || []).slice(0, 6).map(h => `<li><b>${esc(h.title)}</b><span>${esc(h.summary)}</span></li>`).join("") || `<li class="none">No rolls yet.</li>`;
  let body = `<p class="sub2" style="padding:20px 0">Select an entry to read it here.</p>`;
  if (e) {
    const active = isOn(c, e.id), dim = !!e.block && !active;
    const text = e.detail && e.detail.kind ? detailFor(app, e.detail.kind, e.detail.name, null, e.detail.from).body : formatText(e.text || "");
    const st = status(e, d, c);
    const act = e.type === "feat" || e.cost === "Passive" ? "" : `<button class="btn lg ${dim ? "" : "pri"} ${dim ? "dim" : ""}" data-a="playUse" data-id="${esc(e.id)}" ${dim ? 'aria-disabled="true"' : ""}>${active ? "End" : verb(e)}</button>`;
    const kids = (e.kids || []).map(k => `<div class="opt"><b>${esc(k.name)}</b><p>${esc(k.sub || "")}</p>${k.cost !== "Passive" ? `<button class="btn sm ${k.block ? "dim" : ""}" data-a="playUse" data-id="${esc(k.id)}" ${k.block ? 'aria-disabled="true"' : ""}>${verb(k)}</button>` : ""}</div>`).join("");
    body = `<div class="kick">${esc(caption(e))} \u00b7 <span class="tagc">${esc(costWord(e))}</span></div><div class="dethd"><h2>${esc(e.name)}</h2>${favBtn(c, e)}</div>
      ${(st || act) ? `<div class="usebox"><div>${st ? `<span class="sub2">Available</span><b class="num">${st}</b>` : ""}</div>${act}</div>` : ""}
      ${dim ? `<div class="tilewhy" role="note"><b>Can't use this right now</b><span>${esc(e.block)}</span></div>` : ""}
      ${kids ? `<div class="kidlist">${kids}</div>` : ""}
      <div class="stext">${text}</div>`;
  }
  return `<aside class="pm-side" aria-label="Details"><div class="det">${body}</div><div class="rlog"><h3>Roll log</h3><ul>${log}</ul></div></aside>`;
}

const KEYS = [["/", "Search"], ["J", "K", "Move"], ["Enter", "Use or activate"], ["N", "Next turn"], ["1", "2", "3", "Mark Action, Bonus Action, Reaction spent"]];
function keysBar() {
  return `<div class="pm-keys" aria-label="Keyboard shortcuts">${KEYS.map(k => `<span>${k.slice(0, -1).map(x => `<kbd>${x}</kbd>`).join("")} ${k[k.length - 1]}</span>`).join("")}</div>`;
}

export function playTab(app, c, d) {
  const show = playShow(app), q = (app.playQ || "").trim().toLowerCase();
  const phone = phoneNow(), pv = PV.some(x => x[0] === app.playView) ? app.playView : "Action";
  const filter = phone ? "All" : (app.playFilter || "All"), sortBy = [app.playSort, app.prefs && app.prefs.playSort].find(v => SORTS.some(x => x[0] === v)) || "type";
  const pinned = e => favIndex(c, e) >= 0;
  const onIds = new Set(live(c.active).map(a => a.id));
  const all = playEntries(app, c, d);
  const inShow = e => show[/^ft:/.test(e.id) ? "feat" : e.type];
  const pool = all.filter(inShow);
  const matches = e => (!phone || q || pvOf(e) === pv) && (filter === "All" || (filter === "Avail" ? (!e.block && e.cost !== "Passive") : grpOf(e) === filter))
    && (!q || (e.name + " " + (e.sub || "") + " " + e.src).toLowerCase().includes(q) || (e.kids || []).some(k => k.name.toLowerCase().includes(q)));
  // Spells you have not prepared stay out of the list until asked for (Play > Not prepared); they are still found by search.
  const lazy = e => e.type === "spell" && /^Not prepared/.test(e.block || "") && !app.playBlocked && !q && !pinned(e);
  const hiddenN = pool.filter(e => matches(e) && lazy(e)).length;
  const shown = pool.filter(e => matches(e) && !lazy(e));
  const count = k => pool.filter(e => k === "All" ? true : k === "Avail" ? (!e.block && e.cost !== "Passive") : grpOf(e) === k).length;
  const rank = { attack: 0, spell: 1, feature: 2, feat: 3, item: 4, std: 5 };
  const left = e => e.res ? (e.res.max != null ? e.res.cur : 99) : 99;
  // Repeatable attacks lead, best attack bonus first; everything else keeps the type order.
  const byHit = (a, b) => { const x = hitOf(a), y = hitOf(b); return x == null && y == null ? 0 : x == null ? 1 : y == null ? -1 : y - x; };
  const tail = {
    type: (a, b) => byHit(a, b) || ((rank[a.type] || 0) - (rank[b.type] || 0)) || (a.level || 0) - (b.level || 0) || a.name.localeCompare(b.name),
    level: (a, b) => (a.level || 0) - (b.level || 0) || ((rank[a.type] || 0) - (rank[b.type] || 0)) || a.name.localeCompare(b.name),
    uses: (a, b) => (left(a) - left(b)) || a.name.localeCompare(b.name),
    az: (a, b) => a.name.localeCompare(b.name)
  }[sortBy];
  const free = e => !!e.own && grpOf(e) !== e.cost; // Reckless Attack goes above the attacks it changes
  const order = (a, b) => (onIds.has(b.id) - onIds.has(a.id)) || (!!a.block - !!b.block) || (free(b) - free(a)) || (pinned(b) - pinned(a)) || tail(a, b);
  const open = new Set(app.playFeatOpen || []);
  const passiveOpen = !!app.playPassive || filter === "Passive" || !!q;
  const flat = [];
  const ctxFor = sel => ({ on: onIds, sel, open, pins: pinned });
  // selection: the chosen row if it is still visible, else the first available one
  const bySpell = phone && pv === "Spells" && !q;
  // Favorites come first, in the player's own order, and are not repeated in the groups below.
  const favs = !q && (!phone || pv === "Action")
    ? pool.filter(e => pinned(e) && (phone || matches(e))).sort((a, b) => favIndex(c, a) - favIndex(c, b)) : [];
  const favIds = new Set(favs.map(e => e.id));
  const groupDefs = bySpell ? Array.from({ length: 10 }, (_, i) => [String(i), i ? ORD[i] + " level" : "Cantrips"]) : GROUPS;
  const inGroup = (e, k) => bySpell ? String(e.level || 0) === k : grpOf(e) === k;
  const vis = favs.concat(groupDefs.flatMap(([k]) => shown.filter(e => !favIds.has(e.id) && inGroup(e, k)).sort(order).flatMap(e => k === "Passive" && !passiveOpen ? [] : [e, ...(open.has(e.id) ? e.kids || [] : [])])));
  const selId = vis.some(e => e.id === app.playSel) ? app.playSel : (vis.find(e => !e.block && e.cost !== "Passive") || vis[0] || {}).id;
  const selE = vis.find(e => e.id === selId) || null;
  const ctx = ctxFor(selId);
  const favHtml = favs.length ? `<section class="pgrp favs"><div class="gh" id="pg-fav"><span>Favorites</span><span class="ct">${favs.length}</span></div>${favs.map(e => row(e, d, c, { ...ctx, fav: true })).join("")}</section>` : "";
  const groups = favHtml + groupDefs.map(([k, label]) => {
    const list = shown.filter(e => !favIds.has(e.id) && inGroup(e, k)).sort(order);
    if (!list.length) return "";
    flat.push([k, label, list.length]);
    const head = k === "Passive"
      ? `<button class="gh tg" id="pg-${k}" data-a="playPassive" aria-expanded="${passiveOpen}"><span>${label}</span><span class="ct">${list.length}</span></button>`
      : `<div class="gh" id="pg-${k}"><span>${label}</span><span class="ct">${list.length}</span></div>`;
    return `<section class="pgrp ${k.toLowerCase()}">${head}${k === "Passive" && !passiveOpen ? "" : list.map(e => row(e, d, c, ctx)).join("")}</section>`;
  }).join("");
  const unprepBar = hiddenN || app.playBlocked ? `<button class="gh tg unprep" data-a="playBlocked" aria-expanded="${!!app.playBlocked}"><span>Not prepared</span><span class="ct">${app.playBlocked ? pool.filter(e => e.type === "spell" && /^Not prepared/.test(e.block || "")).length : hiddenN}</span></button>` : "";
  const t = app.turn;
  const tk = (k, label, col) => `<button class="tk" style="--c:var(${col})" data-a="turnPip" data-k="${k}" aria-pressed="${!!t.spent[k]}" aria-label="${label} ${t.spent[k] ? "used" : "available"}"><i></i>${label}</button>`;
  const tracker = t.on
    ? `<div class="tracker" role="group" aria-label="This turn">${tk("Action", "Action", "--amber")}${tk("Bonus", "Bonus Action", "--green")}${tk("Reaction", "Reaction", "--blue")}
        ${t.round ? `<button class="tk stop" data-a="turnEnd" aria-label="End combat">${ICONS.stop}End combat</button><button class="tk next go" data-a="turnNext">${ICONS.play}Next turn</button><button class="tk" data-a="turnBack" ${t.round <= 1 ? "disabled" : ""} aria-label="Back one turn">Back</button><span class="rnd">Round <b>${t.round}</b></span>` : `<button class="tk next go" data-a="combatStart">${ICONS.play}Start combat</button>`}</div>${t.round ? timelineHtml(c) : ""}`
    : `<div class="tracker"><button class="tk next go" data-a="combatStart">${ICONS.play}Start combat</button></div>`;
  const trackerOut = phone && t.on && !t.round ? `<div class="tracker"><button class="tk next go" data-a="combatStart">${ICONS.play}Start combat</button></div>` : tracker;
  const keys = app.prefs.keys !== false;
  return `<div class="pm ${keys ? "withkeys" : ""}">
    <div class="pm-cmd">
      <div class="r pm-top">${trackerOut}${osGuideBtn(app)}
        <label class="srch"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/></svg><input id="pm-q" type="search" placeholder="Search" aria-label="Search abilities" value="${esc(app.playQ || "")}" autocomplete="off"><kbd>/</kbd></label>
        <div class="psm"><button class="btn sm showbtn" data-a="playShowMenu" aria-expanded="${!!app.playShowMenu}" aria-haspopup="true">Sort <b>${esc(SORTS.find(x => x[0] === sortBy)[1])}</b></button>
          ${app.playShowMenu ? `<div class="psm-menu" role="group" aria-label="Sort and show"><h3>Sort</h3>${SORTS.map(([k, l]) => `<button class="src" data-a="playSort" data-k="${k}" role="radio" aria-checked="${sortBy === k}" aria-pressed="${sortBy === k}"><span class="bx rad"></span>${l}</button>`).join("")}<h3>Show</h3>${SOURCES.map(([k, l]) => `<button class="src" data-a="playShow" data-k="${k}" role="checkbox" aria-checked="${show[k]}" aria-pressed="${show[k]}"><span class="bx">${CHECK}</span>${l} <b>${all.filter(e => (e.type === "std" ? "std" : e.type) === k).length}</b></button>`).join("")}</div>` : ""}</div></div>
      <div class="r pm-filter">${phone
        ? `<div class="fseg pvseg" role="group" aria-label="Section">${PV.map(([k, l]) => `<button class="fc" data-a="playView" data-k="${k}" aria-pressed="${pv === k}">${l} <b>${pool.filter(e => pvOf(e) === k).length}</b></button>`).join("")}</div>`
        : `<div class="fseg" role="group" aria-label="Filter by action type">${FILTERS.map(([k, l]) => `<button class="fc" data-a="playFilter" data-k="${k}" aria-pressed="${filter === k}">${l} <b>${count(k)}</b></button>`).join("")}</div>`}
      </div>
    </div>
    ${gwmRow(app, c)}
    <div class="pm-main">
      <aside class="pm-rail" aria-label="Resources">${slotsRail(c, d)}</aside>
      <div class="pm-list">
        <div class="pm-slots">${slotsRail(c, d, phone ? (pv === "Spells" ? "slots" : pv === "More" ? "rest" : "none") : "all")}</div>
        ${groups || (unprepBar ? "" : `<p class="muted small" style="padding:18px 0">Nothing matches. <button class="linkbtn" data-a="playClear">Reset filters</button></p>`)}${unprepBar}
        
      </div>
      ${sideHtml(app, c, d, selE)}
    </div>
    ${keys ? keysBar() : ""}
  </div>`;
}

// Effects that count down while a combat runs, soonest first.
function timelineHtml(c) {
  const tl = timeline(c); if (!tl.length) return "";
  return `<div class="fxtl" role="list" aria-label="Effect timers">${tl.map(x => `<button class="fxt ${x.left <= 1 ? "soon" : ""}" role="listitem" data-a="effectOpen" data-kind="${x.kind}" data-id="${esc(x.id)}"><span>${esc(x.name)}</span><b>${leftLabel(x.left)}</b></button>`).join("")}</div>`;
}
