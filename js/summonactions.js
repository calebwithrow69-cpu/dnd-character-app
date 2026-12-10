// Summons actions: add after a summoning spell, deal damage and heal, edit, dismiss. Merged into ACTIONS by app.js. ASCII only.
import * as sm from "./summons.js";
import { findByName } from "./data.js";

export function summonActions({ APP, render, toast, openModal, closeModal, save }) {
  const flag = id => { const e = document.getElementById(id); if (!e) return; e.classList.add("bad"); e.focus(); e.addEventListener("input", () => e.classList.remove("bad"), { once: true }); };
  const $ = id => document.getElementById(id);
  const val = id => { const e = $(id); return e ? e.value : ""; };
  const n = v => { const x = parseInt(v, 10); return Number.isFinite(x) ? x : null; };
  const mon = id => ((APP.library && APP.library.monsters) || []).find(x => x.id === id);
  const row = el => sm.find(APP.char, (el && el.dataset && el.dataset.id) || (APP.modal && APP.modal.id));
  const amt = () => { const v = n(val("sm-amt")); return v != null && v > 0 ? v : 0; };
  const refocus = () => setTimeout(() => { const e = $("sm-amt"); if (e) { e.value = ""; e.focus(); } }, 0);
  // A roll on a summon's stat block reads APP.smm for the Advantage switch and the crit flag; DM mode keeps its own.
  const ui = () => { APP.smm = APP.smm || { d: { combat: null, mons: [] }, ui: { adv: "", lastCrit: false, confirm: "" } }; return APP.smm; };
  // The add form's typed values, kept when a chip or search redraws the window.
  const snap = m => {
    m.f = { ...(m.f || {}), name: val("sm-name"), count: val("sm-count") || 1, hp: val("sm-hp"), ac: val("sm-ac"), atk: val("sm-atk"), dmg: val("sm-dmg"), type: val("sm-type") };
    if ($("sm-q")) m.q = val("sm-q");
  };
  const actions = {
    smList() { openModal({ type: "summons" }); },
    smOpen(el) { ui(); openModal({ type: "summon", id: el.dataset.id }); },
    smBack() { closeModal(); },
    smEdit() { const m = APP.modal; if (m) { m.edit = !m.edit; render(); } },
    smEditSave(el) {
      const r = row(el); if (!r) return;
      sm.edit(r, { name: val("sm-e-name"), hp: n(val("sm-e-hp")), cur: n(val("sm-e-cur")), ac: n(val("sm-e-ac")) });
      APP.modal.edit = false; save(); render();
    },
    smDamage(el) {
      const r = row(el), a = amt(); if (!r) return; if (!a) { flag("sm-amt"); toast("Type an amount first"); return; }
      sm.hit(r, a); save(); render(); refocus(); toast(r.cur === 0 ? `${r.name} is down` : `${r.name} takes ${a}`);
    },
    smHeal(el) { const r = row(el), a = amt(); if (!r) return; if (!a) { flag("sm-amt"); toast("Type an amount first"); return; } sm.mend(r, a); save(); render(); refocus(); toast(`${r.name} heals ${a}`); },
    smTemp(el) { const r = row(el), a = amt(); if (!r) return; if (!a) { flag("sm-amt"); toast("Type an amount first"); return; } sm.temp(r, a); save(); render(); refocus(); },
    smDismiss(el) {
      const c = APP.char, r = row(el); if (!r) return;
      const gone = sm.dismiss(c, r.id); save(); closeModal();
      if (gone) toast(`Dismissed ${gone.row.name}`, { action: "Undo", onAction: () => { c.summons.splice(Math.min(gone.i, c.summons.length), 0, gone.row); save(); render(); } });
    },
    smAddOpen() { openModal({ type: "summonAdd", spell: "", lvl: 0, bound: false, f: { pick: "custom", count: 1 }, q: "" }); },
    // Called after a summoning spell is cast (app.js castWith).
    smCast(name, lvl) {
      const sp = findByName(APP.library.spells, name), e = sm.entryFor(name); if (!e) return false;
      const first = e.opts && e.opts.length ? mon(((APP.library.monsters || []).find(x => x.name.toLowerCase() === e.opts[0].toLowerCase()) || {}).id) : null;
      const d = sm.defaults(e, first, APP.char, sp && sp.text);
      openModal({ type: "summonAdd", spell: name, lvl, bound: !!(sp && sp.conc), f: { pick: first ? first.id : "custom", count: 1, name: d.name, hp: d.hp || "", ac: d.ac == null ? "" : d.ac }, q: "" });
      return true;
    },
    smPick(el) {
      const m = APP.modal; if (!m || m.type !== "summonAdd") return; snap(m); const id = el.dataset.v; m.f.pick = id;
      const count = m.f.count;
      if (id === "custom") { const e = m.spell ? sm.entryFor(m.spell) : null, sp = m.spell ? findByName(APP.library.spells, m.spell) : null, d = sm.defaults(e, null, APP.char, sp && sp.text); m.f = { ...m.f, name: d.name === "Summon" && m.f.name ? m.f.name : d.name, hp: d.hp || "", ac: d.ac == null ? "" : d.ac, count }; }
      else { const mo = mon(id); if (mo) { const d = sm.defaults(null, mo, APP.char); m.f = { ...m.f, name: d.name, hp: d.hp, ac: d.ac, count }; } }
      render();
    },
    smSearch() { const m = APP.modal; if (!m) return; snap(m); render(); },
    smAdd() {
      const m = APP.modal, c = APP.char; if (!m || m.type !== "summonAdd") return; snap(m);
      const f = m.f, hp = n(f.hp), name = String(f.name || "").trim();
      if (!name) { flag("sm-name"); toast("Enter a name first"); return; }
      if (!hp || hp < 1) { flag("sm-hp"); toast("Enter HP first"); return; }
      const lib = f.pick && f.pick !== "custom" ? mon(f.pick) : null, dmg = String(f.dmg || "").trim();
      const cust = lib ? null : { size: "Medium", speed: "30 ft.", atk: dmg ? [{ n: "Attack", b: n(f.atk) || 0, d: dmg, t: f.type || "Slashing" }] : [] };
      const rows = sm.build({ name, mid: lib ? lib.id : "", hp, ac: n(f.ac) == null ? 10 : n(f.ac), bonus: lib ? sm.defaults(null, lib).bonus : 0, count: n(f.count) || 1, spell: m.spell || "", slot: m.lvl || 0, bound: !!m.bound, cust });
      const k = sm.add(c, rows); save(); closeModal();
      toast(k ? (k > 1 ? `Added ${k} summons` : "Summon added") : "Summon list full");
    }
  };
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target && e.target.id === "sm-amt") { e.preventDefault(); actions.smDamage({ dataset: {} }); } });
  return actions;
}
