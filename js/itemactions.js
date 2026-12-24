// What the buttons of a magic item do: choose its weapon or version, use a power, cast from it. The windows are in
// js/views/magicview.js, the rules in js/magic.js. Nothing is spent until the button in the window is pressed; a power
// with a roll is paid when the first die lands. ASCII only.
import { itemById, itemCategory } from "./gear.js";
import { findByName, allWeapons } from "./data.js";
import { deriveCharacter, slotRows, ABILITY_LABEL } from "./rules.js";
import { evalExpr, syncHp } from "./effects.js";
import { arm, live } from "./duration.js";
import { applyBase, applyPick, isDrink, needsSetup, setupGroups, settleFx, spendCharges, itemDef } from "./magic.js";
import { usesOf, onNow, fxName, diceFor, tileCost } from "./views/magicview.js";
import { ensureLuck } from "./riders.js";
import { wieldedId } from "./play.js";

export function itemActions(APP, h) {
  const { render, toast, openModal, closeModal, saveAndRender, save, newId, inCombat, markSpent, healSelf, gainTempHp, showRoll, rollFormula, rollSpec, unequip, openCast, act } = h;
  const weapons = () => allWeapons(APP.library, APP.campaign);
  const find = (it, i) => usesOf(APP, APP.char, it).find(u => u.i === i);

  // The last charge: roll a d20, on a 1 the item is destroyed.
  function lastCharge(it) {
    setTimeout(() => {
      const c = APP.char, r = rollFormula("1d20"); if (!c || !itemById(c, it.id)) return;
      showRoll(`${it.name}, last charge`, [{ label: r.total === 1 ? "Destroyed" : "Holds", total: r.total, bd: "1d20, destroyed on a 1" }]);
      if (r.total === 1) act("removeItem", { id: it.id });
    }, 900);
  }
  // Charges, the item itself when it is used up, and the action.
  function pay(it, u, n) {
    const c = APP.char, last = u.r && n > 0 ? spendCharges(c, it, u.r, n) : false;
    if (isDrink(it)) { it.qty = Math.max(0, (it.qty == null ? 1 : it.qty) - 1); if (!it.qty) unequip(it.id, true); }
    if (u.cost === "Attack") markSpent({ swing: true, cost: "Action" }); else markSpent({ cost: u.cost });
    if (last) lastCharge(it);
  }
  const once = fn => { let done = false; return () => { if (!done) { done = true; fn(); } }; };

  function run(it, u, n, give) {
    const c = APP.char, d = deriveCharacter(c), name = fxName(it, u);
    if (give) { pay(it, u, n); closeModal(); saveAndRender(); toast(`${it.name} given`); return; }
    const on = u.on && onNow(c, it, u);
    if (on) { c.spellfx = c.spellfx.filter(x => x.id !== on.id); syncHp(c); closeModal(); saveAndRender(); toast(`${name} ended`); return; }
    if (u.strike) { closeModal(); act("attackRoll", { id: it.id, spend: u.cost, title: u.n }); return; }
    if (u.roll) {
      const r = u.roll, dice = r.dice ? diceFor(r, n) : "", spec = { title: name, info: [], notes: u.note || "", d20: r.atk != null ? { mod: evalExpr(r.atk, c) - c.exhaustion * 2, label: "To hit" } : null };
      if (r.save) spec.info.push({ label: `${r.save} save`, total: r.dc, bd: `DC${r.half ? " \u00b7 half damage on a success" : ""}` });
      if (dice) spec.dmg = { dice, mod: r.abil ? d.mods[r.abil] : 0, type: (r.type || "").toLowerCase(), label: r.label || "Damage", ...(r.save && !r.full && !r.onPass ? { save: { ab: r.save, dc: r.dc, half: !!r.half } } : {}) };
      closeModal();
      if (!spec.d20 && !spec.dmg) { pay(it, u, n); saveAndRender(); showRoll(name, [{ label: `${r.save} save`, total: r.dc, bd: u.note || "" }]); return; }
      rollSpec(spec, { onRoll: once(() => { pay(it, u, n); save(); render(); }) }); return;
    }
    pay(it, u, n);
    const says = [];
    if (u.fx) {
      const scope = u.scope === "item" ? it.id : u.scope === "hand" ? wieldedId(c) : u.on ? it.id : "", held = u.scope === "hand" ? itemById(c, scope) : null;
      const rounds = u.rounds || (u.mins && u.mins <= 10 ? u.mins * 10 : undefined);
      c.spellfx = [...live(c.spellfx).filter(x => x.name !== name), arm({ id: newId(), name, level: 0, conc: false, effects: settleFx(u.fx, { speed: d.speed }), rounds, ...(scope ? { item: scope } : {}) }, inCombat())];
      syncHp(c); says.push(held ? `on ${held.name}` : "active");
    }
    if (u.temp) { gainTempHp(u.temp); }
    if (u.heal) {
      const r = typeof u.heal === "string" ? rollFormula(u.heal) : null, got = healSelf(r ? r.total : u.heal);
      if (r) showRoll(name, [{ label: "Healing", total: r.total, bd: `${u.heal} [${r.rolls.join(", ")}]` }]);
      says.push(`+${got} HP`);
    }
    if (u.slot) {
      const used = c.spellcasting.slotsUsed, row = slotRows(c.class, c.level).filter(r => r.level <= u.slot && used[r.level - 1] > 0).pop();
      if (row) used[row.level - 1] -= 1; says.push(row ? `level ${row.level} slot back` : "no spent slot");
    }
    if (u.perm) {
      const p = u.perm, was = c.abilities[p.abil], now = Math.max(was, Math.min(p.cap, was + p.v)); c.abilities[p.abil] = now; syncHp(c);
      says.push(`${ABILITY_LABEL[p.abil]} ${was} to ${now}`);
    }
    closeModal(); saveAndRender(); toast(`${name}: ${says.join(", ") || "used"}`);
  }

  return {
    itemUse(el) {
      const c = APP.char, it = itemById(c, el.dataset.id); if (!it) return;
      if (needsSetup(it, weapons())) { openModal({ type: "itemSetup", id: it.id, then: "use", cost: el.dataset.cost || "" }); return; }
      const all = usesOf(APP, c, it).filter(u => !el.dataset.cost || tileCost(u) === el.dataset.cost); if (!all.length) return;
      if (all.length === 1 && all[0].kind === "cast") { openCast(it, all[0]); return; }
      openModal({ type: "itemUse", id: it.id, cost: el.dataset.cost || "", i: all.length === 1 ? all[0].i : null, n: 0 });
    },
    itemUsePick(el) {
      const it = itemById(APP.char, APP.modal.id), u = it && find(it, el.dataset.i); if (!u || u.block) return;
      if (u.kind === "cast") { openCast(it, u); return; }
      APP.modal.i = APP.modal.i === u.i ? null : u.i; APP.modal.n = 0; render();
    },
    itemUseN(el) { APP.modal.n = +el.dataset.n; render(); },
    itemUseGo(el) {
      const it = itemById(APP.char, APP.modal.id), u = it && find(it, el.dataset.i); if (!u) return;
      if (u.block) { toast(u.block); return; }
      run(it, u, +el.dataset.n || u.ch, el.dataset.k === "give");
    },
    // Casting from an item: called by the cast window once it is paid for.
    itemPay(it, u, n) { pay(it, u, n); },
    itemSetup(el) { openModal({ type: "itemSetup", id: el.dataset.id, all: !!el.dataset.all }); },
    itemSetupPick(el) { const m = APP.modal; m.sel = { ...(m.sel || {}), [el.dataset.k]: el.dataset.v }; render(); },
    itemSetupSave() {
      const c = APP.char, m = APP.modal, it = itemById(c, m.id); if (!it) return;
      const sel = m.sel || {}, groups = setupGroups(it, weapons(), !!m.all);
      groups.forEach(g => { const v = sel[g.key]; if (!v) return; if (g.key === "base") applyBase(it, v, weapons()); else applyPick(it, v); });
      c.spellfx = (c.spellfx || []).filter(x => x.item !== it.id); // a power that was running belonged to the old version
      ensureLuck(c); syncHp(c); closeModal(); saveAndRender();
      if (m.then === "use") { act("itemUse", { id: it.id, cost: m.cost }); return; }
      toast(`${it.name} is ready`);
    }
  };
}
export const itemKind = it => { const k = itemCategory(it); return k === "potion" ? "Potion" : k === "scroll" ? "Scroll" : "Magic item"; };
export const hasPowers = it => { const d = itemDef(it); return !!(d && (d.uses || d.casts || (d.picks && d.picks.options.some(o => o.uses || o.casts)))); };
