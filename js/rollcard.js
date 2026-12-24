// Roll card: the interactive roll, top to bottom. 1 Attack (d20, advantage), 2 Bonuses & reactions (riders, rerolls),
// 3 Damage (one row per damage type, each with its own look and a burst when it lands), 4 Result (total, save).
// Finished steps fold into one line; upcoming steps stay visible and dim. A natural 20 or 1 still takes over the screen.
// The old stage in rollstage.js only plays plain (non-interactive) rolls now.
// ASCII only in this file: use \u escapes for symbols.
import { reducedMotion as reduced } from "./motion.js";
import { sfx, buzz } from "./sfx.js";
import { rollDie } from "./rules.js";
import { rollFormula } from "./dice.js";
import * as FX from "./rollfx.js";
import * as DT from "./damagetypes.js";

let root = null, pending = null, run = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = n => 1 + Math.floor(Math.random() * n);
const $ = s => root.querySelector(s);
const $$ = s => [...root.querySelectorAll(s)];
const sg = n => (n < 0 ? "\u2212 " : "+ ") + Math.abs(n);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const MODE_GLYPH = { normal: "\u00d71", resist: "\u00bd", vuln: "\u00d72", immune: "0" };

const DIE = '<div class="rs-die"><i class="rs-ring"></i><div class="rs-dw"><svg viewBox="0 0 100 100" aria-hidden="true"><polygon class="rs-pg" points="50,4 90,27 90,73 50,96 10,73 10,27"/><polygon class="rs-ln" points="50,24 78,68 22,68"/><path class="rs-ln" d="M50 24L10 27M50 24L90 27M50 24L50 4M78 68L90 27M78 68L90 73M78 68L50 96M22 68L10 27M22 68L10 73M22 68L50 96"/></svg><b class="rs-num"></b></div></div>';
const STEP = (id, title) => `<section class="rc-step" data-s="${id}" data-state="pend"><header><span class="rc-n"></span><b>${title}</b><span class="rc-sum"></span></header><div class="rc-body"></div></section>`;

function build() {
  if (root) return;
  root = document.createElement("div");
  root.className = "rstage rcard"; root.id = "rcard"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Roll"); root.hidden = true;
  root.innerHTML = '<div class="rs-scrim"></div><div class="rs-rays"></div><div class="rs-vig"></div><svg class="rs-cracks" preserveAspectRatio="none" aria-hidden="true"></svg>' +
    '<div class="rc-wrap"><div class="rc-head"><div class="rc-title"></div><div class="rc-sub"></div></div><div class="rc-info"></div>' +
    STEP("atk", "Attack") + STEP("add", "Bonuses &amp; reactions") + STEP("dmg", "Damage") + STEP("res", "Result") +
    '<div class="rc-foot"><button type="button" class="rs-btn rs-main"></button><button type="button" class="rs-btn ghost rs-done">Cancel</button></div></div>' +
    '<canvas class="rs-canvas" aria-hidden="true"></canvas><div class="rs-flash"></div><div class="rc-live sr-only" aria-live="polite"></div>';
  const atk = root.querySelector('[data-s="atk"] .rc-body');
  atk.innerHTML = '<div class="rc-weap" role="group" aria-label="Weapon" hidden></div><div class="rs-adv" role="group" aria-label="Roll mode"><button type="button" data-m="dis">Disadvantage</button><button type="button" data-m="normal">Normal</button><button type="button" data-m="adv">Advantage</button></div>' +
    '<div class="rs-dice">' + DIE + DIE.replace('class="rs-die"', 'class="rs-die rs-d2" hidden') + '</div><div class="rs-line"></div><div class="rs-banner"></div><div class="rs-note"></div><div class="rs-tap" hidden>Tap to continue</div><div class="rc-fxs"></div><div class="rc-lucky"></div>';
  root.querySelector('[data-s="add"] .rc-body').innerHTML = '<div class="rc-chips"></div>';
  root.querySelector('[data-s="dmg"] .rc-body').innerHTML = '<div class="rc-dc"></div><div class="rc-types"></div>';
  root.querySelector('[data-s="res"] .rc-body').innerHTML = '<div class="rc-atot" hidden><small>Attack roll</small><b></b></div><div class="rc-total"><small>Total</small><b>\u2014</b></div><div class="rc-save rs-sv"></div><div class="rs-tmp" hidden></div>';
  document.body.appendChild(root);
  FX.setCanvas($(".rs-canvas"));
  root.addEventListener("click", onClick);
  $(".rc-wrap").addEventListener("scroll", () => { const st = pending; if (st && st.dmgDone && !st.busy) paintFoot(st, !!st.spec.dmg, st.nat === "1" && !!st.spec.dmg); }, { passive: true });
}

// Long damage lists push the Result step below the footer. The card follows the list down, and Done / Close
// first bring an unseen Result into view; a tap right after the label changes is ignored, so a double tap cannot skip it.
const resEl = () => $('[data-s="res"]');
function resSeen() {
  const r = resEl(), f = $(".rc-foot"); if (!r || r.hidden || !f) return true;
  return r.getBoundingClientRect().bottom <= f.getBoundingClientRect().top + 6;
}
function showResult(st) {
  const w = $(".rc-wrap"), r = resEl(), f = $(".rc-foot"); if (!w || !r || r.hidden || !f) return;
  // how far the Result's bottom edge sits below the top of the footer, by real positions
  const over = r.getBoundingClientRect().bottom - f.getBoundingClientRect().top + 12;
  w.scrollTo({ top: Math.max(0, w.scrollTop + over), behavior: st && st.calm ? "auto" : "smooth" });
}
const armedNow = st => !!(st.armed && performance.now() < st.armed);
// true when the tap must not close the card yet
function holdClose(st) {
  if (armedNow(st)) return true;
  if (st.rolled && st.dmgDone && !resSeen()) { showResult(st); return true; }
  return false;
}

function onClick(e) {
  const t = e.target, st = pending; if (!st) return;
  const q = s => t.closest && t.closest(s);
  let b;
  if ((b = q(".rs-adv button"))) { setMode(b.dataset.m); return; }
  if ((b = q(".rc-weap button"))) { const go = st.opts.swap; if (go && !st.fired && !b.classList.contains("on")) { finish(false); go(b.dataset.id); } return; }
  if (q(".rs-main")) { main(); return; }
  if (q(".rs-done")) { if (st.rolled && holdClose(st)) return; finish(true); return; }
  if (st.waiting && q('[data-s="atk"]')) { release(st); return; }
  if (st.busy) return;
  if ((b = q(".rc-chips button, .rc-lucky button"))) { chip(b.dataset.k, b.dataset.id, b.dataset.v); return; }
  if ((b = q(".rc-mode"))) { cycleMode(+b.dataset.g); return; }
  if ((b = q(".rc-dd.pick"))) { pickDie(b.dataset); return; }
  if ((b = q(".rc-more"))) { st.open = st.open || {}; st.open[b.dataset.g] = !st.open[b.dataset.g]; drawRow(st, +b.dataset.g, false); return; }
  if ((b = q(".rs-tmp button"))) { if (st.opts.gainTemp && st.opts.gainTemp(+b.dataset.n)) { b.disabled = true; b.textContent = "Gained " + b.dataset.n + " temp HP"; } return; }
  if ((b = q('[data-s="atk"] header')) && st.rolled && st.spec.dmg) { st.openAtk = !st.openAtk; paint(); }
}

// "Advantage against spells" and the like: chips the player turns on when it applies (st.when).
const effAdv = st => st.lucky || (st.when && st.when.size) ? (st.adv === "dis" ? "normal" : "adv") : st.adv;
const dieEl = () => { const d = $$(".rs-die").find(x => !x.hidden && x.offsetParent !== null); return d || $(".rs-die"); };
const pt = () => { const r = dieEl().getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const ptOf = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const baseType = st => DT.normType(st.spec.dmg && st.spec.dmg.type);

// ---------- what the damage list holds ----------
function queuedRiders(st) {
  const sp = st.spec, out = [];
  (sp.riders.damage || []).forEach(r => { if (st.queued.has(r.id)) out.push(riderComp(st, r)); });
  return out;
}
function riderComp(st, r) {
  const t = st.qtype[r.id] || r.type || DT.inferType(r.label, r.note, baseType(st));
  return { id: r.id, src: r.label, dice: r.dice || "", flat: r.flat || 0, type: t, res: r.res, once: r.once };
}
function previewGroups(st) {
  const d = st.spec.dmg; if (!d) return [];
  const comps = DT.componentsOf(Object.assign({}, d, { type: d.label === "Healing" ? "healing" : d.type }), queuedRiders(st));
  const out = [];
  comps.forEach(c => { let g = out.find(x => x.type === c.type); if (!g) { g = { type: c.type, comps: [] }; out.push(g); } g.comps.push(c); });
  return out;
}
const plus = n => (n < 0 ? " \u2212 " + -n : " + " + n);
const formulaOf = (comps, crit) => comps.map(c => { const d = c.dice ? (crit ? c.dice.replace(/^(\d+)/, n => 2 * n) : c.dice) : ""; const f = c.flat ? (c.flat > 0 ? (d ? " + " : "") : " \u2212 ") + Math.abs(c.flat) : ""; return d + f; }).filter(Boolean).join(" + ") || "0";

// ---------- painting ----------
function setState(id, state) { const s = $(`[data-s="${id}"]`); if (s) s.dataset.state = state; }
function paint() {
  const st = pending; if (!st) return;
  const sp = st.spec, hasD = !!sp.dmg, hasAdd = !!(sp.riders.attack.length || sp.riders.damage.length || (sp.rerolls || []).length);
  const rolledD20 = !!sp.d20 && st.rolled, miss = st.nat === "1" && hasD;
  // which steps exist
  const vis = { atk: !!sp.d20, add: hasAdd && (!miss || (sp.rerolls || []).some(r => rrAvail(st, r))), dmg: hasD && !miss, res: hasD && !miss };
  Object.keys(vis).forEach(k => { $(`[data-s="${k}"]`).hidden = !vis[k]; });
  let n = 0; ["atk", "add", "dmg", "res"].forEach(k => { if (vis[k]) $(`[data-s="${k}"] .rc-n`).textContent = ++n; });
  // states
  if (sp.d20) setState("atk", !st.rolled ? "act" : hasD ? (st.openAtk ? "act" : "fin") : "act");
  setState("add", !vis.add ? "pend" : st.dmgDone ? "act" : (!sp.d20 || rolledD20) ? "act" : "pend");
  setState("dmg", st.dmgDone || !sp.d20 || rolledD20 ? "act" : "pend");
  setState("res", st.dmgDone ? "act" : "pend");
  $('[data-s="atk"] .rc-n').textContent = sp.d20 ? 1 : "";
  $('[data-s="atk"] b').textContent = hasD ? "Attack" : (sp.d20 && sp.d20.label) || "Roll";
  $('[data-s="atk"] .rc-sum').textContent = st.rolled && st.d20total != null ? `${st.pick}${sp.d20.mod ? " " + sg(sp.d20.mod) : ""}${st.atkExtra.map(x => plus(x.total)).join("")} = ${st.d20total}${st.vals && st.vals.length > 1 ? "  (" + st.vals.join(", ") + ")" : ""}` : "";
  // advantage / lucky only before the first roll
  const ready = !st.fired && !st.busy;
  $(".rs-adv").hidden = !(sp.d20 && ready) || !!sp.noAdv;
  $$(".rs-adv button").forEach(b => b.classList.toggle("on", b.dataset.m === st.adv));
  paintWeapons(st, ready);
  paintLucky(st, ready);
  // info (save DC and the like)
  paintInfo(st);
  if (!st.dmgDone && hasD) previewRows(st);
  paintChips(st);
  { const n = $$(".rc-chips .rs-chip:not(.ghost)").length; $('[data-s="add"] .rc-sum').textContent = n && !st.busy ? n + " available" : ""; const box = $(".rc-chips"); box.classList.toggle("pop", n > 0 && !st.addShown); if (n > 0 && !st.busy) st.addShown = true; $('[data-s="add"]').classList.toggle("nudge", n > 0 && !st.busy && !st.addNudged); if (n > 0 && !st.busy) st.addNudged = true; }
  paintFoot(st, hasD, miss);
  if (st.dmgDone) requestAnimationFrame(() => { if (pending !== st) return; if (!resSeen()) showResult(st); paintFoot(st, hasD, miss); });
  const two = !!sp.d20 && (!st.fired || st.two) && effAdv(st) !== "normal";
  if (!st.fired) { $(".rs-d2").hidden = !two; root.classList.toggle("two", two); }
  $(".rc-dc").hidden = !hasD || !(sp.dmg.save);
}
// Other weapons you could make this attack with (spec.weapons: [{ id, name, sub, on }]): offered until the first die is rolled.
function paintWeapons(st, ready) {
  const box = $(".rc-weap"), list = st.spec.weapons || []; box.textContent = ""; box.hidden = !ready || list.length < 2 || st.quick;
  if (box.hidden) return;
  list.forEach(w => { const b = el("button", "rs-chip" + (w.on ? " on" : "")); b.type = "button"; b.dataset.id = w.id; b.setAttribute("aria-pressed", String(!!w.on)); b.append(el("b", "", w.name), el("small", "", w.sub)); box.appendChild(b); });
}
function paintLucky(st, ready) {
  const box = $(".rc-lucky"); box.textContent = "";
  if (!ready || !st.spec.d20) return;
  (st.spec.riders.pre || []).forEach(r => {
    const b = el("button", "rs-chip" + (r.id === "lucky" && st.lucky ? " on" : "")); b.type = "button"; b.dataset.k = "pre"; b.dataset.id = r.id;
    const onNow = st.when && st.when.has(r.id); if (r.id !== "lucky" && onNow) b.classList.add("on"); b.setAttribute("aria-pressed", String(!!(onNow || (r.id === "lucky" && st.lucky))));
    b.append(el("b", "", r.id === "lucky" ? (st.lucky ? "Lucky: on" : r.label) : r.adv ? r.label + (onNow ? ": on" : ": Advantage") : "+ " + r.label), el("small", "", r.note || "")); box.appendChild(b);
  });
}
function paintInfo(st) {
  const box = $(".rc-info"); box.textContent = "";
  (st.spec.info || []).forEach(p => { const r = el("div", "rc-irow"); r.append(el("small", "", p.label), el("b", "", p.total), el("span", "", p.bd || "")); box.appendChild(r); });
  const sv = st.spec.dmg && st.spec.dmg.save;
  $(".rc-dc").textContent = sv ? `${sv.ab} save \u00b7 DC ${sv.dc} \u00b7 ${sv.half ? "Pass: half damage" : "Pass: no damage"}` : "";
}
function paintFoot(st, hasD, miss) {
  const main = $(".rs-main"), done = $(".rs-done"), sp = st.spec;
  const dice = () => /d\d/i.test([sp.dmg.dice, ...(sp.dmg.extras || []).map(x => x.dice), ...[...st.queued].map(id => (sp.riders.damage.find(r => r.id === id) || {}).dice)].join(" "));
  const verb = () => (sp.dmg.label === "Healing" ? (dice() ? "Roll healing" : "Apply healing") : dice() ? "Roll damage" : "Deal damage");
  let txt = "";
  if (st.waiting) txt = "Continue";
  else if (st.busy) txt = "";
  else if (!st.fired) txt = sp.d20 ? "Roll d20" : hasD ? verb() : "Roll";
  else if (sp.d20 && hasD && !st.dmgDone && !miss) txt = verb();
  else txt = st.dmgDone && !resSeen() ? "Show result" : "Done";
  if (txt !== st.lastTxt) { if (txt === "Done") st.armed = performance.now() + 450; st.lastTxt = txt; }
  main.hidden = !txt; main.textContent = txt;
  done.hidden = st.busy; done.textContent = st.rolled ? "Close" : "Cancel";
}
function paintChips(st) {
  const sp = st.spec, box = $(".rc-chips"); box.textContent = ""; if ($('[data-s="add"]').hidden || st.busy) return;
  const chipEl = (cls, k, id, title, note, v) => { const b = el("button", "rs-chip " + cls); b.type = "button"; b.dataset.k = k; b.dataset.id = id; if (v) b.dataset.v = v; b.append(el("b", "", title)); if (note) b.append(el("small", "", note)); box.appendChild(b); return b; };
  if (st.picking) {
    const r = (sp.rerolls || []).find(x => x.id === st.picking);
    box.appendChild(el("small", "rs-pickhd", `${r ? r.label : "Reroll"}: tap a die`));
    chipEl("ghost", "rrcancel", "x", "Cancel"); return;
  }
  if (st.typePick) {
    const r = (sp.riders.damage || []).find(x => x.id === st.typePick);
    box.appendChild(el("small", "rs-pickhd", `${r ? r.label : "Damage"}: pick a type`));
    ((r && r.types) || []).forEach(t => chipEl("typ", "type", st.typePick, DT.typeInfo(t).label, "", t));
    chipEl("ghost", "typecancel", "x", "Cancel"); return;
  }
  (sp.rerolls || []).filter(r => rrAvail(st, r)).forEach(r => chipEl("rr", "rr", r.id, "\u21bb " + r.label + (st.dmgDone ? (r.mode === "set" ? ": roll again" : ": reroll a die") : ": reroll the d20"), r.note));
  const atkList = st.rolled && !st.dmgDone && sp.d20 ? sp.riders.attack : [];
  const label = r => "+ " + r.label + (r.dice ? " " + r.dice : r.flat ? " " + (r.flat > 0 ? "+" : "") + r.flat : "");
  atkList.forEach(r => { const used = st.used[r.id] || (r.once && st.opts.onceUsed && st.opts.onceUsed(r.id)); const b = chipEl(used ? "used" : "", "attack", r.id, label(r), used && r.once ? "Used this turn" : r.note); b.disabled = !!used; });
  if (!sp.d20 || st.rolled) (sp.riders.damage || []).forEach(r => {
    const used = st.used[r.id] || (r.once && st.opts.onceUsed && st.opts.onceUsed(r.id)), q = st.queued.has(r.id);
    const ty = st.qtype[r.id] || r.type || ""; const tn = ty ? " \u00b7 " + DT.typeInfo(ty).label : "";
    const b = chipEl((used ? "used " : "") + (q ? "on" : ""), "damage", r.id, (q ? "\u2713 " : "+ ") + r.label + (r.dice ? " " + r.dice : r.flat ? " " + (r.flat > 0 ? "+" : "") + r.flat : "") + tn, used && r.once ? "Used this turn" : r.note);
    b.disabled = !!used;
  });
  if (!box.childElementCount) box.appendChild(el("small", "rs-pickhd", "Nothing to add"));
}

// ---------- damage rows ----------
function rowShell(g, idx, info) {
  const row = el("div", "rc-row t-" + (g.type || "none")); row.dataset.g = idx; row.style.setProperty("--tc", info.hue);
  const ic = el("span", "rc-ic"); ic.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${info.glyph}"/></svg>`;
  const mid = el("div", "rc-mid"); mid.append(el("b", "rc-tn", g.type ? info.label : "Damage"), el("span", "rc-src"), el("div", "rc-dice"), el("small", "rc-rn"));
  const val = el("div", "rc-val"); val.append(el("b", "rc-num", ""), el("button", "rc-mode", ""));
  row.append(ic, mid, val); return row;
}
function previewRows(st) {
  const box = $(".rc-types"), crit = st.nat === "20" || !!st.spec.crit, groups = previewGroups(st); box.textContent = "";
  const heal = st.spec.dmg.label === "Healing";
  groups.forEach((g, i) => {
    const info = DT.typeInfo(g.type), row = rowShell(g, i, info); row.classList.add("plan");
    row.querySelector(".rc-src").textContent = g.comps.map(c => c.src).filter((x, j, a) => a.indexOf(x) === j).join(" \u00b7 ");
    row.querySelector(".rc-dice").textContent = ""; row.querySelector(".rc-rn").textContent = crit ? "Critical hit: dice doubled" : "";
    const pre = row.querySelector(".rc-dice"); pre.classList.add("fm"); pre.textContent = formulaOf(g.comps, crit);
    row.querySelector(".rc-num").textContent = "?"; row.querySelector(".rc-mode").hidden = true;
    if (heal) row.querySelector(".rc-tn").textContent = "Healing";
    box.appendChild(row);
  });
}
function dieBtn(st, d, ref, calm, k) {
  const picking = !!st.picking && d.sign > 0 && !d.dropped;
  const b = el(picking ? "button" : "i", "rc-dd" + (d.crit ? " crit" : "") + (d.dropped ? " drop" : "") + (picking ? " pick" : ""));
  if (picking) { b.type = "button"; Object.assign(b.dataset, ref); }
  b.append(el("em", "", "d" + d.sides), el("strong", "", (d.sign < 0 ? "\u2212" : "") + d.value));
  b.setAttribute("aria-label", `${d.crit ? "Crit " : ""}d${d.sides}: ${d.value}${d.dropped ? ", dropped" : ""}`);
  if (!calm) b.style.animationDelay = Math.min(1, 0.05 * k) + "s";
  return b;
}
function drawRow(st, idx, animate) {
  const g = st.groups[idx]; if (!g) return;
  const info = DT.typeInfo(g.type); let row = st.rows[idx];
  if (!row) { row = rowShell(g, idx, info); st.rows[idx] = row; $(".rc-types").appendChild(row); }
  row.classList.remove("plan");
  const heal = st.spec.dmg.label === "Healing";
  row.querySelector(".rc-tn").textContent = heal ? "Healing" : g.type ? info.label : "Damage";
  row.querySelector(".rc-src").textContent = g.parts.map(p => p.c.src).filter((x, i, a) => a.indexOf(x) === i).join(" \u00b7 ");
  const box = row.querySelector(".rc-dice"); box.textContent = ""; box.classList.remove("fm");
  const dice = DT.diceOfGroup(g), flat = DT.flatOfGroup(g), big = dice.length > DT.BIG_POOL && !(st.open && st.open[idx]) && !st.picking;
  if (big) {
    DT.poolSummary(g).forEach(s => { const c = el("i", "rc-pool"); c.append(el("em", "", s.n + "d" + s.sides), el("strong", "", s.sum)); box.appendChild(c); });
    const m = el("button", "rc-more", "Show dice"); m.type = "button"; m.dataset.g = idx; box.appendChild(m);
  } else {
    let k = 0, ref = 0;
    g.parts.forEach((p, pi) => [[p.r, 0], [p.extra, 1]].forEach(([R, s]) => { if (R) R.groups.forEach((gr, wi) => gr.rolls.forEach((v, i) => {
      const d = { sides: gr.sides, value: v, dropped: !gr.keptIdx.has(i), crit: !!s, sign: gr.sign };
      box.appendChild(dieBtn(st, d, { g: idx, p: pi, s, w: wi, i }, st.calm || !animate, k++)); ref++;
    })); }));
    if (dice.length > DT.BIG_POOL) { const m = el("button", "rc-more", "Fold dice"); m.type = "button"; m.dataset.g = idx; box.appendChild(m); }
  }
  if (flat) { const m = el("i", "rc-dd mod"); m.append(el("strong", "", (flat > 0 ? "+" : "\u2212") + Math.abs(flat))); box.appendChild(m); }
  row.querySelector(".rc-rn").textContent = (g.notes || []).join(" \u00b7 ");
  const mb = row.querySelector(".rc-mode"); mb.hidden = false; mb.dataset.g = idx; mb.textContent = MODE_GLYPH[g.mode];
  mb.setAttribute("aria-label", `${info.label} ${DT.MODE_LABEL[g.mode].toLowerCase()}. Change`); mb.classList.toggle("on", g.mode !== "normal"); mb.type = "button";
  row.querySelector(".rc-num").textContent = DT.groupTotal(g);
}
function refreshTotal(st) {
  const total = DT.grandTotal(st.groups); st.dmgSum = total;
  const at = $(".rc-atot"); if (at) { const on = st.d20total != null && !!st.spec.d20; at.hidden = !on; if (on) { at.querySelector("b").textContent = st.d20total; at.classList.toggle("miss", st.nat === "1"); } }
  const t = $(".rc-total"); t.querySelector("small").textContent = st.spec.dmg.label === "Healing" ? "Healing total" : "Damage total"; t.querySelector("b").textContent = total;
  $(".rc-save").textContent = "";
  const sv = st.spec.dmg.save;
  if (sv) {
    const pass = sv.half ? Math.floor(total / 2) : 0;
    $(".rc-save").innerHTML = '<div class="f"><small></small><b></b></div><div class="p"><small></small><b></b></div>';
    $(".rc-save .f small").textContent = "Fails the save"; $(".rc-save .f b").textContent = total; $(".rc-save .p small").textContent = "Passes the save"; $(".rc-save .p b").textContent = pass;
  }
  const f = st.spec.dmg.tempFrac, tm = $(".rs-tmp");
  if (f && st.opts.gainTemp) {
    const n = Math.max(0, Math.floor(total * f)); tm.hidden = false;
    if (!tm.firstChild) tm.innerHTML = '<small></small><button class="btn pri sm" type="button"></button>';
    tm.querySelector("small").textContent = f === 0.5 ? "On a hit: half the damage" : "On a hit: the damage";
    const b = tm.querySelector("button"); if (!b.disabled) { b.dataset.n = n; b.textContent = "Gain " + n + " temp HP"; }
  } else tm.hidden = true;
  $(".rc-live").textContent = st.groups.map(g => `${DT.typeInfo(g.type).label} ${DT.groupTotal(g)}`).join(", ") + `. Total ${total}`;
  $('[data-s="dmg"] .rc-sum').textContent = String(total);
  $('[data-s="res"] .rc-sum').textContent = "";
}
function cycleMode(i) { const st = pending, g = st && st.groups[i]; if (!g) return; g.mode = DT.nextMode(g.mode); sfx("rchip"); drawRow(st, i, false); refreshTotal(st); }

// ---------- d20 ----------
function setLine(st) {
  const ln = $(".rs-line"); ln.textContent = ""; const a = el("span"), b = el("b");
  const total = st.pick + st.spec.d20.mod + st.atkExtra.reduce((t, x) => t + x.total, 0);
  a.textContent = `${st.pick}${st.spec.d20.mod ? " " + sg(st.spec.d20.mod) : ""}${st.atkExtra.map(x => plus(x.total)).join("")} = `; b.textContent = total; if (st.nat === "1") b.className = "rs-struck"; ln.append(a, b); ln.classList.add("on"); st.d20total = total;
  const fx = $(".rc-fxs"); fx.textContent = ""; st.atkExtra.forEach(x => fx.appendChild(el("i", "rs-fx", `${x.label}${plus(x.total).replace(/ /g, "").replace(/^/, " ")}`)));
}
function fxChips(parts) { const box = $(".rc-fxs"); (parts || []).filter(p => p.v || p.dice).forEach(p => box.appendChild(el("i", "rs-fx", `${p.label} ${p.dice ? "+" + p.dice : (p.v > 0 ? "+" : "\u2212") + Math.abs(p.v)}`))); }

async function rollD20(st) {
  const sp = st.spec, calm = st.calm, id = st.id, eff = effAdv(st), two = eff !== "normal";
  st.busy = true; st.two = two; paint();
  const dice = $$(".rs-die"), d1 = dice[0], d2 = dice[1];
  const vals = two ? [rollDie(20), rollDie(20)] : [rollDie(20)];
  const idx = eff === "adv" ? (vals[0] >= vals[1] ? 0 : 1) : eff === "dis" ? (vals[0] <= vals[1] ? 0 : 1) : 0;
  st.pick = vals[idx]; st.vals = vals; st.nat = st.pick === 20 ? "20" : st.pick === 1 ? "1" : null;
  if (st.lucky && st.opts.spend) st.opts.spend("Luck Points");
  d2.hidden = !two; root.classList.toggle("two", two); setState("atk", "act");
  const els = two ? [d1, d2] : [d1], nums = els.map(e => e.querySelector(".rs-num"));
  els.forEach(e => { e.className = "rs-die" + (e === d2 ? " rs-d2" : ""); void e.offsetWidth; e.classList.add("roll"); });
  nums.forEach(n => { n.textContent = ""; });
  $(".rc-title").textContent = sp.title + (eff === "adv" ? " \u00b7 Advantage" : eff === "dis" ? " \u00b7 Disadvantage" : "");
  const tumble = !calm && !st.quick && st.opts.mode !== "crits";
  if (tumble) { let i = 0, dly = 26; while (i < 20 && pending && pending.id === id) { nums.forEach(n => { n.textContent = String(rnd(20)); }); sfx("rtick"); await sleep(dly); dly += 3; i++; } }
  if (!pending || pending.id !== id) return;
  els.forEach((e, k) => { e.className = "rs-die land" + (e === d2 ? " rs-d2" : "") + (two && k !== idx ? " lose" : ""); nums[k].textContent = vals[k]; });
  sfx("rland");
  // Dice that always go with this roll (Bless, Bane, Guidance) land with the d20.
  st.atkExtra = (sp.d20.dice || []).map(x => { const less = /^-/.test(x.dice), f = rollFormula(String(x.dice).replace(/^-/, "")); return { label: x.src, total: f ? (less ? -f.total : f.total) : 0, bd: x.dice }; });
  setLine(st); fxChips(sp.d20.parts);
  $(".rs-note").classList.remove("on"); $(".rs-note").textContent = "";
  if (two) { $(".rs-note").textContent = `${vals[0]} and ${vals[1]}: keeps the ${eff === "adv" ? "higher" : "lower"}`; $(".rs-note").classList.add("on"); }
  let hold = st.quick ? 120 : 380;
  if (st.nat === "20") {
    root.classList.add("c20"); FX.bannerText($(".rs-banner"), "Critical Hit"); sfx("nat20"); buzz([30, 40, 30, 40, 80]);
    if (!calm) { const f = $(".rs-flash"); f.className = "rs-flash go"; const rg = els[idx].querySelector(".rs-ring"); rg.classList.remove("go"); void rg.offsetWidth; rg.classList.add("go"); FX.burst20(pt()); FX.shake("rs-shake20"); }
    $(".rs-note").textContent = "Natural 20"; $(".rs-note").classList.add("on"); hold = calm ? 500 : st.quick ? 700 : 1300;
  } else if (st.nat === "1") {
    root.classList.add("c1"); FX.bannerText($(".rs-banner"), "Critical Miss"); sfx("nat1"); buzz([140]);
    if (!calm) { const f = $(".rs-flash"); f.className = "rs-flash red go"; FX.cracks($(".rs-cracks"), pt()); FX.burst1(pt()); FX.shake("rs-shake"); const a = document.getElementById("app"); if (a) a.classList.add("rs-gray"); setTimeout(() => els[idx].classList.add("shatter"), 500); setTimeout(() => { const b = document.getElementById("app"); if (b) b.classList.remove("rs-gray"); }, 2400); }
    $(".rs-note").textContent = "Natural 1"; $(".rs-note").classList.add("on"); hold = calm ? 500 : st.quick ? 700 : 1500;
  }
  await sleep(hold);
  if (!pending || pending.id !== id) return;
  const more = !!(sp.dmg || sp.riders.attack.length || sp.riders.damage.length || (sp.rerolls || []).length);
  if (!st.quick && more) {
    st.waiting = true; $(".rs-tap").hidden = false; paintFoot(st, !!sp.dmg, false);
    const m = $(".rs-main"); if (m) m.focus({ preventScroll: true });
    await new Promise(r => { st.tapGo = r; });
    st.waiting = false; $(".rs-tap").hidden = true;
    if (!pending || pending.id !== id) return;
  }
  st.rolled = true; st.busy = false; st.openAtk = false;
  if (sp.onLand && !st.landed) { st.landed = true; sp.onLand(st.pick); }
  paint();
  if (st.quick && sp.dmg && st.nat !== "1") await rollDamage(st);
}

// ---------- damage ----------
async function rollDamage(st) {
  const sp = st.spec, id = st.id, crit = st.nat === "20" || !!sp.crit, d = sp.dmg;
  st.busy = true; st.fired = true;
  const qs = queuedRiders(st);
  qs.forEach(r => { st.used[r.id] = true; if (r.once && st.opts.markOnce) st.opts.markOnce(r.id); if (r.res && st.opts.spend) st.opts.spend(r.res, r.resn); });
  st.queued.clear(); st.dmgDone = true; st.crit = crit; st.hasRolledDmg = true;
  const comps = DT.componentsOf(Object.assign({}, d, { type: d.label === "Healing" ? "healing" : d.type }), qs);
  const rolled = comps.map(c => DT.rollComponent(c, { crit, reroll: d.reroll || [] }));
  st.groups = DT.groupByType(rolled); st.groups.forEach(g => { g.notes = g.parts.map(p => p.rnote && p.rnote.replace(/^ \(|\)$/g, "")).filter(Boolean); });
  st.rows = []; st.open = {}; $(".rc-types").textContent = "";
  setState("dmg", "act"); setState("res", "act"); paint(); st.busy = true; $(".rs-main").hidden = true;
  const calm = st.calm;
  for (let i = 0; i < st.groups.length; i++) {
    if (!pending || pending.id !== id) return;
    drawRow(st, i, true); const row = st.rows[i], num = row.querySelector(".rc-num"), final = DT.groupTotal(st.groups[i]);
    row.classList.add("rolling");
    if (!calm && !st.quick) { for (let k = 0; k < 8 && pending && pending.id === id; k++) { num.textContent = String(rnd(Math.max(6, final + 6))); sfx("rchip"); await sleep(52); } }
    num.textContent = final; row.classList.remove("rolling"); row.classList.add("landed"); sfx("rdone");
    if (!calm) FX.typeBurst(DT.typeInfo(st.groups[i].type).fx, ptOf(row.querySelector(".rc-ic")), DT.typeInfo(st.groups[i].type).hue);
    refreshTotal(st); if (!calm && !st.quick) await sleep(240);
  }
  if (!pending || pending.id !== id) return;
  st.rolled = true; st.busy = false; st.dmgSum = DT.grandTotal(st.groups);
  refreshTotal(st); paint();
}

// ---------- rerolls ----------
const recalc = x => { x.total = x.groups.reduce((t, g) => t + g.sign * [...g.keptIdx].reduce((s, i) => s + g.rolls[i], 0), 0) + x.mod; x.rolls = x.groups.flatMap(g => [...g.keptIdx].map(i => g.rolls[i])); };
const refreshPart = p => { p.total = Math.max(0, p.r.total + (p.extra ? p.extra.total : 0)); };
function rrAvail(st, r) {
  if (st.used[r.id] || (r.once && st.opts.onceUsed && st.opts.onceUsed(r.id))) return false;
  if (r.mode === "d20") return !!st.spec.d20 && st.rolled && !st.dmgDone && (!r.onNat1 || st.nat === "1");
  if (!st.spec.dmg) return !!st.spec.d20 && !!r.any && st.rolled;
  if (st.dmgDone) return true;
  return !!r.any && !!st.spec.d20 && st.rolled;
}
async function startReroll(rid) {
  const st = pending, r = (st.spec.rerolls || []).find(x => x.id === rid); if (!r || !rrAvail(st, r)) return;
  if (!st.dmgDone) { // a d20 reroll: roll the die again as a plain roll and use the new result
    st.used[r.id] = true; if (st.opts.consume) st.opts.consume(r.id);
    st.adv = "normal"; st.lucky = false; st.when = null; st.atkExtra = []; st.rolled = false;
    root.classList.remove("c20", "c1"); FX.bannerText($(".rs-banner"), ""); const a = document.getElementById("app"); if (a) a.classList.remove("rs-gray");
    await rollD20(st); return;
  }
  if (r.mode === "set") {
    st.used[r.id] = true;
    const p = st.groups.flatMap(g => g.parts).find(x => x.c.base) || st.groups[0].parts[0];
    const refs = []; [p.r, p.extra].forEach(R => R && R.groups.forEach(gr => { if (gr.sign > 0) gr.rolls.forEach((v, i) => refs.push({ gr, i })); }));
    const old = refs.map(x => x.gr.rolls[x.i]), fresh = refs.map(x => rollDie(x.gr.sides)), a = old.reduce((t, v) => t + v, 0), b = fresh.reduce((t, v) => t + v, 0);
    if (b > a) { refs.forEach((x, k) => { x.gr.rolls[x.i] = fresh[k]; }); [p.r, p.extra].forEach(R => R && recalc(R)); refreshPart(p); }
    if (st.opts.consume) st.opts.consume(r.id);
    const g = st.groups.find(x => x.parts.includes(p)); g.notes = (g.notes || []).concat(`${r.label}: ${a} and ${b}, kept ${Math.max(a, b)}`);
    sfx("rdone"); redrawAll(st); return;
  }
  st.picking = r.id; redrawAll(st);
}
function pickDie(ds) {
  const st = pending, r = (st.spec.rerolls || []).find(x => x.id === st.picking); if (!r) return;
  const g = st.groups[+ds.g], p = g.parts[+ds.p], R = +ds.s ? p.extra : p.r, gr = R.groups[+ds.w], i = +ds.i;
  const was = gr.rolls[i], now = rollDie(gr.sides); gr.rolls[i] = now; recalc(R); refreshPart(p);
  st.used[r.id] = true; st.picking = null; if (st.opts.consume) st.opts.consume(r.id);
  g.notes = (g.notes || []).concat(`${r.label}: ${was} \u2192 ${now}`); sfx("rdone"); redrawAll(st);
}
function redrawAll(st) { st.groups.forEach((g, i) => drawRow(st, i, false)); refreshTotal(st); paint(); }

// ---------- riders ----------
async function chip(kind, rid, v) {
  const st = pending; if (!st || st.busy) return;
  if (kind === "rr") { startReroll(rid); return; }
  if (kind === "rrcancel") { st.picking = null; redrawAll(st); return; }
  if (kind === "typecancel") { st.typePick = null; paint(); return; }
  if (kind === "pre") { if (rid === "lucky") st.lucky = !st.lucky; else { st.when = st.when || new Set(); if (!st.when.delete(rid)) st.when.add(rid); } sfx("rchip"); paint(); return; }
  const sp = st.spec;
  if (kind === "type") { st.qtype[rid] = v; const r = sp.riders.damage.find(x => x.id === rid); st.typePick = null; if (st.dmgDone) { await addLate(st, r); return; } st.queued.add(rid); sfx("rchip"); paint(); return; }
  if (kind === "damage") {
    const r = sp.riders.damage.find(x => x.id === rid); if (!r || st.used[rid]) return;
    if (st.dmgDone) { if (r.types && r.types.length > 1 && !st.qtype[rid]) { st.typePick = rid; paint(); return; } await addLate(st, r); return; }
    if (st.queued.has(rid)) { st.queued.delete(rid); sfx("rchip"); paint(); return; }
    if (r.types && r.types.length > 1 && !st.qtype[rid]) { st.typePick = rid; paint(); return; }
    st.queued.add(rid); sfx("rchip"); paint(); return;
  }
  if (kind === "attack") { // a bonus to the d20
    const r = sp.riders.attack.find(x => x.id === rid); if (!r || st.used[rid]) return;
    st.used[rid] = true; if (r.once && st.opts.markOnce) st.opts.markOnce(r.id); if (r.res && st.opts.spend) st.opts.spend(r.res, r.resn);
    let total, bd;
    if (r.dice) { const f = rollFormula(r.dice + (r.flat ? (r.flat > 0 ? "+" : "") + r.flat : "")); total = f ? f.total : 0; bd = r.dice; } else { total = r.flat || 0; bd = (r.flat > 0 ? "+" : "") + r.flat; }
    st.atkExtra.push({ label: r.label, total, bd }); setLine(st); sfx("rdone"); st.openAtk = true; paint();
  }
}
// A damage rider picked after the damage was rolled: its dice join the row of their type.
async function addLate(st, r) {
  if (!r || st.used[r.id]) return; st.used[r.id] = true; st.busy = true;
  if (r.once && st.opts.markOnce) st.opts.markOnce(r.id); if (r.res && st.opts.spend) st.opts.spend(r.res, r.resn);
  const c = riderComp(st, r), x = DT.rollComponent(c, { crit: st.crit, reroll: [] });
  let g = st.groups.find(y => y.type === c.type), idx;
  if (!g) { g = { type: c.type, parts: [], mode: "normal", notes: [] }; st.groups.push(g); }
  g.parts.push(x); idx = st.groups.indexOf(g);
  drawRow(st, idx, true); const row = st.rows[idx]; row.classList.remove("landed"); void row.offsetWidth; row.classList.add("landed"); sfx("rdone");
  if (!st.calm) FX.typeBurst(DT.typeInfo(g.type).fx, ptOf(row.querySelector(".rc-ic")), DT.typeInfo(g.type).hue);
  refreshTotal(st); st.busy = false; paint();
}

// ---------- flow ----------
function setMode(m) { const st = pending; if (!st || st.fired || st.busy) return; st.adv = m; sfx("rchip"); paint(); }
function release(st) { if (st.waiting && st.tapGo) { const g = st.tapGo; st.tapGo = null; g(); } }
async function main() {
  const st = pending; if (st && st.waiting) { release(st); return; }
  if (!st || st.busy) return;
  const sp = st.spec;
  if (!st.fired) {
    st.fired = true; if (st.opts.onRoll) st.opts.onRoll();
    if (sp.d20) { await rollD20(st); return; }
    if (sp.dmg) { await rollDamage(st); return; }
    st.rolled = true; finish(true); return;
  }
  if (sp.d20 && sp.dmg && !st.dmgDone && st.nat !== "1") { await rollDamage(st); return; }
  if (holdClose(st)) { paintFoot(st, !!sp.dmg, st.nat === "1" && !!sp.dmg); return; }
  finish(true);
}
function out(st) {
  const sp = st.spec, parts = [];
  if (sp.d20 && st.vals) {
    const mod = sp.d20.mod, ex = st.atkExtra.reduce((t, x) => t + x.total, 0);
    parts.push({ label: st.nat === "20" ? "Natural 20!" : st.nat === "1" ? "Natural 1" : sp.d20.label, total: st.pick + mod + ex, bd: `[${st.pick}]${mod ? " " + sg(mod) : ""}${st.atkExtra.map(x => plus(x.total)).join("")}`, crit: st.nat === "20", fumble: st.nat === "1" });
  }
  (sp.info || []).forEach(p => parts.push(p));
  if (st.hasRolledDmg) {
    const heal = sp.dmg.label === "Healing", ps = DT.partsOf(st.groups, sp.dmg.label);
    ps.forEach(p => { if (heal) p.label = "Healing"; parts.push(p); });
    if (ps.length > 1) parts.push({ label: heal ? "Healing total" : "Total", total: DT.grandTotal(st.groups), bd: "" });
  }
  return parts;
}
function alt(st) {
  const bits = [];
  if (st.vals && st.vals.length > 1) bits.push(`Rolled ${st.vals[0]} and ${st.vals[1]}, kept ${st.pick}`);
  if (st.spec.notes) bits.push(st.spec.notes);
  return bits.join(" \u00b7 ");
}
function finish(commit) {
  const st = pending; if (!st) return;
  pending = null; run++;
  root.classList.remove("on", "c20", "c1", "two", "calm"); root.hidden = true; FX.clear();
  root.querySelectorAll(".rs-flash,.rs-ring").forEach(e => e.classList.remove("go", "red"));
  const a = document.getElementById("app"); if (a) a.classList.remove("rs-shake", "rs-shake20", "rs-gray");
  if (commit && st.rolled && !st.committed) { st.committed = true; try { st.opts.commit(out(st), alt(st)); } catch (e) { /* the card still closes */ } }
}

export function startRoll(spec, opts) {
  build(); if (pending) finish(true);
  const id = ++run, calm = reduced() || opts.mode === "off", quick = !!opts.quick;
  spec.riders = Object.assign({ pre: [], attack: [], damage: [] }, spec.riders || {});
  const st = { id, spec, opts, calm, quick, adv: (spec.d20 && spec.d20.adv) || "normal", lucky: false, busy: false, fired: false, rolled: false, dmgDone: false, committed: false, used: {}, queued: new Set(), qtype: {}, atkExtra: [], groups: [], rows: [], open: {}, nat: null, pick: 0, d20total: null, openAtk: false };
  pending = st;
  root.hidden = false; root.className = "rstage rcard on" + (calm ? " calm" : ""); FX.setCanvas($(".rs-canvas")); FX.fit(); FX.clear();
  $(".rc-title").textContent = spec.title;
  $(".rc-sub").textContent = spec.sub || ((spec.d20 && spec.d20.parts) || []).map(p => `${p.label} ${p.v > 0 ? "+" : "\u2212"}${Math.abs(p.v)}`).join(" \u00b7 ");
  $(".rs-line").textContent = ""; $(".rs-line").classList.remove("on"); $(".rs-banner").textContent = ""; $(".rs-note").textContent = ""; $(".rs-note").classList.remove("on"); $(".rc-fxs").textContent = "";
  $(".rs-cracks").innerHTML = ""; $(".rc-types").textContent = ""; $(".rc-total b").textContent = "\u2014"; $(".rc-total small").textContent = "Total"; $(".rc-atot").hidden = true; $('[data-s="dmg"] .rc-sum').textContent = ""; $(".rc-save").textContent = ""; $(".rs-tmp").textContent = ""; $(".rs-tmp").hidden = true; $(".rc-live").textContent = "";
  const dice = $$(".rs-die"); dice.forEach((e, i) => { e.className = "rs-die idle" + (i ? " rs-d2" : ""); e.querySelector(".rs-num").textContent = "20"; }); dice[0].hidden = !spec.d20; dice[1].hidden = true;
  const sc = $(".rc-wrap"); if (sc) sc.scrollTop = 0;
  paint();
  const m = $(".rs-main"); if (m && !m.hidden) m.focus({ preventScroll: true });
}
export const rollCardOpen = () => !!pending;

document.addEventListener("keydown", e => {
  const st = pending; if (!st) return;
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(true); return; }
  if (!st.fired && st.spec.d20 && /^[adn]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !(e.target && e.target.closest && e.target.closest("input,textarea"))) { e.preventDefault(); e.stopPropagation(); setMode({ a: "adv", d: "dis", n: "normal" }[e.key.toLowerCase()]); return; }
  if (e.key === " " || e.key === "Enter") {
    if (e.target && e.target.closest && e.target.closest("button:not(.rs-main)")) return;
    e.preventDefault(); e.stopPropagation(); main();
  }
}, true);
