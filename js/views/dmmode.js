// DM mode. Same shell as the character sheet (tab rail on a laptop, bottom bar on a phone, a status strip under the header).
// Five tabs: Party, Combat (board, list, screen), Bestiary, Encounters, Rewards. ASCII only.
import { esc, topbar, modalShell, ICONS } from "../ui.js";
import { XP_TABLE } from "../rules.js";
import * as dm from "../dmmode.js";
import { statBlock } from "./statblock.js";
import { renderDmRun, resChips } from "./dmrun.js";
import { renderDmView } from "./dmview.js";
import { renderDmSetup } from "./dmsetup.js";
import { imageFor } from "../dmimages.js";
import { groupKey, DTYPES, DTYPE_LIST } from "../tvfx.js";
import { portrait } from "./dmview.js";

export const dmUiDefault = () => ({ tab: "combat", csub: "run", side: "enemies", sel: "", adv: "", rlog: [], msg: "", confirm: "", q: "", mcr: "all", mtype: "", src: "all", limit: 40, cview: "work", add: false, qty: {}, pcOff: [] });
const PEOPLE = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.5 3.5 0 010 6.5M18 14c2 .6 3.3 2.4 3.6 6"/></svg>`;
const TV = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`;
export const DM_TABS = [["combat", "Combat", ICONS.sword], ["party", "Party", PEOPLE]];
// Combat sub-tabs. Run is the live workspace; the others were top-level tabs before.
export const COMBAT_SUBS = [["run", "Fight"], ["bestiary", "Bestiary"], ["xp", "XP results"]];
const OLD_TAB = { bestiary: "bestiary", encounters: "run", rewards: "xp" };
const AB_LABEL = { str: "Str", dex: "Dex", con: "Con", int: "Int", wis: "Wis", cha: "Cha" };
const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const fmt = n => Number(n).toLocaleString("en-US");

function ago(ts, now = Date.now()) {
  const m = Math.max(0, Math.round((now - ts) / 60000));
  if (m < 2) return "Just now";
  if (m < 90) return m + " min ago";
  const h = Math.round(m / 60); if (h < 36) return h + " h ago";
  return Math.round(h / 24) + " days ago";
}
const stale = ts => Date.now() - ts > 7 * 864e5;

let _confirm = "";
export const setConfirm = v => { _confirm = v || ""; };
const sure = (key, label, again = "Tap again") => (_confirm === key ? again : label);

// ------------------------------------------------------------------ the library's bestiary
const monCache = { src: null, byId: null };
export function monsterIndex(app) {
  const list = (app.library && app.library.monsters) || [];
  if (monCache.src !== list) { monCache.src = list; monCache.byId = new Map(list.map(m => [m.id, m])); }
  const mine = (app.dmm && app.dmm.d.mons) || [];
  return mine.length ? { get: id => mine.find(m => m.id === id) || monCache.byId.get(id) } : monCache.byId;
}
// A monster or a creature-book entry, in one shape for the list.
export function bestiary(app) {
  const s = app.dmm, out = [];
  if (s.ui.src !== "srd") s.d.creatures.forEach(c => out.push({ id: c.id, name: c.name, type: "", cr: c.cr, xp: c.xp, hp: c.hp, ac: c.ac, mine: true }));
  if (s.ui.src !== "srd") (s.d.mons || []).forEach(m => out.push({ id: "m:" + m.id, name: m.name, type: m.type || "", size: m.size, cr: m.cr, xp: m.xp, hp: m.hp, ac: m.ac, mine: true }));
  if (s.ui.src !== "mine") ((app.library && app.library.monsters) || []).forEach(m => out.push({ id: "m:" + m.id, name: m.name, type: m.type, size: m.size, cr: m.cr, xp: m.xp, hp: m.hp, ac: m.ac, mine: false }));
  return out;
}

// ------------------------------------------------------------------ shell
export function renderDmMode(app) {
  const s = app.dmm, ui = s.ui, d = s.d;
  if (ui.tab === "table" || ui.tab === "tv") ui.tab = "combat";
  if (OLD_TAB[ui.tab]) { ui.csub = OLD_TAB[ui.tab]; ui.tab = "combat"; }
  if (!DM_TABS.some(t => t[0] === ui.tab)) ui.tab = "combat";
  if (!COMBAT_SUBS.some(t => t[0] === ui.csub)) ui.csub = "run";
  if (ui.csub === "xp" && !d.combat) ui.csub = "run";
  const body = { party: partyTab, combat: combatTab }[ui.tab](app, s);
  const cards = Object.values(d.party), avg = cards.length ? Math.round(cards.reduce((a, c) => a + c.level, 0) / cards.length * 10) / 10 : null;
  const xp = dm.encounterXp(d);
  return `<div class="sheetview dmview">
    ${topbar(dm.readIndex().list.find(x => x.id === dm.activeId()).name, "Dungeon Master", { back: "goHome", backLabel: "Main menu", actions: [{ a: "dmCampOpen", label: "Campaigns", icon: "book" }] })}
    <main class="wrap page wide dmmode">
      <p class="dmsum2" aria-label="Table">${cards.length ? `<span><b>${cards.length}</b> ${cards.length === 1 ? "player" : "players"}</span><span>Level <b>${avg}</b></span>` : `<span>No players yet</span>`}${d.combat ? `<span>Round <b>${d.combat.round}</b></span>` : ""}${xp ? `<span><b>${fmt(xp)}</b> XP</span>` : ""}</p>
      ${ui.msg ? `<p class="small dmmsg" role="status">${esc(ui.msg)}</p>` : ""}
      ${body}
    </main>
    <nav class="tabs" aria-label="DM sections"><div class="in" style="grid-template-columns:repeat(${DM_TABS.length},1fr)">
      ${DM_TABS.map(([id, label, icon]) => `<button data-a="dmTab" data-v="${id}" ${ui.tab === id ? 'aria-current="page"' : ""}>${icon}<span>${label}</span>${id === "combat" && d.combat ? `<i class="newdot" aria-hidden="true"></i>` : ""}</button>`).join("")}
    </div></nav></div>`;
}

// ------------------------------------------------------------------ 1. party
function partyTab(app, s) {
  const cards = Object.values(s.d.party).sort((a, b) => a.name.localeCompare(b.name));
  const imp = `<div class="panel"><div class="panel-head"><h2>Import</h2></div><div class="panel-body stack">
      <label class="field"><span class="lab">Player codes, one per line</span><textarea class="f mono" id="dm-code" rows="3" placeholder="CRP1...." spellcheck="false"></textarea></label>
      <div class="btnrow"><button class="btn pri" data-a="dmImport">Import</button>
        <button class="btn" data-a="dmPickFile">Open file</button><input type="file" id="dm-file" accept=".json,application/json,text/plain" data-dmc-file hidden></div>
    </div></div>`;
  const addPc = `<div class="btnrow"><button class="btn" data-a="dmPcOpen">Add character</button><button class="btn" data-a="dmScreenOpen" aria-label="Table screen options">${ICONS.eye}Screen</button></div>`;
  if (!cards.length) return `<div class="empty"><h3>No party yet</h3><p>Players send a code from Edit character.</p></div>${addPc}${imp}`;
  const lv = cards.map(c => c.level);
  return `<div class="dmsum"><span><b>${cards.length}</b> ${cards.length === 1 ? "character" : "characters"}</span><span>Level <b>${Math.min(...lv)}${Math.max(...lv) !== Math.min(...lv) ? "-" + Math.max(...lv) : ""}</b></span>
      <span>Best passive Perception <b>${Math.max(...cards.map(c => c.pp))}</b></span><span>Lowest AC <b>${Math.min(...cards.map(c => c.ac))}</b></span></div>
    <div class="dmcards">${cards.map(c => card(c, s)).join("")}</div>
    <div class="btnrow" style="margin-top:12px"><button class="btn pri" data-a="dmPartyToCombat">Start combat with party</button><button class="btn" data-a="dmPcOpen">Add character</button></div>
    ${imp}`;
}
function card(c, s) {
  const pct = Math.round(100 * c.cur / c.hp);
  return `<article class="panel dmcard${c.dead ? " dead" : ""}" aria-label="${esc(c.name)}">
    <div class="panel-head"><div><h2>${esc(c.name)}</h2><div class="sub2">Level ${c.level} ${esc(c.cls)}${c.sub ? ", " + esc(c.sub) : ""}${c.species ? " · " + esc(c.species) : ""}</div></div>
      <span class="sub2${stale(c.at) ? " stale" : ""}">${c.dead ? "Dead · " : ""}${ago(c.at)}</span></div>
    <div class="panel-body">
      <div class="dmstats"><div><span>AC</span><b>${c.ac}</b></div><div><span>HP</span><b>${c.cur}/${c.hp}${c.temp ? `<i>+${c.temp}</i>` : ""}</b></div>
        <div><span>Speed</span><b>${c.speed}</b></div><div><span>Init</span><b>${sgn(c.init)}</b></div>
        <div><span>Perception</span><b>${c.pp}</b></div><div><span>Insight</span><b>${c.pi}</b></div><div><span>Invest.</span><b>${c.pinv}</b></div>${c.dc != null ? `<div><span>Spell DC</span><b>${c.dc}</b></div>` : ""}</div>
      <div class="dmbar" role="img" aria-label="Hit points ${c.cur} of ${c.hp}"><i class="${pct > 50 ? "ok" : pct > 25 ? "mid" : "low"}" style="width:${pct}%"></i></div>
      <div class="dmsaves">${Object.keys(AB_LABEL).map(a => `<span><em>${AB_LABEL[a]}</em> ${sgn(c.saves[a])}</span>`).join("")}</div>
      ${c.conds.length || c.exh || c.conc ? `<div class="dmchips">${c.conds.map(x => `<span class="chip dmchip">${esc(x)}</span>`).join("")}${c.exh ? `<span class="chip dmchip">Exhaustion ${c.exh}</span>` : ""}${c.conc ? `<span class="chip dmchip">Concentrating: ${esc(c.conc)}</span>` : ""}</div>` : ""}
      ${c.langs ? `<p class="sub2">Languages: ${esc(c.langs)}</p>` : ""}
      ${c.xp ? `<p class="sub2">${fmt(c.xp)} XP</p>` : ""}
      <div class="dmresrow"><button class="btn sm ghost" data-a="dmPcResToggle" data-id="${esc(c.id)}" aria-expanded="${s.ui.pcRes === c.id}">${ICONS.shield} Resistances${((s.d.pcfx || {})[c.id] || []).length ? " " + s.d.pcfx[c.id].length : ""}</button></div>${s.ui.pcRes === c.id ? resChips((s.d.pcfx || {})[c.id], "dmPcRes", `data-id="${esc(c.id)}"`) : ""}
      <div class="btnrow"><button class="btn sm" data-a="dmPcEdit" data-id="${esc(c.id)}">Edit</button><span class="dmpc-pic dmcard-pic">${portrait({ kind: "pc", name: c.name, card: c.id, conds: [] }, { [c.id]: c }, true)}</span><button class="btn sm" data-a="dmPcImg" data-id="${esc(c.id)}">${imageFor("pc:" + c.id) ? "Change image" : "Add image"}</button>${imageFor("pc:" + c.id) ? `<button class="btn sm ghost" data-a="dmPcImgDel" data-id="${esc(c.id)}">Remove image</button>` : ""}<button class="btn sm danger" data-a="dmCardRemove" data-id="${esc(c.id)}">${sure("card:" + c.id, "Remove", "Tap again to remove")}</button></div>
    </div></article>`;
}

// ------------------------------------------------------------------ 2. combat
function combatTab(app, s) {
  const ui = s.ui, cb = s.d.combat;
  if (ui.csub === "bestiary") return `<div class="dmph"><h2>Bestiary</h2><button class="btn sm" data-a="dmCsub" data-v="run">Back</button></div>${bestiaryTab(app, s)}`;
  if (ui.csub === "xp") return `<div class="dmph"><h2>XP results</h2><div class="btnrow"><button class="btn sm" data-a="dmCsub" data-v="run">Back to fight</button><button class="btn sm danger" data-a="dmCloseFight">${sure("closefight", "Close fight", "Tap again")}</button></div></div>${rewardsTab(app, s)}`;
  if (!cb) return `<div class="dmph"><h2>New fight</h2><button class="btn sm" data-a="dmScreenOpen" aria-label="Table screen options">Screen</button></div>${renderDmSetup(app, s)}`;
  return renderDmRun(app, s);
}

// ------------------------------------------------------------------ 3. bestiary
function bestiaryTab(app, s) {
  const ui = s.ui, all = bestiary(app), types = dm.monsterTypes(all);
  const found = dm.searchMonsters(all, { q: ui.q, cr: ui.mcr, type: ui.mtype }), shown = found.slice(0, ui.limit);
  const lib = ((app.library && app.library.monsters) || []).length;
  return `<div class="panel"><div class="panel-body stack">
      <div class="search">${ICONS.search}<input class="f" type="search" id="dm-q" value="${esc(ui.q)}" placeholder="Search creatures" autocomplete="off"></div>
      <div class="grid2"><label class="field"><span class="lab">Challenge</span><select class="f" data-dmf="mcr">${dm.CR_BANDS.map(b => `<option value="${b[0]}"${ui.mcr === b[0] ? " selected" : ""}>${b[1]}</option>`).join("")}</select></label>
        <label class="field"><span class="lab">Type</span><select class="f" data-dmf="mtype"><option value="">Any type</option>${types.map(t => `<option value="${esc(t)}"${ui.mtype === t ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label></div>
      <div class="seg" role="group" aria-label="Source">${[["all", "All"], ["srd", "SRD"], ["mine", "Mine"]].map(([k, l]) => `<button data-a="dmSrc" data-v="${k}" aria-pressed="${ui.src === k}">${l}</button>`).join("")}</div>
    </div></div>
    <div class="panel"><div class="panel-head"><h2>${found.length} ${found.length === 1 ? "creature" : "creatures"}</h2><button class="btn sm" data-a="dmCreatureNew">New</button></div><div class="panel-body flush">
      ${shown.length ? shown.map(m => `<div class="rowline dmmrow"><button class="nm dmcname" data-a="dmMonOpen" data-id="${esc(m.id)}"><span>${esc(m.name)}${m.mine ? `<i class="tag">Mine</i>` : ""}</span>
          <span class="sub2">CR ${esc(m.cr || "?")}${m.type ? " · " + esc(m.type) : ""} · ${fmt(m.xp)} XP · AC ${m.ac} · HP ${m.hp}</span></button>
        <button class="btn sm" data-a="dmPickAddId" data-id="${esc(m.id)}" aria-label="Add ${esc(m.name)} to encounter">Add</button></div>`).join("")
      : `<p class="sub2" style="padding:12px 16px">${!lib && ui.src !== "mine" ? "The bestiary comes with the rules." : "No matches."}</p>`}
    </div></div>
    ${found.length > shown.length ? `<button class="btn block" data-a="dmMore">Show more (${found.length - shown.length})</button>` : ""}`;
}

// ------------------------------------------------------------------ 5. rewards
export function rewardPlan(d) {
  const cb = d.combat, fromFight = dm.defeatedXp(cb), base = fromFight + d.rw.xp, total = dm.adjXp(d, base), rec = dm.recipients(d);
  const xp = dm.splitEven(total, rec.n), gp = dm.splitEven(d.rw.gp, rec.n);
  const people = rec.cards.map(c => {
    const paid = !!(cb && cb.paid), known = c.xp > 0 || c.level === 1, after = paid ? c.xp : c.xp + xp.each;
    return { c, known, paid, up: known ? dm.levelFor(after, XP_TABLE) : c.level, after };
  });
  return { fromFight, base, mult: dm.xpMult(d), count: dm.defeatedCount(cb), total, xp, gp, n: rec.n, people, paid: !!(cb && cb.paid) };
}
export function rewardTable(p, d) {
  return `<div class="dmbtable"><div><span>Defeated</span><b>${p.count}</b></div><div><span>Combat XP</span><b>${fmt(p.fromFight)}</b></div><div><span>Total XP</span><b>${fmt(p.total)}</b></div><div><span>Pace</span><b>${esc(dm.XP_MODES.find(m => m[2] === p.mult)[1])}</b></div><div><span>Gold</span><b>${fmt(d.rw.gp)}</b></div></div>`;
}
export function rewardEach(p, s) {
  const ask = s.ui.confirm === "rwapply";
  return `<div class="panel-head"><h2>Each character</h2><span class="btnrow"><button class="btn sm" data-a="dmRwCopy">Copy summary</button>${p.paid ? `<span class="chip dmchip">XP applied</span>` : `<button class="btn sm pri" data-a="dmRwApply"${p.people.some(x => x.known) ? "" : " disabled"}>${ask ? "Tap again" : "Apply to party"}</button>`}</span></div><div class="panel-body flush">
      <div class="rowline"><span class="nm">Per character<span class="sub2">${p.xp.left || p.gp.left ? `Left over: ${fmt(p.xp.left)} XP, ${fmt(p.gp.left)} gp` : "Nothing left over"}</span></span><b>${fmt(p.xp.each)} XP · ${fmt(p.gp.each)} gp</b></div>
      ${p.people.map(({ c, known, up, paid }) => `<div class="rowline"><span class="nm">${esc(c.name)}<span class="sub2">Level ${c.level}${known ? "" : " · XP not sent"}</span></span>${up > c.level ? `<span class="chip dmchip dmup">Level ${up}</span>` : `<span class="sub2">${known ? fmt(c.xp + (paid ? 0 : p.xp.each)) + " XP" : ""}</span>`}</div>`).join("")}
    </div>`;
}
function rewardsTab(app, s) {
  const d = s.d, p = rewardPlan(d), party = Object.values(d.party).sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="panel"><div class="panel-head"><h2>Reward</h2></div><div class="panel-body stack">
      <div id="dm-rw-tbl">${rewardTable(p, d)}</div>
      <div class="choice-row"><span class="lab">XP pace</span><div class="seg" role="group" aria-label="XP pace">${dm.XP_MODES.map(([v, l]) => `<button data-a="dmXpMode" data-v="${v}" aria-pressed="${(d.opts.xpMode || "normal") === v}">${l}</button>`).join("")}</div></div>
      <div class="grid2"><label class="field"><span class="lab">Bonus XP</span><input class="f num" type="number" inputmode="numeric" min="0" data-dmf="rwxp" value="${d.rw.xp || ""}" placeholder="0"></label>
        <label class="field"><span class="lab">Gold</span><input class="f num" type="number" inputmode="numeric" min="0" data-dmf="rwgp" value="${d.rw.gp || ""}" placeholder="0"></label></div>
      ${party.length ? `<p class="lab" style="margin-top:4px">Shared by</p><div class="dmchips">${party.map(c => `<button class="chip chipbtn" data-a="dmRwSkip" data-id="${esc(c.id)}" aria-pressed="${!d.rw.skip.includes(c.id) && !c.dead}" ${c.dead ? "disabled" : ""}>${esc(c.name)}</button>`).join("")}</div>`
        : `<div class="grid2"><label class="field"><span class="lab">Characters</span><input class="f num" type="number" inputmode="numeric" min="1" max="12" data-dmf="encn" value="${d.enc.n}"></label></div>`}
    </div></div>
    <div class="panel" id="dm-rw-out">${rewardEach(p, s)}</div>`;
}

// ------------------------------------------------------------------ combat > screen (what the table screen shows)
const seg = (k, v, opts) => `<div class="seg" role="group" aria-label="${k}">${opts.map(([val, l]) => `<button data-a="dmTblSet" data-k="${k}" data-v="${val}" aria-pressed="${v === val}">${l}</button>`).join("")}</div>`;
const seg2 = (k, cur, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-a="dmDeath" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join("")}</div>`;
const tog = (k, on, label) => `<div class="tbrow"><span>${label}</span><button class="chip chipbtn" data-a="dmTblTog" data-k="${k}" aria-pressed="${on}">${on ? "On" : "Off"}</button></div>`;
const choice = (label, control) => `<div class="tbrow"><span>${label}</span>${control}</div>`;
export function screenView(app, s) {
  const T = s.d.table, cb = s.d.combat;
  const rows = cb ? cb.rows : [];
  const swatch = [["gold", "#e8b84f"], ["teal", "#4fc3b0"], ["crimson", "#d8493f"], ["violet", "#a58be8"]];
  return `<div class="tblgrid"><div class="stack">
      <div class="btnrow"><button class="btn pri" data-a="dmViewOpen">Open here</button><button class="btn" data-a="dmViewWindow">New window</button>
        <button class="btn${T.blank ? " pri" : ""}" data-a="dmTblTog" data-k="blank" aria-pressed="${T.blank}">Blank</button></div>
      <div class="vprevbox" aria-label="Preview">${renderDmView(app, { preview: true })}</div>
      <p class="dmkeys" aria-label="Screen keys"><span><kbd>Esc</kbd> Exit</span><span><kbd>F</kbd> Full screen</span><span><kbd>Space</kbd> Next turn</span><span><kbd>Double tap</kbd> Top left exits</span></p>
      <div class="panel"><div class="panel-head"><h2>Push message</h2>${T.msg.on ? `<span class="chip dmchip">Showing</span>` : ""}</div><div class="panel-body stack">
        <label class="field"><span class="lab">Title</span><input class="f" id="tb-mt" maxlength="80" value="${esc(T.msg.title)}" autocomplete="off"></label>
        <label class="field"><span class="lab">Text</span><textarea class="f" id="tb-mx" rows="3" maxlength="600">${esc(T.msg.text)}</textarea></label>
        <div class="btnrow"><button class="btn pri" data-a="dmMsgPush">Push to screen</button><button class="btn" data-a="dmMsgClear" ${T.msg.on ? "" : "disabled"}>Clear</button></div>
      </div></div></div>
    <div class="stack">
      <div class="panel"><div class="panel-head"><h2>Show</h2></div><div class="panel-body">
        ${tog("show.party", T.show.party, "Party")}${tog("show.foes", T.show.foes, "Enemies")}${tog("show.order", T.show.order, "Initiative")}${tog("initNums", T.initNums, "Initiative numbers")}
        ${tog("show.round", T.show.round, "Round")}${tog("show.now", T.show.now, "Current creature")}${tog("show.next", T.show.next, "Next up")}
        ${tog("conds", T.conds, "Conditions")}${tog("condRounds", T.condRounds, "Rounds left")}${tog("conc", T.conc, "Concentration")}</div></div>
      <div class="panel"><div class="panel-head"><h2>Health</h2></div><div class="panel-body">
        ${choice("Party", seg("partyHp", T.partyHp, [["numbers", "Numbers"], ["bar", "Bar"], ["none", "None"]]))}
        ${choice("Enemies", seg("foeHp", T.foeHp, [["bloodied", "Bloodied"], ["bar", "Bar"], ["numbers", "Numbers"], ["none", "None"]]))}
        ${choice("Armor class", seg("ac", T.ac, [["off", "Off"], ["party", "Party"], ["all", "All"]]))}
        ${choice("Defeated", seg("defeated", T.defeated, [["dim", "Dim"], ["hide", "Hide"]]))}</div></div>
      <div class="panel"><div class="panel-head"><h2>Look</h2></div><div class="panel-body">
        ${choice("Theme", seg("theme", T.theme, [["dark", "Dark"], ["parchment", "Parchment"]]))}
        ${choice("Accent", `<div class="tbsw" role="group" aria-label="Accent">${swatch.map(([k, c]) => `<button data-a="dmTblSet" data-k="accent" data-v="${k}" style="background:${c}" aria-label="${k}" aria-pressed="${T.accent === k}"></button>`).join("")}</div>`)}
        ${choice("Text", seg("text", T.text, [["s", "S"], ["m", "M"], ["l", "L"], ["xl", "XL"]]))}
        ${choice("Portraits", seg("size", T.size, [["s", "S"], ["m", "M"], ["l", "L"]]))}</div></div>
      <div class="panel"><div class="panel-head"><h2>Hit effects</h2></div><div class="panel-body">
        ${tog("snd", T.snd, "Hit sounds")}${tog("shk", T.shk, "Screen shake")}${tog("nums", T.nums, "Damage numbers")}</div></div>
      <div class="panel"><div class="panel-head"><h2>Low health</h2></div><div class="panel-body">
        ${choice("Pulse and rage", `<span class="seg" role="group" aria-label="Low health pulse and rage"><button data-a="dmCalm" aria-pressed="${!(s.d.opts && s.d.opts.calm)}">On</button><button data-a="dmCalm" aria-pressed="${!!(s.d.opts && s.d.opts.calm)}">Off</button></span>`)}</div></div>
      <div class="panel"><div class="panel-head"><h2>Defeat animation</h2></div><div class="panel-body">
        ${choice("Play", seg2("on", T.death.on ? "1" : "0", [["1", "On"], ["0", "Off"]]))}
        ${choice("Style", seg2("style", T.death.style, [["burst", "Burst"], ["shatter", "Shatter"], ["fade", "Fade"]]))}
        ${choice("XP popup", seg2("xp", T.death.xp ? "1" : "0", [["1", "On"], ["0", "Off"]]))}
        ${choice("Length", seg2("ms", String(T.death.ms), [["2200", "Short"], ["3200", "Normal"], ["4800", "Long"]]))}</div></div>
      <div class="panel"><div class="panel-head"><h2>Creatures</h2></div><div class="panel-body">
        ${rows.length ? rows.map(r => `<div class="tbrow"><span>${esc(r.name)}${r.alias ? ` <em class="sub2">as ${esc(r.alias)}</em>` : ""}</span><button class="chip chipbtn" data-a="dmRowHideId" data-id="${esc(r.id)}" aria-pressed="${!r.hid}" aria-label="${esc(r.name)} on table">${r.hid ? "Hidden" : "Shown"}</button></div>`).join("") : `<p class="sub2">No fight running.</p>`}</div></div>
    </div></div>`;
}

// ------------------------------------------------------------------ modals
// A character the DM types in: for a player who does not use the app. Saved as an ordinary party card.
function pcModal(app, s, m) {
  const old = m.card && s.d.party[m.card], v = k => old && old[k] != null ? old[k] : "";
  const f = (id, label, ph = "", val = "", num = true) => `<label class="field"><span class="lab">${label}</span><input class="f${num ? " num" : ""}" id="${id}" ${num ? 'type="number" inputmode="numeric"' : 'maxlength="60" autocomplete="off"'} placeholder="${ph}" value="${esc(val)}"></label>`;
  const classes = ((app.library && app.library.classes) || []).map(c => `<option value="${esc(c.name)}" data-hd="${c.hd || 8}"${old && old.cls === c.name ? " selected" : ""}>${esc(c.name)}</option>`).join("");
  const A = old && old.abil || {}, ab = [["str", "Str"], ["dex", "Dex"], ["con", "Con"], ["int", "Int"], ["wis", "Wis"], ["cha", "Cha"]];
  return modalShell(old ? "Edit character" : "Add character", `<div class="stack">
      <div class="grid3">${f("pc-name", "Name", "", v("name"), false)}<label class="field"><span class="lab">Class</span><select class="f" id="pc-cls"><option value="" data-hd="8">Other</option>${classes}</select></label>${f("pc-lv", "Level", "1", v("level"))}</div>
      <div class="grid3">${f("pc-ac", "AC", "10", v("ac"))}${f("pc-hp", "Max HP", "guess", v("hp"))}</div>
      <p class="sub2" id="pc-guess" aria-live="polite"></p>
      <details class="dmadv"${old && old.abil ? " open" : ""}><summary>Advanced entry</summary><div class="stack">
        <div class="grid3">${ab.map(([k, l]) => f("pc-" + k, l, k === "con" ? "13" : "10", A[k] != null ? A[k] : "")).join("")}</div>
        <div class="grid3">${f("pc-sp", "Speed", "30", v("speed"))}${f("pc-init", "Initiative", "Dex mod", v("init"))}${f("pc-pp", "Passive Perception", "Wis mod + 10", v("pp"))}</div>
        <div class="grid3">${f("pc-dc", "Spell DC", "", v("dc"))}</div></div></details>
      <div class="btnrow"><button class="btn pri" data-a="dmPcSave">${old ? "Save" : "Add"}</button></div></div>`);
}
export function renderDmModal(app) {
  const m = app.modal, s = app.dmm;
  if (m.type === "dmSend") return sendModal(m);
  if (m.type === "dmCamps") return campsModal(m);
  if (m.type === "dmCampName") return campNameModal(m);
  if (!s) return "";
  if (m.type === "dmRow") return rowModal(s, m);
  if (m.type === "dmCreature") return creatureModal(s, m);
  if (m.type === "dmMon") return monModal(app, s, m);
  if (m.type === "dmPc") return pcModal(app, s, m);
  if (m.type === "dmInit") return initModal(s);
  if (m.type === "dmQuick") return quickModal(app, s, m);
  if (m.type === "dmEdit") return editModal(app, s, m);
  if (m.type === "dmFights") return fightsModal(app, s);
  if (m.type === "dmScreen") return modalShell("Table screen", `<div class="dmscreenm">${screenView(app, s)}</div>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
  return "";
}
// Saved fights: save the running fight under a name, load one later (it replaces the current fight).
function fightsModal(app, s) {
  const d = s.d, cb = d.combat, ui = s.ui, live = cb && cb.rows.length;
  const when = t => t ? new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
  const list = (d.fights || []).map(f => {
    const nE = f.combat.rows.filter(r => !dm.isFriend(r) && !r.out).length, nP = f.combat.rows.filter(dm.isFriend).length;
    return `<div class="dmfr"><span class="dmfr-n"><b>${esc(f.name)}</b><span>${nP} players \u00b7 ${nE} enemies left \u00b7 Round ${f.combat.round} \u00b7 ${esc(when(f.at))}</span></span>
      <button class="btn sm pri" data-a="dmFightLoad" data-id="${esc(f.id)}">${ui.confirm === "fl:" + f.id ? "Replace fight?" : "Load"}</button>
      <button class="btn sm ghost" data-a="dmFightDel" data-id="${esc(f.id)}">${ui.confirm === "fd:" + f.id ? "Sure?" : "Delete"}</button></div>`;
  }).join("");
  return modalShell("Saved fights", `<div class="stack">
    ${live ? `<div class="dmsave"><label class="field"><span class="lab">Name</span><input class="f" id="dm-fname" maxlength="60" placeholder="Goblin cave, round 3" data-enter="dmFightSave"></label><button class="btn sm pri" data-a="dmFightSave">Save fight</button></div>` : ""}
    ${list || `<p class="sub2">None saved.</p>`}</div>`, `<button class="btn pri" data-a="closeModal">Done</button>`);
}
// Edit stats: this fight only, until Save as new monster.
function editModal(app, s, m) {
  const cb = s.d.combat, r = cb && cb.rows.find(x => x.id === m.id); if (!r) return "";
  const mon = r.mid ? monsterIndex(app).get(r.mid) : null, fx = t => ((r.fx || []).find(f => f.n === "Edited" && f.t === t) || {}).v || 0;
  const f = (id, label, val, ph = "") => `<label class="field"><span class="lab">${label}</span><input class="f num" id="${id}" type="number" inputmode="numeric" value="${val}" placeholder="${ph}"></label>`;
  return modalShell("Edit " + esc(r.name), `<div class="stack">
      <div class="grid3">${f("ed-hp", "Max HP", r.hp)}${f("ed-cur", "Current HP", r.cur)}${f("ed-ac", "AC", r.ac)}</div>
      <div class="grid3">${f("ed-init", "Initiative bonus", r.bonus)}${mon ? f("ed-atk", "Attack bonus", fx("atk"), "+0") + f("ed-dmg", "Damage bonus", fx("dmg"), "+0") : ""}</div>
      ${mon ? `<p class="sub2">Applies to this creature in this fight only.</p>` : ""}</div>`,
    `<button class="btn" data-a="closeModal">Cancel</button>${mon ? `<button class="btn" data-a="dmEditNew">Save as new monster</button>` : ""}<button class="btn pri" data-a="dmEditSave">Apply</button>`);
}
// Quick edit: tap anyone in the fight. Health, temp HP, hide, undo; every press is saved at once so the table screen follows.
function quickModal(app, s, m) {
  const cb = s.d.combat, r = cb && cb.rows.find(x => x.id === m.id); if (!r) return "";
  const pct = Math.round(100 * r.cur / r.hp), ui = s.ui;
  return modalShell(r.name, `<div class="stack dmq">
      <div class="dmhpbig"><b>${r.cur}</b><span>/${r.hp}${r.temp ? ` +${r.temp} temp` : ""}</span></div>
      <span class="dmbar" role="img" aria-label="Hit points ${r.cur} of ${r.hp}"><i style="width:${pct}%;--hh:${dm.hpHueOf(pct)}"></i></span>
      <div class="dmamt"><button class="iconbtn" data-a="dmAmt" data-n="-1" aria-label="Minus 1">${ICONS.minus}</button>
        <input class="f num" id="dm-amt" type="number" inputmode="numeric" min="0" placeholder="0" aria-label="Amount">
        ${[1, 5, 10, 20].map(n => `<button class="gloss-chip" data-a="dmAmt" data-n="${n}">+${n}</button>`).join("")}<button class="gloss-chip" data-a="dmAmt" data-n="0">Clear</button></div>
      <div class="dmgo2"><button class="btn danger" data-a="dmDamage">Damage</button><button class="btn pri" data-a="dmHeal">Heal</button><button class="btn sm" data-a="dmTemp">Temp HP</button></div>
      ${r.kind === "pc" ? "" : `<div class="dmdt" role="group" aria-label="Damage type">${DTYPE_LIST.map(k => `<button class="chip chipbtn" data-a="dmDtype" data-v="${k}" aria-pressed="${ui.dtype === k}" style="--c:${DTYPES[k].c}">${DTYPES[k].label}</button>`).join("")}</div>`}
      <div class="btnrow"><button class="btn sm" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}">${r.hid ? "Hidden from table" : "Hide from table"}</button>
        <button class="btn sm${r.out ? " pri" : ""}" data-a="dmOut" aria-pressed="${r.out}">${r.out ? "Out" : "Mark out"}</button>
        <button class="btn sm" data-a="dmRowOpen" data-id="${esc(r.id)}">Conditions and details</button></div>
    </div>`, `<button class="btn" data-a="dmEditOpen" data-id="${esc(r.id)}">Edit stats</button><button class="btn" data-a="dmUndo"${ui.undoN ? "" : " disabled"}>Undo${ui.undoN ? " (" + ui.undoN + ")" : ""}</button><button class="btn pri" data-a="closeModal">Done</button>`);
}
// Initiative sheet: every hero with a number box; each number goes to the fight (and the table screen) as it is typed.
function initModal(s) {
  const cb = s.d.combat; if (!cb) return "";
  const pcs = cb.rows.filter(r => r.kind === "pc" && !r.out), foes = cb.rows.filter(r => r.kind !== "pc" && r.init != null);
  const left = pcs.filter(r => r.init == null).length;
  return modalShell("Initiative", `<div class="stack">
      <div class="dminits">${pcs.map(r => `<label class="dminit-row"><span><b>${esc(r.name)}</b><small>Bonus ${sgn(r.bonus)}</small></span><input class="f num" type="number" inputmode="numeric" data-dminit data-id="${esc(r.id)}" value="${r.init == null ? "" : r.init}" placeholder="--" aria-label="Initiative, ${esc(r.name)}"></label>`).join("") || `<p class="sub2">No players in this fight.</p>`}</div>
      ${foes.length ? `<div><p class="lab">Rolled for enemies</p><div class="dmchips">${foes.slice().sort((a, b) => b.init - a.init).map(r => `<button class="chip chipbtn dmchip" data-a="dmHideRow" data-id="${esc(r.id)}" aria-pressed="${!!r.hid}" aria-label="${esc(r.name)} ${r.init}, ${r.hid ? "hidden" : "shown"} on table">${esc(r.name)} ${r.init}${r.hid ? " (hidden)" : ""}</button>`).join("")}</div></div>` : ""}
    </div>`, `<button class="btn pri" data-a="dmInitDone">${cb.started ? "Done" : left ? "Start anyway" : "Start fight"}</button>`);
}
function campsModal(m) {
  const ix = dm.readIndex(), rows = ix.list.slice().sort((a, b) => b.at - a.at).map(c => { const g = dm.campaignGlance(c);
    return `<div class="dmcamp${c.id === ix.active ? " on" : ""}"><button class="dmcamp-main press" data-a="dmCampPick" data-id="${esc(c.id)}"><b>${esc(c.name)}</b><span>${g.n} ${g.n === 1 ? "character" : "characters"}${c.id === ix.active ? " \u00b7 Open" : ""}</span></button>
      <button class="iconbtn" data-a="dmCampRename" data-id="${esc(c.id)}" aria-label="Rename ${esc(c.name)}">${ICONS.edit}</button>
      <button class="${_confirm === "camp" + c.id ? "btn sm danger" : "iconbtn"}" data-a="dmCampDelete" data-id="${esc(c.id)}" aria-label="Delete ${esc(c.name)}">${_confirm === "camp" + c.id ? "Delete?" : ICONS.trash}</button></div>`; }).join("");
  return modalShell("Campaigns", `<div class="stack dmcamps">${rows}</div>`, `<button class="btn pri" data-a="dmCampNew">New campaign</button>`);
}
function campNameModal(m) {
  return modalShell(m.id ? "Rename campaign" : "New campaign", `<label class="field"><span class="lab">Name</span><input class="f" id="dm-cname" maxlength="40" value="${esc(m.name || "")}" autocomplete="off"></label>`,
    `<button class="btn" data-a="${m.home ? "closeModal" : "dmCampOpen"}">Cancel</button><button class="btn pri" data-a="dmCampSave">Save</button>`);
}
function sendModal(m) {
  return modalShell("Send to DM", `<label class="field"><span class="lab">${esc(m.name)}, current stats</span><textarea class="f mono" id="dm-send" rows="5" readonly spellcheck="false" onfocus="this.select()">${esc(m.code)}</textarea></label>`,
    `<button class="btn" data-a="dmSendSave">Save file</button><button class="btn pri" data-a="dmSendCopy">Copy code</button>`);
}
function rowModal(s, m) {
  const cb = s.d.combat, r = cb && cb.rows.find(x => x.id === m.id); if (!r) return "";
  const has = n => r.conds.find(c => c.n === n);
  return modalShell(r.name, `<div class="stack">
      <div class="dmhpbig"><b>${r.cur}</b><span>/${r.hp}${r.temp ? ` +${r.temp} temp` : ""}</span></div>
      <label class="field"><span class="lab">Amount</span><input class="f num" id="dm-amt" type="number" inputmode="numeric" min="0" placeholder="0"></label>
      <div class="btnrow"><button class="btn danger" data-a="dmDamage">Damage</button><button class="btn" data-a="dmHeal">Heal</button><button class="btn" data-a="dmTemp">Temp HP</button></div>
      <p class="lab" style="margin-top:6px">Conditions</p>
      <label class="field"><span class="lab">Rounds (blank until removed)</span><input class="f num" id="dm-rounds" type="number" inputmode="numeric" min="1" max="99"></label>
      <div class="dmchips">${dm.CONDITIONS.map(n => { const c = has(n); return `<button class="chip chipbtn" data-a="dmCond" data-n="${n}" aria-pressed="${!!c}">${n}${c && c.r != null ? " " + c.r : ""}</button>`; }).join("")}</div>
      <div class="btnrow"><button class="btn${r.conc ? " pri" : ""}" data-a="dmConc" aria-pressed="${r.conc}">Concentrating</button><button class="btn${r.out ? " pri" : ""}" data-a="dmOut" aria-pressed="${r.out}">${r.kind === "pc" ? "Out of fight" : "Defeated"}</button>${r.kind === "pc" ? "" : `<button class="btn${r.ally ? " pri" : ""}" data-a="dmAlly" aria-pressed="${!!r.ally}">Ally</button>`}<button class="btn${r.hid ? " pri" : ""}" data-a="dmRowHide" aria-pressed="${!!r.hid}">Hide from table</button></div>
      ${r.mid ? `<button class="btn" data-a="dmMonOpen" data-id="m:${esc(r.mid)}">Stat block</button>` : ""}
      <p class="lab" style="margin-top:6px">Details</p>
      <div class="grid3"><label class="field"><span class="lab">Name</span><input class="f" id="dm-rn" maxlength="60" value="${esc(r.name)}"></label>
        <label class="field"><span class="lab">AC</span><input class="f num" id="dm-ra" type="number" inputmode="numeric" value="${r.ac}"></label>
        <label class="field"><span class="lab">Max HP</span><input class="f num" id="dm-rh" type="number" inputmode="numeric" value="${r.hp}"></label></div>
      <label class="field"><span class="lab">Initiative</span><input class="f num" id="dm-ri" type="number" inputmode="numeric" value="${r.init == null ? "" : r.init}" placeholder="--"></label>
      <label class="field"><span class="lab">Table name</span><input class="f" id="dm-ral" maxlength="40" value="${esc(r.alias)}" placeholder="${esc(r.name)}" autocomplete="off"></label>
      <label class="field"><span class="lab">Note</span><input class="f" id="dm-rt" maxlength="200" value="${esc(r.note)}"></label>
    </div>`, `<button class="btn danger" data-a="dmRowRemove">${sure("row", "Remove")}</button><button class="btn" data-a="dmRowSave">Save details</button><button class="btn pri" data-a="closeModal">Done</button>`);
}
function creatureModal(s, m) {
  const c = m.id ? s.d.creatures.find(x => x.id === m.id) : null, v = c || { name: "", cr: "", xp: "", hp: "", ac: "", init: 0, note: "" };
  return modalShell(c ? "Edit creature" : "New creature", `<div class="stack">
      <label class="field"><span class="lab">Name</span><input class="f" id="dc-n" maxlength="60" value="${esc(v.name)}" autocomplete="off"></label>
      <div class="grid2"><label class="field"><span class="lab">CR</span><select class="f" id="dc-cr" data-dmf="cr"><option value="">None</option>${dm.CRS.map(x => `<option value="${x}"${v.cr === x ? " selected" : ""}>${x}</option>`).join("")}</select></label>
        <label class="field"><span class="lab">XP</span><input class="f num" id="dc-xp" type="number" inputmode="numeric" min="0" value="${v.xp}"></label></div>
      <div class="grid3"><label class="field"><span class="lab">HP</span><input class="f num" id="dc-hp" type="number" inputmode="numeric" min="1" value="${v.hp}"></label>
        <label class="field"><span class="lab">AC</span><input class="f num" id="dc-ac" type="number" inputmode="numeric" min="0" value="${v.ac}"></label>
        <label class="field"><span class="lab">Init bonus</span><input class="f num" id="dc-in" type="number" inputmode="numeric" value="${v.init}"></label></div>
      <label class="field"><span class="lab">Note</span><input class="f" id="dc-nt" maxlength="300" value="${esc(v.note)}"></label>
      ${c && c.mid ? `<button class="btn" data-a="dmMonOpen" data-id="m:${esc(c.mid)}">Stat block</button>` : ""}
    </div>`, `${c ? `<button class="btn danger" data-a="dmCreatureDelete" data-id="${esc(c.id)}">${sure("cr:" + c.id, "Delete")}</button>` : ""}<button class="btn pri" data-a="dmCreatureSave" data-id="${c ? esc(c.id) : ""}">Save</button>`);
}

// A stat block as the rules print it: header, numbers, then traits, actions, reactions, legendary actions.
function monModal(app, s, m) {
  const id = String(m.id || ""), book = id.startsWith("m:") ? null : s.d.creatures.find(x => x.id === id);
  const mon = monsterIndex(app).get(id.startsWith("m:") ? id.slice(2) : book && book.mid);
  const name = mon ? mon.name : book ? book.name : "Creature";
  const foot = `<button class="btn" data-a="dmMonEnc">To encounter</button><button class="btn" data-a="dmMonCombat">To combat</button>${book ? "" : `<button class="btn pri" data-a="dmMonCopy">Copy to book</button>`}`;
  if (!mon) return modalShell(name, book ? `<p class="sub2">CR ${esc(book.cr || "?")} · ${fmt(book.xp)} XP · AC ${book.ac} · HP ${book.hp}</p>${book.note ? `<p>${esc(book.note)}</p>` : ""}` : `<p class="sub2">Not in the bestiary.</p>`, foot);
  const cb = s.d.combat, row = m.rowId && cb ? cb.rows.find(x => x.id === m.rowId) : null;
  const foot2 = row ? `<button class="btn" data-a="dmQuickOpen" data-id="${esc(row.id)}">HP and conditions</button><button class="btn" data-a="dmEditOpen" data-id="${esc(row.id)}">Edit stats</button><button class="btn pri" data-a="closeModal">Done</button>` : foot;
  return modalShell(row ? row.name : name, statBlock(app, s, mon, row), foot2, "monmodal");
}
