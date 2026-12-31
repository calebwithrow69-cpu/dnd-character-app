// DM mode actions. Built with the app's helpers so app.js only merges them in. ASCII only.
import * as dm from "./dmmode.js";
import { loadPortraits } from "./portraits.js";
import { loadImages, saveImage, removeImage } from "./dmimages.js";
import { groupKey, normType } from "./tvfx.js";
import { dmUiDefault, setConfirm, monsterIndex, rewardPlan, rewardTable, rewardEach } from "./views/dmmode.js";
import { RES_STEPS, resOf, playersIn } from "./views/dmrun.js";
import { tableSel } from "./views/dmtable.js";
import { found, bestUi, wide } from "./views/bestiary.js";
import { studioActions } from "./studioacts.js";
import { sample, buildGroup } from "./bestiary.js";
import { parseAction } from "./dmattacks.js";
import * as mf from "./monfx.js";
import * as mt from "./montrack.js";
import { rollDie, XP_TABLE } from "./rules.js";
import { SKILL_AB } from "./views/statblock.js";
import { rollFormula } from "./dice.js";
import { startRoll } from "./rollcard.js";
import { deriveCharacter } from "./rules.js";
import { dateStamp, esc } from "./ui.js";

export function dmModeActions({ APP, render, toast, openModal, closeModal, shareOrDownload }) {
  const S = () => APP.dmm || APP.smm;
  // Undo: the table as it was before each change (fight rows and turn, party hit points and conditions, dungeon turn),
  // found by comparing with the last state seen. Kept in memory only, and dropped when the campaign or the fight changes.
  const UNDO = [];
  let mark = { key: "", state: "" };
  const stateOf = d => { const cb = d.combat; return JSON.stringify({
    c: cb ? { round: cb.round, turn: cb.turn, started: cb.started, resume: cb.resume || null, rows: cb.rows.map(dm.makeRow) } : null,
    p: Object.values(d.party).map(c => [c.id, c.cur, c.temp, c.conds, c.conc, c.exh]).sort((a, b) => (a[0] < b[0] ? -1 : 1)),
    w: [d.walk.order, d.walk.at, d.walk.n, d.walk.rolls], a: d.away }); };
  const track = () => {
    const s = APP.dmm; if (!s) return;
    const cb = s.d.combat, key = dm.activeId() + "/" + (cb ? cb.id : ""), state = stateOf(s.d), ids = Object.keys(s.d.party).sort().join();
    if (key !== mark.key) UNDO.length = 0;
    // A player added or removed is not a step: Remove asks first.
    else if (ids === mark.ids && state !== mark.state) { UNDO.push(mark.state); if (UNDO.length > 40) UNDO.shift(); }
    mark = { key, state, ids }; if (s.ui) s.ui.undoN = UNDO.length;
  };
  // A player outside a fight is edited as a stand-in row made from the card; what changed goes back to the card on save.
  let held = null;
  const flush = () => { if (!held || !S()) return; const now = JSON.stringify(held.r); if (now !== held.was) { dm.writeCard(S().d, held.r); held.was = now; } };
  const persist = () => { flush(); track(); if (!dm.save(S().d)) toast("Storage full. Export a backup"); };
  const redraw = () => { persist(); render(); };
  const studio = studioActions({ APP, S, render, persist, toast, closeModal, openModal });
  const findPick = el => S().d.enc.picks.find(x => x.cid === el.dataset.id && !!x.boss === (el.dataset.boss === "1"));
  const ask = key => { const s = S(); if (s.ui.confirm === key) { s.ui.confirm = ""; setConfirm(""); return true; } s.ui.confirm = key; setConfirm(key); render(); setTimeout(() => { if (S() && S().ui.confirm === key) { S().ui.confirm = ""; setConfirm(""); if (APP.dmm) render(); } }, 6000); return false; };
  const rewardRefresh = s => { const t = document.getElementById("dm-rw-tbl"), o = document.getElementById("dm-rw-out"); if (!t || !o) return; const p = rewardPlan(s.d); t.innerHTML = rewardTable(p, s.d); o.innerHTML = rewardEach(p, s); };
  const rwLive = (el, refresh) => {
    const s = S(); if (!s) return; const f = el.dataset.dmf;
    if (f === "rwxp") s.d.rw.xp = Math.max(0, Math.min(1e7, parseInt(el.value, 10) || 0));
    else s.d.rw.gp = Math.max(0, Math.min(1e9, parseInt(el.value, 10) || 0));
    persist(); if (refresh) rewardRefresh(s);
  };
  const openInit = () => { openModal({ type: "dmInit" }); setTimeout(() => { const el = document.querySelector('.modal [data-dminit]:placeholder-shown') || document.querySelector('.modal [data-dminit]'); if (el) el.focus(); }, 60); };
  const val = id => (document.getElementById(id) || {}).value;
  // A typed number; "1e2" is 100, a blank is the default.
  const whole = (v, d) => (String(v == null ? "" : v).trim() !== "" && Number.isFinite(Number(v)) ? Math.floor(Number(v)) : d);
  const n = (id, d = 0) => whole(val(id), d);
  const combat = () => { const s = S(); if (!s.d.combat) s.d.combat = dm.newCombat(); return s.d.combat; };
  const row = () => { const cb = S().d.combat, id = APP.modal && APP.modal.id, f = cb && cb.rows.find(r => r.id === id); return f || (!APP.modal || APP.modal.type === "dmQuick" ? sel() : null); };
  const refreshRow = () => { persist(); render(); };
  // A creature by id: "m:<id>" is a library monster, anything else is in the book.
  const creatureFor = id => {
    id = String(id || "");
    if (id.startsWith("m:")) { const m = monsterIndex(APP).get(id.slice(2)); return m ? dm.monsterCreature(m) : null; }
    return S().d.creatures.find(x => x.id === id) || null;
  };

  function importText(text) {
    const { cards, bad } = dm.readCards(text);
    cards.forEach(c => { const mine = S().d.party[c.id]; if (!mine || mine.at <= c.at) S().d.party[c.id] = c; });
    const msg = cards.length ? `Imported ${cards.length} ${cards.length === 1 ? "character" : "characters"}${bad ? `, ${bad} unreadable` : ""}` : bad ? "No readable code" : "Nothing to import";
    toast(msg);
    if (!cards.length) return; // the pasted text stays to be fixed
    S().ui.msg = msg; redraw();
  }

  function addPickById(id) {
    const c = creatureFor(id); if (!c) return;
    dm.addPick(S().d, c); persist(); render(); toast(c.name + " added");
  }
  function monId() { const m = APP.modal; return m && m.type === "dmMon" ? m.id : ""; }

  // The selected creature or player: its health and stat block actions.
  const sel = () => {
    const s = S(), t = tableSel(s.d, APP.modal && APP.modal.type === "dmQuick" ? { ...s.ui, sel: APP.modal.id } : s.ui);
    if (!t.lite) return t.r;
    if (!held || held.r.card !== t.r.card) held = { r: t.r, was: JSON.stringify(t.r) };
    return held.r;
  };
  // The campaign's rules for enemies: their initiative and their hit points.
  const mInit = () => S().d.rules.mInit;
  const hpRule = () => {
    const mode = S().d.rules.mHp; if (mode === "avg") return null;
    return c => {
      const m = c.mid ? monsterIndex(APP).get(c.mid) : null; if (!m || !m.hpRoll || c.hp !== m.hp) return c.hp; // a total the DM typed stays
      if (mode === "max") return dm.maxOfRoll(m.hpRoll) || c.hp;
      try { return rollFormula(String(m.hpRoll).replace(/\s+/g, "")).total || c.hp; } catch (e) { return c.hp; }
    };
  };
  // Critical hits "Max + roll": the dice are rolled once and their highest value is added.
  const critDmg = (dmg, crit) => {
    const top = x => { const m = /^(\d+)d(\d+)$/.exec(String(x || "")); return m ? m[1] * m[2] : 0; };
    const list = [dmg, ...(dmg.extras || [])];
    if (!crit || S().d.rules.crit !== "max" || !list.every(x => top(x.dice))) return { crit, dmg, note: crit ? "Critical hit: dice doubled" : "" };
    dmg.mod += top(dmg.dice); (dmg.extras || []).forEach(x => { x.flat += top(x.dice); });
    return { crit: false, dmg, note: "Critical hit: max dice added" };
  };
  const monOf = r => (r && r.mid ? monsterIndex(APP).get(r.mid) : null);
  // Every DM roll opens the same roll card the players use. Nothing is written back except the crit flag.
  const dmRoll = (spec, after) => startRoll(spec, { mode: APP.prefs.rollfx || "full", quick: APP.prefs.rollquick === "on", commit: parts => { if (after) { try { after(parts); } catch (e) { /* the card still closes */ } } }, spend() {}, consume() {}, markOnce() {}, onceUsed: () => false });
  const wamt = () => { const el = document.getElementById("dm-wamt"); return whole(el && el.value, 0); };
  const clearAmt = () => { S().ui.amt = ""; const el = document.getElementById("dm-wamt"); if (el) el.value = ""; };
  // Two creatures with one name is allowed, and said.
  const sameName = (list, row, name) => { const dup = list.some(x => x !== row && x.name.toLowerCase() === name.toLowerCase()); if (dup) toast(`Two are named ${name}`); return dup; };
  // Show a creature: the pane on wide screens, the same pane in a window on phones. A roll mode or critical belongs to the creature that had it.
  const pick = id => {
    const u = S().ui; u.sel = id; u.adv = ""; u.lastCrit = false;
    if (APP.modal && APP.modal.type === "dmQuick") { const t = tableSel(S().d, u); APP.modal.id = id || (t.r && t.r.id) || dm.DM_SEAT; }
  };
  const refocus = () => matchMedia("(pointer:coarse)").matches ? 0 : setTimeout(() => { const el = document.getElementById("dm-wamt"); if (el) el.focus(); }, 0);
  // Damage to the selected row: the typed amount (halved when div is 2), then the creature's resistances, vulnerabilities and immunities for the chosen type.
  const hitSel = (div, type) => {
    const r = sel(), a = wamt(); if (!r) return; if (a < 1) { toast("Type an amount first"); return; }
    const u = S().ui; if (type) u.dtype = type; const base = Math.floor(a / div); if (div > 1 && base < 1) { toast("Half rounds down to 0"); return; }
    const t = mf.takeDamage(monOf(r) || {}, mf.modsOf(r), base, u.dtype), c = dm.damage(r, t.n); dm.recordHit(S().d.combat || S().d.walk, r, "dmg", t.n, u.dtype);
    const why = { immune: `immune to ${u.dtype}`, resist: u.dtype ? `resists ${u.dtype}` : "resists most damage", vuln: `vulnerable to ${u.dtype}`, both: `resists and is vulnerable to ${u.dtype}` }[t.mode] || (t.less ? `${t.less} less` : "");
    u.dtype = ""; clearAmt(); redraw(); refocus();
    toast((c ? `${r.name} takes ${t.n}. Concentration DC ${c.dc}` : `${r.name} takes ${t.n}`) + (why ? ` (${why})` : div > 1 ? " (half)" : ""));
  };
  const actionOf = (r, el) => { const m = monOf(r); if (!m) return null; const list = m[mt.GROUPS[el.dataset.g]] || []; const a = list[+el.dataset.i]; return a ? parseAction(a) : null; };
  // A roll from an ability with limited uses takes one. An attack counts when it is rolled, its damage does not count again.
  const spendUse = (r, g, e) => {
    const m = monOf(r); if (!m || !e) return; const lim = mt.limitOf(e), leg = g === "l", max = mt.legendaryMax(m); if (!lim && !leg) return;
    const none = [];
    if (leg && !mt.spend(r, mt.LEG, max)) none.push("No Legendary Actions left");
    if (lim && !mt.spend(r, mt.keyOf(g, e.n), lim.max)) none.push(`${e.n}: none left`);
    persist(); if (none.length) toast(none.join(". "));
  };
  const spendNamed = (r, name, dmg) => { const m = monOf(r); if (!m) return; Object.keys(mt.GROUPS).some(g => { const e = (m[mt.GROUPS[g]] || []).find(x => x.n === name); if (!e) return false; if (!dmg || parseAction(e).atk == null) spendUse(r, g, e); return true; }); };
  const entryOf = (r, el) => { const m = monOf(r); return m ? (m[mt.GROUPS[el.dataset.g]] || [])[+el.dataset.i] : null; };
  const d20 = adv => { const a = rollFormula("1d20").total, b = adv ? rollFormula("1d20").total : null; return adv === "adv" ? { v: Math.max(a, b), all: [a, b] } : adv === "dis" ? { v: Math.min(a, b), all: [a, b] } : { v: a, all: [a] }; };
  if (typeof document !== "undefined" && !window.__dmEnter) {
    window.__dmEnter = true;
    document.addEventListener("keydown", e => {
      const t = e.target; if (e.key !== "Enter" || !t || !t.dataset || !t.dataset.enter || APP.screen !== "dmmode") return;
      e.preventDefault(); const f = actions[t.dataset.enter]; if (f) f({ dataset: {} });
    });
  }

  if (typeof document !== "undefined" && !window.__dmKeys) {
    window.__dmKeys = true;
    // Table keys (not while typing or with a window open): up/down or J/K step the selection, N next turn, C whose turn it is, D the amount box, 1-4 the tabs.
    document.addEventListener("keydown", e => {
      const t = e.target, cb = APP.dmm && APP.dmm.d.combat; if (APP.screen !== "dmmode" || !APP.dmm || APP.modal || e.ctrlKey || e.metaKey || e.altKey) return;
      if (t && t.closest && t.closest("input,textarea,select,[contenteditable]")) return;
      if (e.repeat && e.key.toLowerCase() === "n") return; const k = e.key.toLowerCase(), s = APP.dmm, ui = s.ui; if (ui.tab !== "combat" || (cb ? cb.over : ui.prep) || document.getElementById("rcard") && !document.getElementById("rcard").hidden) return;
      const go = f => { e.preventDefault(); f(); };
      if (k === "arrowdown" || k === "j" || k === "arrowup" || k === "k") go(() => actions.dmStep({ dataset: { n: k === "arrowdown" || k === "j" ? "1" : "-1" } }));
      else if (k === "n") go(() => actions.dmNext({ dataset: {} }));
      else if (k === "c") go(() => actions.dmJump({ dataset: {} }));
      else if (k === "d") go(() => { const el = document.getElementById("dm-wamt"); if (el) el.focus(); });
      else if (/^[1-4]$/.test(k)) go(() => { const b = document.querySelectorAll(".dmgrp button")[+k - 1]; if (b) b.click(); });
    });
  }

  if (typeof document !== "undefined" && !window.__dmInit) {
    window.__dmInit = true;
    const rowOf = el => { const cb = APP.dmm && APP.dmm.d.combat; return cb && cb.rows.find(r => r.id === el.dataset.id); };
    // Initiative boxes (the sheet and the list): every keystroke goes to the fight and is saved, so the table screen follows as you type.
    document.addEventListener("input", e => {
      const a = e.target; if (a && a.id === "dm-wamt" && APP.dmm) APP.dmm.ui.amt = a.value;
      if (a && a.id && a.id.startsWith("pc-") && document.getElementById("pc-guess")) {
        const gv = id => parseInt((document.getElementById(id) || {}).value, 10), sel = document.getElementById("pc-cls"), hd = sel ? +sel.selectedOptions[0].dataset.hd || 8 : 8, lv = Math.max(1, Math.min(20, gv("pc-lv") || 1)), con = Number.isFinite(gv("pc-con")) ? gv("pc-con") : 13, g = dm.guessHp(hd, lv, dm.abMod(con));
        const hp = document.getElementById("pc-hp");
        // An untouched total that was only a guess is guessed again.
        if (hp && a.id !== "pc-hp" && hp.hasAttribute("data-guess") && hp.value === hp.defaultValue && ["pc-cls", "pc-lv", "pc-con"].includes(a.id)) hp.value = "";
        if (hp) hp.placeholder = String(g);
        document.getElementById("pc-guess").textContent = `Guess: ${g} HP (d${hd} hit die, ${con} Con, average rolls)`;
      }
      const t = e.target; if (t && t.dataset && t.dataset.dmrule && APP.dmm) { const k = t.dataset.dmrule; if (k === "notes" || k === "dmName") { APP.dmm.d.rules[k] = String(t.value).slice(0, k === "notes" ? 600 : 24); dm.save(APP.dmm.d); } return; }
      if (!t || !t.dataset || t.dataset.dminit == null || !APP.dmm) return;
      const r = rowOf(t); if (!r) return; const v = parseInt(t.value, 10);
      dm.setInit(APP.dmm.d.combat, r, Number.isFinite(v) ? Math.max(-20, Math.min(60, v)) : null); dm.save(APP.dmm.d);
    });
    // Names: edited in place in the Run pane; saved on Enter or blur, an empty name keeps the old one.
    document.addEventListener("change", e => {
      const t = e.target; if (!t || !t.dataset || t.dataset.dmname == null || !APP.dmm) return;
      const r = rowOf(t); if (!r) return; const v = String(t.value || "").replace(/\s+/g, " ").trim().slice(0, 40);
      if (v && v !== r.name) { r.name = v; persist(); sameName(APP.dmm.d.combat.rows, r, v); }
      render();
    });
    document.addEventListener("keydown", e => { const t = e.target; if (e.key === "Enter" && t && t.dataset && t.dataset.dmname != null) { e.preventDefault(); t.blur(); } });
    document.addEventListener("change", e => { const t = e.target; if (t && t.dataset && t.dataset.dminit != null && APP.dmm && !t.closest(".modal")) { track(); render(); } });
    document.addEventListener("keydown", e => {
      const t = e.target; if (e.key !== "Enter" || !t || !t.dataset || t.dataset.dminit == null) return;
      e.preventDefault(); const all = [...document.querySelectorAll(".modal [data-dminit]")], i = all.indexOf(t);
      if (i >= 0 && i < all.length - 1) all[i + 1].focus(); else t.blur();
    });
  }

  if (typeof document !== "undefined" && !window.__dmTv) {
    window.__dmTv = true;
    // The table screen has no buttons: Escape leaves, F is full screen, Space / N / right arrow is the next turn. Double tap the top-left corner on a touch screen to leave.
    document.addEventListener("keydown", e => {
      if (APP.screen !== "dmview" || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key, go = f => { e.preventDefault(); if (!e.repeat) actions[f]({ dataset: {} }); };
      if (k === "Escape") go(APP._dmViewWindow ? "dmViewClose" : "dmViewBack");
      else if (k === "f" || k === "F") go("dmViewFull");
      else if (k === " " || k === "n" || k === "N" || k === "ArrowRight") go("dmNext");
    });
    document.addEventListener("dblclick", e => { if (APP.screen === "dmview" && e.target && e.target.closest && e.target.closest(".vcorner")) actions[APP._dmViewWindow ? "dmViewClose" : "dmViewBack"]({ dataset: {} }); });
  }

  // Pick a picture for an image group. The key is the group (all "Goblin N" share one); the file input is made on the spot, from the tap.
  const pickImage = (key, label) => {
    if (!key) return;
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/*";
    i.onchange = async () => { const f = i.files && i.files[0]; if (!f) return; try { const kept = await saveImage(key, f); render(); toast(kept ? `${label} image saved` : `${label} image (this visit only)`); } catch (e) { toast(e.message || "Couldn't read that file"); } };
    i.click();
  };
  const rowKey = r => groupKey(r);

  const actions = {
    // ---- table screen art and boss
    dmDtype(el) { const u = S().ui, t = normType(el.dataset.v); if (wamt() > 0 && sel()) { hitSel(1, t); return; } u.dtype = u.dtype === t ? "" : t; render(); refocus(); },
    dmBoss() { const r = sel(); if (!r || r.kind === "pc") return; r.boss = !r.boss; if (r.boss && !r.pers) r.pers = "calm"; redraw(); toast(r.boss ? r.name + " is a boss. Pick a personality below" : r.name + " is not a boss"); },
    dmGrpSet() { const r = sel(); if (!r || r.kind === "pc") return; r.grp = String(val("dm-grp") || "").trim().slice(0, 40); redraw(); },
    dmImgUp() { const r = sel(); if (r) pickImage(rowKey(r), r.grp || r.name.replace(/\s+\d+$/, "")); },
    dmImgDel() { const r = sel(), k = r && rowKey(r); if (!k) return; removeImage(k).then(() => { render(); toast("Image removed"); }); },
    dmPickImg(el) { const p = findPick(el), c = p && dm.pickCreature(S().d, p); if (c) pickImage(groupKey({ kind: "mon", name: c.name, mid: c.mid, grp: p.grp }), c.name); },
    // A boss is its own entry, separate from the group: one of a stack becomes a boss by itself, and a boss turned off rejoins its group.
    dmPickBoss(el) {
      const picks = S().d.enc.picks, p = findPick(el); if (!p) return; const c = dm.pickCreature(S().d, p), nm = c ? c.name : "Creature";
      if (p.boss) { p.boss = false; p.pers = ""; const g = picks.find(x => x !== p && x.cid === p.cid && !x.boss); if (g) { g.qty = Math.min(99, g.qty + p.qty); picks.splice(picks.indexOf(p), 1); } toast(nm + " is no longer a boss"); }
      else if (p.qty > 1) { p.qty -= 1; picks.splice(picks.indexOf(p) + 1, 0, { ...p, qty: 1, boss: true, pers: "calm" }); toast(nm + " is now a boss"); }
      else { p.boss = true; p.pers = p.pers || "calm"; toast(nm + " is now a boss"); }
      redraw();
    },
    dmPickPers(el) { const p = findPick(el); if (p) { p.pers = p.pers === el.dataset.v ? "" : el.dataset.v; redraw(); } },
    dmCalm() { const d = S().d; d.opts = { ...d.opts, calm: !(d.opts && d.opts.calm) }; redraw(); },
    dmPcInit() { const d = S().d; d.opts = { ...d.opts, pcInit: !d.opts || !d.opts.pcInit }; redraw(); },
    dmWHalf() { hitSel(2); },
    // ---- saved encounters
    dmEncSave() { const name = String(val("dm-encname") || "").trim(); if (!name) { toast("Name it first"); return; } const r = dm.saveEncounter(S().d, name); if (!r) { toast("Pick creatures first"); return; } redraw(); toast(`Saved ${r.name}`); },
    dmEncDel(el) { if (!ask("enc:" + el.dataset.id)) return; dm.deleteEncounter(S().d, el.dataset.id); redraw(); },

    dmCampOpen() { openModal({ type: "dmCamps" }); },
    dmCampPick(el) { dm.setActive(el.dataset.id); APP.dmm = { d: dm.load(), ui: dmUiDefault() }; closeModal(); render(); window.scrollTo(0, 0); },
    dmCampNew() { openModal({ type: "dmCampName", id: "", name: "" }); },
    dmCampRename(el) { const c = dm.readIndex().list.find(x => x.id === el.dataset.id); if (c) openModal({ type: "dmCampName", id: c.id, name: c.name }); },
    dmCampSave() {
      const m = APP.modal, name = val("dm-cname") || "";
      if (m.id) { dm.renameCampaign(m.id, name); openModal({ type: "dmCamps" }); render(); return; }
      if (!dm.createCampaign(name)) { toast("Campaign limit reached"); return; }
      APP.dmm = { d: dm.load(), ui: dmUiDefault() }; closeModal(); APP.screen = "dmmode"; render(); window.scrollTo(0, 0);
      openModal({ type: "dmRules" });
    },
    dmCampDelete(el) {
      const id = el.dataset.id, ix = dm.readIndex(); if (ix.list.length < 2) { toast("Keep at least one campaign"); return; }
      if (!ask("camp" + id)) return;
      const was = ix.active; dm.deleteCampaign(id);
      if (was === id) APP.dmm = { d: dm.load(), ui: dmUiDefault() };
      render();
    },
    goDmMode() { APP.dmm = { d: dm.load(), ui: dmUiDefault() }; APP.screen = "dmmode"; render(); window.scrollTo(0, 0); },
    dmPcOpen() { openModal({ type: "dmPc" }); if (!matchMedia("(pointer:coarse)").matches) setTimeout(() => { const el = document.getElementById("pc-name"); if (el) el.focus(); }, 60); },
    dmPcEdit(el) { openModal({ type: "dmPc", card: el.dataset.id }); },
    // Manual character: class and level give the hit points (13 Con, average rolls) unless typed; Advanced entry adds ability scores, which refine the guess.
    dmPcSave() {
      const g = id => (document.getElementById(id) || {}).value, name = String(g("pc-name") || "").trim(), old = APP.modal && APP.modal.card && S().d.party[APP.modal.card];
      if (!name) { toast("Name needed"); return; }
      const opt = num => { const v = String(num == null ? "" : num).trim(); return v === "" ? null : (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : null); };
      const cls = String(g("pc-cls") || ""), hd = (APP.library.classes.find(c => c.name === cls) || {}).hd || 8, lv = Math.max(1, Math.min(20, opt(g("pc-lv")) || 1));
      const sc = {}; ["str", "dex", "con", "int", "wis", "cha"].forEach(k => { sc[k] = opt(g("pc-" + k)); });
      const any = Object.values(sc).some(v => v != null), full = Object.fromEntries(Object.keys(sc).map(k => [k, Math.max(1, Math.min(30, sc[k] == null ? (k === "con" ? 13 : 10) : sc[k]))]));
      const hp = opt(g("pc-hp")) || dm.guessHp(hd, lv, dm.abMod(full.con));
      const prof = Math.floor((lv - 1) / 4) + 2, wis = dm.abMod(full.wis);
      const init = opt(g("pc-init")), pp = opt(g("pc-pp")), dcv = opt(g("pc-dc"));
      const saves = {}; if (any) ["str", "dex", "con", "int", "wis", "cha"].forEach(k => { saves[k] = dm.abMod(full[k]); });
      const keepCur = old ? (old.cur >= old.hp ? hp : Math.min(old.cur, hp)) : hp;
      const card = dm.sanitizeCard({ ...(old || {}), name, cls, level: lv, ac: opt(g("pc-ac")) == null ? 10 : opt(g("pc-ac")), hp, cur: keepCur, speed: opt(g("pc-sp")) == null ? 30 : opt(g("pc-sp")), init: init == null ? (any ? dm.abMod(full.dex) : 0) : init, pp: pp == null ? (any ? 10 + wis : 10) : pp, dc: dcv, saves: any ? saves : (old && old.saves), man: true, at: Date.now() });
      if (any) card.abil = full; else if (old && old.abil) card.abil = old.abil;
      // XP gathered at another level no longer fits a changed one.
      if (old && old.man && old.level !== lv && dm.levelFor(old.xp, XP_TABLE) !== lv) card.xp = 0;
      const twin = !old || old.name !== card.name ? Object.values(S().d.party).some(c => c.id !== card.id && c.name.toLowerCase() === card.name.toLowerCase()) : false;
      S().d.party[card.id] = card; closeModal(); S().ui.msg = name + (old ? " saved" : " added");
      if (twin) toast(`Two characters are named ${card.name}`);
      const cb = S().d.combat;
      if (old) { const r = cb && cb.rows.find(x => x.card === card.id); if (r) { r.name = card.name; r.cur = r.cur >= r.hp ? card.hp : Math.min(r.cur, card.hp); r.hp = card.hp; r.ac = card.ac; r.bonus = card.init; } persist(); render(); return; }
      if (cb) { dm.addParty(cb, [card], S().d.pcfx); dm.sortRows(cb); persist(); render(); openInit(); } else { if (!S().ui.prep) S().ui.sel = card.id; redraw(); }
    },
    // Edit stats: HP, AC and initiative on the row; attack and damage bonuses as one "Edited" effect each. Nothing leaves this fight until Save as new monster.
    dmEditOpen(el) { openModal({ type: "dmEdit", id: el.dataset.id }); },
    dmEditSave() {
      const cb = S().d.combat, r = cb && cb.rows.find(x => x.id === (APP.modal && APP.modal.id)); if (!r) return;
      const o = n;
      const was = r.cur, full = r.cur >= r.hp, typed = o("ed-cur", r.cur), hp = Math.max(1, Math.min(99999, o("ed-hp", r.hp))); r.hp = hp;
      // Full health stays full under a new maximum unless current HP was typed too.
      r.cur = Math.max(0, Math.min(hp, full && typed === was ? hp : typed));
      if (r.kind === "mon" && r.cur !== was) { if (r.cur === 0) r.out = true; else if (was === 0) r.out = false; } r.ac = Math.max(0, Math.min(60, o("ed-ac", r.ac))); r.bonus = Math.max(-10, Math.min(30, o("ed-init", r.bonus)));
      if (document.getElementById("ed-atk")) {
        const keep = (r.fx || []).filter(f => f.n !== "Edited"), add = []; const a = o("ed-atk", 0), dd = o("ed-dmg", 0);
        if (a) add.push({ n: "Edited", r: null, t: "atk", v: a }); if (dd) add.push({ n: "Edited", r: null, t: "dmg", v: dd });
        r.fx = mf.cleanFx(keep.concat(add)).slice(0, 12);
      }
      closeModal(); persist(); render(); toast(r.name + " edited");
    },
    dmEditNew() {
      const s = S(), cb = s.d.combat, r = cb && cb.rows.find(x => x.id === (APP.modal && APP.modal.id)), mon = monOf(r); if (!r || !mon) return;
      if (s.d.mons.length >= dm.MAX_MONS) { toast("Custom monster limit reached"); return; }
      const o = n;
      const same = r.name === mon.name || s.d.mons.some(x => x.name === r.name);
      const row = { ...r, name: same ? r.name + " (custom)" : r.name, hp: Math.max(1, o("ed-hp", r.hp)), ac: o("ed-ac", r.ac), bonus: o("ed-init", r.bonus) };
      const cm = dm.customFrom(mon, row, o("ed-atk", 0), o("ed-dmg", 0)); if (!cm) { toast("Could not save"); return; }
      const list = dm.putMons([cm]); if (!list) { toast("Storage full. Export a backup"); return; }
      s.d.mons = list; closeModal(); persist(); render(); toast(cm.name + " saved to Bestiary > Mine");
    },
    dmSel(el) { pick(el.dataset.id); if (window.innerWidth < 900) { openModal({ type: "dmQuick", id: el.dataset.id }); return; } render(); refocus(); },
    dmStep(el) {
      const s = S(), cb = s.d.combat, step = Number(el.dataset.n);
      const ids = cb ? cb.rows.map(r => r.id) : dm.walkList(s.d); if (!ids.length) return;
      const t = tableSel(s.d, APP.modal && APP.modal.type === "dmQuick" ? { ...s.ui, sel: APP.modal.id } : s.ui), cur = t.seat ? dm.DM_SEAT : cb ? t.r && t.r.id : t.card && t.card.id, i = ids.indexOf(cur);
      pick(ids[i < 0 ? 0 : (i + step + ids.length) % ids.length]); render();
    },
    // ---- the Table outside a fight, and campaign setup
    dmBackFight() { if (S().d.combat) S().d.combat.over = false; S().ui.confirm = ""; setConfirm(""); persist(); render(); },
    dmPrep() { const u = S().ui; u.tab = "combat"; u.prep = true; u.pcOff = S().d.away.slice(); u.sel = ""; u.add = false; u.more = false; render(); window.scrollTo(0, 0); },
    dmPrepCancel() { S().ui.prep = false; render(); window.scrollTo(0, 0); },
    dmSeatMove(el) { dm.walkMove(S().d, el.dataset.id, Number(el.dataset.v)); redraw(); },
    dmSeatRoll() { const d = S().d; if (!dm.walkList(d).length) return; dm.walkRoll(d); S().ui.sel = ""; redraw(); toast("Order rolled"); },
    dmSeatReset() { dm.walkReset(S().d); S().ui.sel = ""; redraw(); },
    dmAway(el) {
      const d = S().d, id = el.dataset.id, i = d.away.indexOf(id);
      if (i >= 0) d.away.splice(i, 1); else { d.away.push(id); if (d.walk.at === id) dm.walkNext(d); }
      redraw();
    },
    dmLongRest() { if (!ask("rest")) return; dm.longRest(S().d); S().ui.more = false; redraw(); toast("Party HP restored"); },
    dmRulesOpen() { openModal({ type: "dmRules" }); },
    dmRule(el) {
      const d = S().d, k = el.dataset.k, v = el.dataset.v;
      if (k === "dmTurn") d.rules.dmTurn = v === "1";
      else if (k === "pcInit") d.opts.pcInit = v === "roll";
      else if (dm.RULE_OPTS[k] && dm.RULE_OPTS[k].includes(v)) d.rules[k] = v;
      persist(); render();
    },
    dmRulesShow() {
      const d = S().d, text = String(d.rules.notes || "").trim(); if (!text) { toast("No house rules yet"); return; }
      d.table.msg = { on: true, title: "House rules", text }; d.table = dm.cleanTable(d.table); redraw(); toast("Shown on TV");
    },
    dmMoreToggle() { const u = S().ui; u.more = !u.more; render(); },
    dmFxOpen() { const u = S().ui; u.fxOpen = !u.fxOpen; render(); },
    dmAdv(el) { S().ui.adv = el.dataset.v === "adv" || el.dataset.v === "dis" ? el.dataset.v : ""; render(); },
    dmActText(el) { const box = document.querySelector('.dmactx[data-k="' + el.dataset.k + '"]'); if (!box) return; const clamp = box.classList.contains("dmclamp"), open = clamp ? box.classList.toggle("open") : (box.hidden = !box.hidden, !box.hidden); el.setAttribute("aria-expanded", String(open)); },
    dmWDamage() { hitSel(1); },
    dmWHeal() { const r = sel(), a = wamt(); if (!r) return; if (a < 1) { toast("Type an amount first"); return; } dm.heal(r, a); dm.recordHit(S().d.combat || S().d.walk, r, "heal", a, ""); clearAmt(); redraw(); refocus(); toast(`${r.name} heals ${a}`); },
    dmWTemp() { const r = sel(), a = wamt(); if (!r) return; if (a < 1) { toast("Type an amount first"); return; } dm.setTemp(r, a); clearAmt(); redraw(); refocus(); },
    dmRollAtk(el) {
      const r = sel(), p = r && actionOf(r, el); if (!p || p.atk == null) return;
      const u = S().ui, m = mf.modsOf(r), md = mf.modeFor(m, "atk", u.adv), bonus = p.atk + mf.bonusFor(m, "atk");
      dmRoll({ title: `${r.name}: ${p.n}`, sub: "Attack roll", d20: { mod: bonus, label: "Result", adv: md.mode || null, parts: bonus ? [{ label: "Bonus", v: bonus }] : [] }, info: md.mode ? [{ label: md.mode === "adv" ? "Advantage" : "Disadvantage", total: (md.mode === "adv" ? md.adv : md.dis).join(", "), bd: "" }] : [] },
        parts => { u.lastCrit = !!(parts[0] && parts[0].crit); spendUse(r, el.dataset.g, entryOf(r, el)); render(); });
    },
    dmRollDmg(el) {
      const r = sel(), p = r && actionOf(r, el); if (!p || !p.dmg.length) return;
      const u = S().ui, crit = !!u.lastCrit, list = p.dmg.filter(d => !d.cond), first = list[0]; if (!first) return;
      const split = d => { const f = /^(\d*d\d+)([+-]\d+)?$/.exec(String(d.dice).replace(/\s+/g, "")); return f ? { dice: f[1], flat: f[2] ? parseInt(f[2], 10) : 0 } : { dice: String(d.dice), flat: 0 }; };
      const f0 = split(first);
      const k = critDmg({ dice: f0.dice, mod: f0.flat + mf.modsOf(r).dmg, type: first.type || "", label: "Damage", extras: list.slice(1).map((d, i) => { const f = split(d); return { id: "x" + i, src: d.type || "Damage", dice: f.dice, flat: f.flat, type: d.type || "" }; }) }, crit);
      dmRoll({ title: `${r.name}: ${p.n}`, sub: first.type || "", crit: k.crit, dmg: k.dmg, notes: p.dmg.some(d => d.cond) ? "Conditional dice are in the action text" : k.note },
        () => { u.lastCrit = false; if (p.atk == null) spendUse(r, el.dataset.g, entryOf(r, el)); render(); });
    },
    // ---- uses left (js/montrack.js)
    dmUse(el) { const r = sel(); if (!r) return; mt.tap(r, el.dataset.k, +el.dataset.n); redraw(); },
    dmLegUse(el) { const r = sel(), m = r && monOf(r), e = m && m.legendary[+el.dataset.i]; if (!e) return; spendUse(r, "l", e); redraw(); },
    dmLegStep(el) { const r = sel(), m = r && monOf(r); if (!m) return; const max = mt.legendaryMax(m); mt.setLeft(r, mt.LEG, max, mt.leftOf(r, mt.LEG, max) + Number(el.dataset.v)); redraw(); },
    // A counter that fills up can end one of the creature's own effects (the helmet breaks); stepping back brings it back.
    dmCount(el) {
      const r = sel(), m = r && monOf(r); if (!r) return; const c = mt.counters(m, r, playersIn(S().d.combat)).find(x => x.key === el.dataset.k); if (!c) return;
      const was = c.v, v = mt.stepCounter(r, c, Number(el.dataset.v)); if (v === was) return;
      if (c.off && v === c.max) { r.fx = (r.fx || []).filter(f => f.n !== c.off); toast(`${c.n} ${v}/${c.max}. ${c.off} ended`); }
      else if (c.off && was === c.max && !(r.fx || []).some(f => f.n === c.off)) r.fx = (r.fx || []).concat(mf.cleanFx(((m && m.presets) || []).filter(p => p.n === c.off)));
      redraw();
    },
    dmCtrAdd() {
      const r = sel(), name = String(val("dm-ctrn") || "").trim(); if (!r) return; if (!name) { toast("Name the counter first"); return; }
      const m = monOf(r); if (mt.counters(m, r, 0).some(c => c.n.toLowerCase() === name.toLowerCase())) { toast("That counter exists already"); return; }
      r.ctr = mt.cleanCounters([...(r.ctr || []), { n: name, max: n("dm-ctrm", 5) }]); redraw(); toast(`${name} added`);
    },
    dmCtrDel(el) { const r = sel(); if (!r) return; r.ctr = (r.ctr || []).filter(c => c.n !== el.dataset.n); if (r.use) delete r.use["c:" + el.dataset.n]; redraw(); },
    // ---- interactive stat block
    sbRoll(el) {
      const d = el.dataset, s = S(), u = s.ui, cb = s.d.combat, r = (d.r && cb ? cb.rows.find(x => x.id === d.r) : null) || (d.r && APP.char && (APP.char.summons || []).find(x => x.id === d.r)) || null, m = mf.modsOf(r || { conds: [], fx: [] }), who = r ? r.name : (monsterIndex(APP).get(d.mid) || (u.gen && u.gen.out.find(x => x.id === d.mid)) || {}).name || "Creature";
      const key = d.k === "atk" ? "atk" : d.k === "save" ? "save." + d.ab : d.k === "check" ? "check." + d.ab : d.k === "skill" ? "check." + (d.ab || SKILL_AB[d.l] || "str") : d.k === "init" ? "init" : "";
      if (d.k === "dmg") {
        const fx = m.dmg, f = /^(\d*d\d+)([+-]\d+)?$/.exec(String(d.d || "")), crit = !!u.lastCrit;
        const base = { dice: f ? f[1] : String(d.d || ""), mod: (f && f[2] ? parseInt(f[2], 10) : 0) + fx, type: d.t || "", label: "Damage" };
        const k = APP.screen === "dmmode" ? critDmg(base, crit) : { crit, dmg: base, note: crit ? "Critical hit: dice doubled" : "" };
        dmRoll({ title: `${who}: ${d.n || "Attack"}`, sub: (d.t || "") + (fx ? ` \u00b7 effects ${fx > 0 ? "+" : "-"}${Math.abs(fx)}` : ""), crit: k.crit, dmg: k.dmg, notes: k.note },
          () => { u.lastCrit = false; if (r && r.kind === "mon" && d.r && cb && cb.rows.includes(r)) { spendNamed(r, d.n, true); render(); } });
        return;
      }
      if (!key) return;
      const fail = d.k === "save" ? mf.autoFail(m, key) : "";
      if (fail) { dmRoll({ title: `${who}: ${d.l}`, info: [{ label: "Auto-fail", total: "Fails", bd: fail }] }); return; }
      const md = mf.modeFor(m, key, u.adv), bonus = (parseInt(d.b, 10) || 0) + mf.bonusFor(m, key);
      const why = md.mode ? [{ label: md.mode === "adv" ? "Advantage" : "Disadvantage", total: (md.mode === "adv" ? md.adv : md.dis).join(", "), bd: "" }] : md.adv.length && md.dis.length ? [{ label: "Cancelled", total: "Advantage and disadvantage", bd: "" }] : [];
      dmRoll({ title: `${who}: ${d.k === "atk" ? (d.n || "Attack") : d.l}`, sub: d.k === "atk" ? "Attack roll" : d.k === "save" ? "Saving throw" : d.k === "init" ? "Initiative" : "Check", d20: { mod: bonus, label: "Result", adv: md.mode || null, parts: bonus ? [{ label: "Bonus", v: bonus }] : [] }, info: why },
        parts => { if (d.k === "atk") { u.lastCrit = !!(parts[0] && parts[0].crit); if (r && r.kind === "mon" && cb && cb.rows.includes(r)) spendNamed(r, d.n, false); render(); } });
    },
    dmCritClear() { S().ui.lastCrit = false; render(); },
    dmGrp(el) { S().ui.grp = el.dataset.v; render(); },
    dmJump() { const s = S(), cb = s.d.combat, id = cb ? cb.started && cb.rows[cb.turn] && cb.rows[cb.turn].id : s.d.walk.at; if (!id) return; pick(id); render(); },
    dmResToggle() { const u = S().ui; u.resOpen = !u.resOpen; if (u.resOpen) u.dtOpen = false; render(); refocus(); },
    // Step a damage type through none, resist, vulnerable, immune on the selected row; a player's setting is also kept on the card for the next fight.
    dmResCycle(el) {
      const r = sel(); if (!r) return; const ty = el.dataset.v, cur = resOf(r.fx, ty), nx = RES_STEPS[(RES_STEPS.indexOf(cur) + 1) % RES_STEPS.length];
      r.fx = (r.fx || []).filter(f => !(f.n === "Set" && f.ty === ty)).concat(nx ? mf.cleanFx([{ n: "Set", t: nx, ty }]) : []);
      if (r.card) { const d = S().d; d.pcfx = d.pcfx || {}; const list = r.fx.filter(f => f.n === "Set"); if (list.length) d.pcfx[r.card] = list; else delete d.pcfx[r.card]; }
      redraw();
    },
    dmPcResToggle(el) { const u = S().ui; u.pcRes = u.pcRes === el.dataset.id ? "" : el.dataset.id; render(); },
    dmPcRes(el) {
      const d = S().d, id = el.dataset.id, ty = el.dataset.v; if (!d.party[id]) return; d.pcfx = d.pcfx || {};
      const list = d.pcfx[id] || [], cur = resOf(list, ty), nx = RES_STEPS[(RES_STEPS.indexOf(cur) + 1) % RES_STEPS.length];
      const next = list.filter(f => !(f.n === "Set" && f.ty === ty)).concat(nx ? mf.cleanFx([{ n: "Set", t: nx, ty }]) : []);
      if (next.length) d.pcfx[id] = next; else delete d.pcfx[id];
      const cb = d.combat, row = cb && cb.rows.find(x => x.card === id); if (row) row.fx = (row.fx || []).filter(f => f.n !== "Set").concat(next);
      redraw();
    },
    dmTypeToggle() { const u = S().ui; u.dtOpen = !u.dtOpen; if (u.dtOpen) u.resOpen = false; render(); refocus(); },
    dmFxAdd() {
      const r = sel(); if (!r) return; const t = val("dm-fxt"), name = (val("dm-fxn") || "").trim() || (mf.CFX.find(x => x.id === t) || {}).label;
      const f = mf.cleanFx([{ n: name, r: parseInt(val("dm-fxr"), 10) || null, t, v: parseFloat(val("dm-fxv")), ty: val("dm-fxy") }]);
      if (!f.length) { toast("Pick a type for that effect"); return; }
      r.fx = (r.fx || []).concat(f).slice(0, 12); redraw();
    },
    // A tap switches it on, a second tap off. A creature can bring presets of its own (monster `presets`).
    dmFxPreset(el) { const r = sel(), n = el.dataset.n; if (!r) return; const on = (r.fx || []).some(f => f.n === n), own = ((monOf(r) || {}).presets || []).filter(p => p.n === n), add = own.length ? own : mf.PRESETS.filter(p => p.n === n); r.fx = (r.fx || []).filter(f => f.n !== n).concat(on ? [] : mf.cleanFx(add)).slice(0, 12); redraw(); },
    dmFxDel(el) { const r = sel(); if (!r) return; r.fx = (r.fx || []).filter((f, i) => i !== +el.dataset.i); redraw(); },
    dmTab(el) { const s = S(), moved = s.ui.tab !== el.dataset.v; s.ui.tab = el.dataset.v; s.ui.msg = ""; s.ui.confirm = ""; setConfirm(""); render(); if (moved) window.scrollTo(0, 0); },

    // ---- party
    dmImport() { importText(val("dm-code")); },
    dmPickFile() { const f = document.getElementById("dm-file"); if (f) f.click(); },
    dmImportFile(file) { file.text().then(importText, () => { S().ui.msg = "Could not open that file"; render(); }); },
    dmPcImg(el) { const c = S().d.party[el.dataset.id]; if (c) pickImage("pc:" + c.id, c.name); },
    dmPcImgDel(el) { removeImage("pc:" + el.dataset.id).then(() => { render(); toast("Image removed"); }); },
    dmCardRemove(el) {
      const d = S().d, id = el.dataset.id; if (!ask("card:" + id)) return;
      if (d.walk.at === id) { d.away.push(id); dm.walkNext(d); }
      d.away = d.away.filter(x => x !== id); delete d.party[id]; S().ui.sel = "";
      if (APP.modal && APP.modal.type === "dmQuick") closeModal();
      redraw();
    },
    dmPcToggle(el) { const u = S().ui, i = u.pcOff.indexOf(el.dataset.id); if (i >= 0) u.pcOff.splice(i, 1); else u.pcOff.push(el.dataset.id); render(); },
    dmQty(el) { const u = S().ui; u.qty = u.qty || {}; u.qty[el.dataset.id] = Math.max(1, Math.min(20, (u.qty[el.dataset.id] || 1) + Number(el.dataset.v))); render(); },
    dmPickAddQty(el) { const c = creatureFor(el.dataset.id), u = S().ui; if (!c) return; const k = Math.max(1, (u.qty && u.qty[el.dataset.id]) || 1); dm.addPick(S().d, c, k); if (u.qty) u.qty[el.dataset.id] = 1; persist(); render(); toast(`${k} ${c.name} added`); },
    dmPickCustom() {
      const name = (val("dm-qn") || "").trim(), hp = n("dm-qh", 0); if (!name || hp < 1) { toast("Name and HP needed"); return; }
      const c = dm.sanitizeCreature({ name, hp, ac: n("dm-qa", 10) }); dm.addPick(S().d, c, Math.max(1, Math.min(20, n("dm-qc", 1)))); redraw();
    },
    dmFightAdd(el) {
      const c = creatureFor(el.dataset.id), u = S().ui, cb = combat(); if (!c) return; const k = Math.max(1, (u.qty && u.qty[el.dataset.id]) || 1);
      const before = cb.rows.length; dm.addCreatures(cb, c, k, { hp: hpRule() }); dm.rollNew(cb, { mode: mInit() }); if (u.qty) u.qty[el.dataset.id] = 1; redraw(); const got = cb.rows.length - before; toast(got ? `${got} ${c.name} added` : "The fight is full");
    },
    // Start the fight: the chosen players and the picked enemies; enemies roll at once, then the sheet asks for the players' numbers.
    dmStartFight() {
      const s = S(); dm.startFight(s.d, { off: s.ui.pcOff || [], pcs: !!(s.d.opts && s.d.opts.pcInit), hp: hpRule() }); s.ui.sel = ""; s.ui.add = false; s.ui.prep = false; s.ui.tab = "combat"; persist();
      if (!(s.d.opts && s.d.opts.pcInit) && s.d.combat.rows.some(r => r.kind === "pc")) { render(); openInit(); } else render();
      window.scrollTo(0, 0);
    },
    dmLateParty(el) {
      const s = S(), cb = combat(), c = s.d.party[el.dataset.id]; if (!c || cb.rows.some(r => r.card === c.id)) return;
      const [made] = dm.addParty(cb, [c], s.d.pcfx); dm.sortRows(cb); s.ui.sel = made.id; persist(); render(); openInit(); toast(c.name + " joined");
    },
    dmDup() { const s = S(), cb = s.d.combat, r = sel(); if (!cb || !r) return; const made = dm.duplicateRow(cb, r, { hp: hpRule(), mode: mInit() }); if (made) { pick(made.id); redraw(); toast(made.name + " added"); } },
    dmAmt(el) { const input = document.getElementById("dm-wamt") || document.getElementById("dm-amt"); if (!input) return; const k = parseInt(el.dataset.n, 10) || 0; input.value = k === 0 ? "" : String(Math.max(0, (parseInt(input.value, 10) || 0) + k)); if (APP.dmm) APP.dmm.ui.amt = input.value; input.focus({ preventScroll: true }); },
    dmInitDone() {
      const s = S(), cb = s.d.combat; closeModal(); if (!cb) return; dm.sortRows(cb);
      const first = !cb.started; if (first) dm.nextTurn(cb); redraw(); if (first) window.scrollTo(0, 0);
    },
    dmCloseFight() { if (!ask("closefight")) return; const s = S(); s.d.combat = null; s.ui.prep = false; s.ui.sel = ""; redraw(); },

    // ---- combat
    dmNewCombat() { S().d.combat = dm.newCombat(); redraw(); },
    dmAddParty() { const cb = combat(); dm.addParty(cb, dm.missingParty(S().d, cb), S().d.pcfx); dm.sortRows(cb); redraw(); },
    // Roll initiative: enemies roll now, heroes are cleared and the sheet opens for their numbers.
    dmRollInit() { const cb = combat(), pcs = !!(S().d.opts && S().d.opts.pcInit); delete cb.resume; cb.rows.forEach(r => { if (r.kind === "pc") r.init = null; }); dm.rollEnemies(cb, { pcs, mode: mInit() }); persist(); render(); if (!pcs) openInit(); },
    dmNext() {
      const s = S();
      if (!s.d.combat) { if (!dm.walkList(s.d).length) return; dm.walkNext(s.d); pick(s.d.walk.at); redraw(); return; }
      const cb = combat(); if (!cb.rows.some(r => r.init != null)) dm.rollInit(cb); dm.nextTurn(cb); S().ui.grp = ""; pick("");
      const cur = cb.rows[cb.turn], back = cur && cur.kind === "mon" && !cur.out ? mt.startTurn(monOf(cur), cur, rollDie) : []; redraw(); if (back.length) toast(mt.rechargeText(back)); },
    dmXpMode(el) { const o = S().d.opts; if (dm.XP_MODES.some(m => m[0] === el.dataset.v)) o.xpMode = el.dataset.v; persist(); render(); },
    dmEndCombat() { const u = S().ui; if (S().d.combat) S().d.combat.over = true; persist(); u.confirm = ""; render(); window.scrollTo(0, 0); },
    dmRowOpen(el) { openModal({ type: "dmRow", id: el.dataset.id }); },
    dmAddBook() {
      const c = S().d.creatures.find(x => x.id === val("dm-bk")); if (!c) return;
      const cb = combat(); dm.addCreatures(cb, c, Math.max(1, Math.min(20, n("dm-bkn", 1))), { hp: hpRule() });
      dm.sortRows(cb); redraw();
    },
    dmAddQuick() {
      const name = (val("dm-qn") || "").trim(), hp = n("dm-qh", 0);
      if (!name || hp < 1) { toast("Name and HP needed"); return; }
      const cb = combat(); dm.addCreatures(cb, { name, hp, ac: n("dm-qa", 10), init: n("dm-qi", 0), xp: 0 }, Math.max(1, Math.min(20, n("dm-qc", 1))));
      dm.rollNew(cb, { mode: mInit() }); redraw();
    },
    dmDamage() {
      const r = row(), a = n("dm-amt", 0); if (!r || a < 1) return;
      const u = S().ui, t = mf.takeDamage(monOf(r) || {}, mf.modsOf(r), a, u.dtype), c = dm.damage(r, t.n); dm.recordHit(S().d.combat || S().d.walk, r, "dmg", t.n, u.dtype); u.dtype = ""; refreshRow();
      toast(c ? `${r.name} takes ${t.n}. Concentration DC ${c.dc}` : `${r.name} takes ${t.n}${t.mode ? " (" + t.mode + ")" : ""}`);
    },
    dmHeal() { const r = row(), a = n("dm-amt", 0); if (!r || a < 1) return; dm.heal(r, a); dm.recordHit(S().d.combat || S().d.walk, r, "heal", a, ""); refreshRow(); },
    dmTemp() { const r = row(), a = n("dm-amt", 0); if (!r || a < 1) return; dm.setTemp(r, a); refreshRow(); },
    dmCond(el) {
      const r = row(); if (!r) return; const name = el.dataset.n, i = r.conds.findIndex(c => c.n === name);
      if (i >= 0) r.conds.splice(i, 1);
      else { if (mf.condImmune(monOf(r), name)) { toast(`${r.name} is immune to ${name}`); return; } const rounds = parseInt(val("dm-rounds"), 10); r.conds.push({ n: name, r: Number.isFinite(rounds) && rounds > 0 ? Math.min(99, rounds) : null }); }
      refreshRow();
    },
    dmConc() { const r = row(); if (!r) return; r.conc = !r.conc; refreshRow(); },
    dmOut() { const r = row(); if (!r) return; r.out = !r.out; refreshRow(); },
    dmRowSave() {
      const r = row(); if (!r) return;
      const nm = (val("dm-rn") || "").trim(); if (nm) r.name = nm.slice(0, 60);
      r.note = (val("dm-rt") || "").trim().slice(0, 200); r.alias = (val("dm-ral") || "").trim().slice(0, 40);
      { const iv = parseInt(val("dm-ri"), 10), v = Number.isFinite(iv) ? Math.max(-20, Math.min(60, iv)) : null; if (v !== r.init) dm.setInit(S().d.combat, r, v); } closeModal(); refreshRow(); if (!(nm && sameName(S().d.combat.rows, r, r.name))) toast("Saved");
    },
    dmRowRemove() { const r = row(); if (!r || !ask("row:" + r.id)) return; dm.removeRow(S().d.combat, r.id); closeModal(); redraw(); },

    // ---- inputs that act on change
    dmField(el) {
      const s = S(), f = el.dataset.dmf; if (!s) return;
      if (f === "init") { const cb = s.d.combat, r = cb && cb.rows.find(x => x.id === el.dataset.id); if (!r) return; const v = parseInt(el.value, 10); dm.setInit(cb, r, Number.isFinite(v) ? Math.max(-20, Math.min(60, v)) : null); redraw(); }
      else if (f === "encn") { s.d.enc.n = Math.max(1, Math.min(12, parseInt(el.value, 10) || 1)); redraw(); }
      else if (f === "enclv") { s.d.enc.lv = Math.max(1, Math.min(20, parseInt(el.value, 10) || 1)); redraw(); }
      else if (f === "b-load") { if (el.value && dm.loadEncounter(s.d, el.value)) { const e = s.d.encs.find(x => x.id === el.value); redraw(); toast(e.name + " loaded"); } }
      else if (f === "b-note") { dm.editMark(s.d, el.dataset.id, { note: el.value }); persist(); }
      else if (f.startsWith("g-")) studio.swField(el);
      else if (f.startsWith("b-")) { s.ui[f.slice(2)] = el.value; s.ui.limit = 40; render(); }
      else if (f === "rwxp" || f === "rwgp") rwLive(el, false);
      else if (f === "cr") { const xp = document.getElementById("dc-xp"); if (xp && el.value) xp.value = dm.crXp(el.value); }
    },

    // ---- prep
    dmEncDiff(el) { S().d.enc.diff = el.dataset.v; redraw(); },
    dmEncSkip(el) { const k = S().d.enc.skip, i = k.indexOf(el.dataset.id); if (i >= 0) k.splice(i, 1); else k.push(el.dataset.id); redraw(); },
    dmPickAdd(el) { addPickById(el.dataset.id); },
    dmPickAddId(el) { addPickById(el.dataset.id); },
    dmPickQty(el) { const p = S().d.enc.picks, x = findPick(el); if (!x) return; x.qty += Number(el.dataset.v); if (x.qty < 1) p.splice(p.indexOf(x), 1); x.qty = Math.min(99, x.qty); redraw(); },
    dmEncClear() { S().d.enc.picks = []; redraw(); },
    dmEncToCombat() { const s = S(); dm.addEncounterToCombat(s.d, hpRule()); dm.rollNew(s.d.combat, { mode: mInit() }); s.ui.tab = "combat"; redraw(); },
    dmCreatureNew() { openModal({ type: "dmCreature", id: "" }); },
    dmCreatureEdit(el) { openModal({ type: "dmCreature", id: el.dataset.id }); },
    dmCreatureSave(el) {
      const c = dm.sanitizeCreature({ id: el.dataset.id || undefined, name: val("dc-n"), cr: val("dc-cr"), xp: val("dc-xp"), hp: val("dc-hp"), ac: val("dc-ac"), init: val("dc-in"), note: val("dc-nt") });
      if (!c) { toast("Name needed"); return; }
      const list = S().d.creatures, i = list.findIndex(x => x.id === c.id);
      if (i >= 0) list[i] = c; else list.push(c);
      closeModal(); redraw(); toast("Creature saved");
    },
    dmCreatureDelete(el) {
      if (!ask("cr:" + el.dataset.id)) return; const s = S(), id = el.dataset.id;
      s.d.creatures = s.d.creatures.filter(x => x.id !== id); s.d.enc.picks = s.d.enc.picks.filter(p => p.cid !== id);
      closeModal(); redraw();
    },

    // ---- table screen (player view)
    dmViewOpen() { loadPortraits().then(() => { if (APP.screen === "dmview") render(); }); loadImages().then(() => { if (APP.screen === "dmview") render(); }); APP.screen = "dmview"; render(); window.scrollTo(0, 0); },
    dmViewBack() { APP.screen = "dmmode"; if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); render(); },
    dmViewCtl() { const u = S().ui; u.vctl = u.vctl === false; render(); },
    dmViewNums() { const u = S().ui; u.vnums = !u.vnums; render(); },
    dmViewFull() { const d = document; if (d.fullscreenElement) d.exitFullscreen().catch(() => { }); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => toast("Full screen blocked")); else toast("Full screen not available"); },
    dmViewWindow() { const w = window.open(location.href.split("#")[0] + "#dmview", "cr-table", "popup,width=1280,height=720"); if (!w) toast("Pop-up blocked"); },
    dmViewClose() { window.close(); if (!window.closed) { APP._dmViewWindow = false; APP.screen = "dmmode"; render(); } },
    // table settings: nothing here is stored until the cleaner has checked it, so a bad value cannot reach the screen
    dmTblSet(el) { const t = S().d.table, k = el.dataset.k; t[k] = el.dataset.v; S().d.table = dm.cleanTable(t); redraw(); },
    dmTblTog(el) { const t = S().d.table, k = el.dataset.k; if (k.startsWith("show.")) t.show[k.slice(5)] = !t.show[k.slice(5)]; else t[k] = !t[k]; S().d.table = dm.cleanTable(t); redraw(); },
    dmTblCycle(el) { const t = S().d.table, k = el.dataset.k, list = dm.TABLE_OPTS[k]; t[k] = list[(list.indexOf(t[k]) + 1) % list.length]; S().d.table = dm.cleanTable(t); redraw(); toast("Enemy HP: " + t[k]); },
    dmMsgPush() {
      const title = (val("tb-mt") || "").trim(), text = (val("tb-mx") || "").trim();
      if (!title && !text) { toast("Message is empty"); return; }
      S().d.table.msg = { on: true, title, text }; S().d.table = dm.cleanTable(S().d.table); redraw(); toast("Pushed to screen");
    },
    dmMsgClear() { S().d.table.msg.on = false; redraw(); },
    dmRowHide() { const r = row(); if (!r) return; r.hid = !r.hid; refreshRow(); },
    dmRowHideId(el) { const cb = S().d.combat, r = cb && cb.rows.find(x => x.id === el.dataset.id); if (!r) return; r.hid = !r.hid; redraw(); },
    dmAddToggle() { const u = S().ui; u.add = !u.add; render(); },
    dmAlly() { const r = row(); if (!r) return; r.ally = !r.ally; refreshRow(); },

    // ---- bestiary
    dmBView(el) { const u = S().ui; u.view = el.dataset.v; u.limit = 40; render(); },
    dmBFilters() { const u = S().ui; u.filters = !u.filters; render(); },
    dmBDeep() { const u = S().ui; u.deep = !u.deep; u.limit = 40; render(); },
    dmBTrait(el) { const u = S().ui, v = el.dataset.v; u.traits = u.traits.includes(v) ? u.traits.filter(x => x !== v) : [...u.traits, v]; u.limit = 40; render(); },
    dmBReset() { const u = S().ui, b = bestUi(); ["crMin", "crMax", "mtype", "size", "src", "tag", "traits"].forEach(k => { u[k] = b[k]; }); u.q = ""; u.limit = 40; render(); },
    dmBDir() { const u = S().ui; u.desc = !u.desc; render(); },
    dmBOpen(el) { if (!wide()) { actions.dmMonOpen(el); return; } const u = S().ui; u.bsel = el.dataset.id; u.lastCrit = false; render(); const p = document.querySelector(".bst-pane"); if (p) p.scrollTop = 0; },
    dmBPin(el) { const d = S().d, id = el.dataset.id; dm.editMark(d, id, { pin: !(d.marks[id] && d.marks[id].pin) }); redraw(); },
    dmBTag(el) { const d = S().d, id = el.dataset.id, t = el.dataset.v, have = (d.marks[id] && d.marks[id].tags) || []; dm.editMark(d, id, { tags: have.includes(t) ? have.filter(x => x !== t) : [...have, t] }); redraw(); },
    dmBTagNew(el) {
      const box = document.getElementById("dm-newtag"), t = String((box && box.value) || "").trim(), id = (el.dataset && el.dataset.id) || (APP.modal && APP.modal.type === "dmMon" ? APP.modal.id : S().ui.bsel);
      if (!t || !id) return; const d = S().d; dm.editMark(d, id, { tags: [...((d.marks[id] && d.marks[id].tags) || []), t] }); redraw();
    },
    dmBDraw() { const s = S(); s.ui.draw = sample(found(APP, s), 3).map(m => m.id); render(); },
    dmBDrawClear() { S().ui.draw = []; render(); },
    dmBDiff(el) { S().ui.diff = el.dataset.v; render(); },
    // Replaces the encounter list with a random group drawn from what the filters show.
    dmBBuild() {
      const s = S(), d = s.d, group = buildGroup(found(APP, s), dm.encounterLevels(d), s.ui.diff, Math.random, { water: s.ui.traits.includes("swim") || s.ui.tag === "Underwater" });
      if (!group.length) { toast("No creature fits the budget"); return; }
      if (d.enc.picks.length && !ask("bbuild")) { toast("Tap again to replace the encounter"); return; }
      d.enc.picks = []; group.forEach(g => { const c = creatureFor(g.id); if (c) dm.addPick(d, c, g.qty); }); redraw();
    },
    dmBFight(el) {
      const c = creatureFor(el.dataset.id); if (!c || !S().d.combat) return;
      dm.addCreatures(S().d.combat, c, 1, { hp: hpRule() }); dm.rollNew(S().d.combat, { mode: mInit() }); redraw(); toast(c.name + " added to fight");
    },
    dmMore() { S().ui.limit += 40; render(); },
    dmMonOpen(el) {
      if (APP.modal && ["dmRow", "dmCreature"].includes(APP.modal.type)) { APP._under = APP.modal; APP._underScroll = document.querySelector(".modal-body")?.scrollTop || 0; }
      openModal({ type: "dmMon", id: el.dataset.id });
    },
    dmMonEnc() { addPickById(monId()); },
    dmMonCombat() {
      const c = creatureFor(monId()); if (!c) return;
      // With no fight running the creature goes on the new fight's list, so the party is not left out.
      if (!S().d.combat) { dm.addPick(S().d, c); persist(); APP._under = null; closeModal(); actions.dmPrep(); toast(c.name + " added"); return; }
      const cb = combat(); dm.addCreatures(cb, c, 1, { hp: hpRule() }); dm.rollNew(cb, { mode: mInit() });
      APP._under = null; closeModal(); redraw(); toast(c.name + " added to combat");
    },
    dmMonCopy() {
      const c = creatureFor(monId()); if (!c) return;
      const list = S().d.creatures;
      if (list.some(x => x.mid && x.mid === c.mid)) { toast("Already in your book"); return; }
      const copy = dm.sanitizeCreature({ ...c, id: undefined }); list.push(copy); persist(); render(); toast("Copied to book");
    },

    // ---- rewards
    // Typing in Bonus XP / Gold updates the totals as you go; the field itself is not redrawn.
    dmRwLive(el) { rwLive(el, true); },
    // Adds each character's share to its party card (once per fight). Cards are this device's copy; players still add XP on their own sheet.
    dmRwApply() {
      const s = S(), cb = s.d.combat; if (!cb || cb.paid) return;
      if (!ask("rwapply")) return;
      const p = rewardPlan(s.d); let n = 0;
      p.people.forEach(({ c, known, base }) => { if (!known || !s.d.party[c.id]) return; s.d.party[c.id].xp = base + p.xp.each; n++; });
      dm.markPaid(s.d); persist(); render();
      toast(n ? `XP added to ${n} ${n === 1 ? "card" : "cards"}` : "No card has XP to add to");
    },
    dmRwSkip(el) { const k = S().d.rw.skip, i = k.indexOf(el.dataset.id); if (i >= 0) k.splice(i, 1); else k.push(el.dataset.id); redraw(); },
    async dmRwCopy() {
      const p = rewardPlan(S().d);
      const lines = [`Reward: ${p.xp.each} XP and ${p.gp.each} gp each (${p.n} ${p.n === 1 ? "character" : "characters"})`];
      p.people.forEach(({ c, up }) => lines.push(`${c.name}: level ${c.level}${up > c.level ? ` -> ${up}` : ""}`));
      try { await navigator.clipboard.writeText(lines.join("\n")); toast("Summary copied"); } catch (e) { toast("Could not copy"); }
    },

    // ---- player side: send a snapshot of this character to the DM
    dmSendOpen() {
      const c = APP.char; if (!c) return;
      const card = dm.makeCard(c, deriveCharacter(c));
      openModal({ type: "dmSend", name: c.name, code: dm.encodeCard(card), card });
    },
    async dmSendCopy() {
      const m = APP.modal; if (!m) return;
      try { await navigator.clipboard.writeText(m.code); toast("Code copied"); }
      catch (e) { const t = document.getElementById("dm-send"); if (t) { t.focus(); t.select(); } toast("Select and copy the code"); }
    },
    dmSendSave() {
      const m = APP.modal; if (!m) return;
      const safe = String(m.name).replace(/[^\w-]+/g, "-").slice(0, 30) || "character";
      shareOrDownload(`dm-card-${safe}-${dateStamp()}.json`, JSON.stringify(dm.cardFile(m.card), null, 1));
    }
  };
  // Quick edit, hide, personality, undo, screen options.
  Object.assign(actions, {
    dmUndo() {
      track(); const cb = S().d.combat, last = UNDO.pop(); if (!last) { toast("Nothing to undo"); return; }
      const d = S().d, o = JSON.parse(last), c = o.c;
      if (cb && c) { cb.round = c.round; cb.turn = c.turn; cb.started = c.started; cb.rows = c.rows.map(dm.makeRow); if (c.resume) cb.resume = c.resume; else delete cb.resume; }
      o.p.forEach(([id, cur, temp, conds, conc, exh]) => { const card = d.party[id]; if (card) Object.assign(card, { cur, temp, conds, conc, exh }); });
      [d.walk.order, d.walk.at, d.walk.n, d.walk.rolls] = o.w; d.away = o.a; S().ui.sel = "";
      mark.state = stateOf(d); S().ui.undoN = UNDO.length; dm.save(S().d); render(); toast("Undone");
    },
    dmHideRow(el) { const cb = S().d.combat, r = cb && cb.rows.find(x => x.id === (el.dataset.id || (APP.modal && APP.modal.id))); if (!r) return; r.hid = !r.hid; redraw(); toast(r.hid ? r.name + " hidden from TV" : r.name + " shown on TV"); },
    dmPickHid(el) { const p = findPick(el); if (p) { p.hid = !p.hid; redraw(); } },
    dmPers(el) { const cb = S().d.combat, r = cb && cb.rows.find(x => x.id === (el.dataset.id || (APP.modal && APP.modal.id) || S().ui.sel)); if (!r || r.kind === "pc") return; r.pers = r.pers === el.dataset.v ? "" : el.dataset.v; redraw(); },
    dmQuickOpen(el) { pick(el.dataset.id); openModal({ type: "dmQuick", id: el.dataset.id }); },
    dmScreenOpen() { openModal({ type: "dmScreen" }); },
    dmScreenClose() { closeModal(); },
    dmFightsOpen() { openModal({ type: "dmFights" }); },
    dmFightSave() {
      const d = S().d, nm = String(val("dm-fname") || "").trim() || "Fight " + new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
      if (!dm.saveFight(d, nm)) { toast("No fight to save"); return; } redraw(); toast("Fight saved");
    },
    dmFightLoad(el) {
      const d = S().d, id = el.dataset.id, live = d.combat && d.combat.rows.length;
      if (live && !ask("fl:" + id)) return;
      if (!dm.loadFight(d, id)) return; S().ui.prep = false; S().ui.sel = ""; closeModal(); redraw(); toast("Fight loaded");
    },
    dmFightDel(el) { if (!ask("fd:" + el.dataset.id)) return; dm.deleteFight(S().d, el.dataset.id); redraw(); },
    dmDeath(el) { const t = S().d.table, k = el.dataset.k, v = el.dataset.v; t.death = dm.cleanDeath(Object.assign({}, t.death, { [k]: k === "ms" ? Number(v) : k === "style" ? v : v === "1" })); redraw(); }
  });
  // Every action is checked before and after, so no change to the fight can miss Undo (the table window's turns included).
  Object.keys(actions).forEach(k => {
    const f = actions[k]; if (typeof f === "function" && k !== "dmUndo") actions[k] = function (el) { held = null; track(); const out = f.call(this, el); track(); return out; };
  });
  return Object.assign(actions, studio);
}
