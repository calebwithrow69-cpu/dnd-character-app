// Advanced sheet > Gear: readiness strip (AC, load, attunement), saved loadouts, and worn gear as rows.
// A loadout is a named copy of c.equipment. Tapping one opens a preview; nothing changes until you confirm.
import { esc, ICONS, kRow, kGroup } from "../ui.js";
import { SLOTS, itemById, fitsOk, computeAC, itemCategory } from "../gear.js";
import { carried, fmtLb } from "../weights.js";

const GROUPS = [["Weapons", "amber", ["main", "off", "ranged"]], ["Armor and clothing", "green", ["head", "cloak", "armor", "gloves", "boots"]], ["Accessories", "blue", ["neck", "belt", "ring1", "ring2"]]];
const SLOT_ICON = { head: "shield", neck: "star", cloak: "shield", armor: "shield", gloves: "shield", belt: "gear", boots: "shield", ring1: "ring", ring2: "ring", main: "sword", off: "shield", ranged: "bolt" };
const CAT_GLYPH = { weapon: "sword", armor: "shield", shield: "shield", potion: "flask", food: "ration", scroll: "scroll", ring: "ring", wondrous: "spell", ammo: "bolt", focus: "bolt", tool: "gear", gear: "flask" };
const glyph = it => ICONS[CAT_GLYPH[itemCategory(it)] || "flask"] || ICONS.star;
const label = k => (SLOTS.find(s => s.key === k) || {}).label || k;

export const loadoutsOf = c => Array.isArray(c.loadouts) ? c.loadouts : [];
// A loadout stores item NAMES per slot (`names`), so it can list gear the character does not own yet.
// Older loadouts only have `eq` (slot -> item id); their names are read from the bag.
export function loadoutNames(c, l) {
  if (l.names && typeof l.names === "object") return l.names;
  const out = {};
  Object.entries(l.eq || {}).forEach(([slot, id]) => { const it = itemById(c, id); if (it) out[slot] = it.name; });
  return out;
}
export const namesOfWorn = c => { const out = {}; Object.entries(c.equipment || {}).forEach(([slot, id]) => { const it = itemById(c, id); if (it) out[slot] = it.name; }); return out; };
const sameNames = (a, b) => { const ka = Object.keys(a || {}).sort(), kb = Object.keys(b || {}).sort(); return ka.length === kb.length && ka.every((k, i) => k === kb[i] && String(a[k]).toLowerCase() === String(b[k]).toLowerCase()); };
export const isActive = (c, l) => sameNames(loadoutNames(c, l), namesOfWorn(c));

// What a loadout would do right now. Owned and legal entries are applied; the rest are listed:
// missing = not in the bag (can be bought), illegal = in the bag but does not fit or no spare copy.
export function loadoutPlan(c, l) {
  const eq = {}, missing = [], illegal = [], used = {}, now = c.equipment || {};
  Object.entries(loadoutNames(c, l)).forEach(([slot, name]) => {
    const want = String(name).toLowerCase();
    const copies = (c.inventory || []).filter(i => String(i.name).toLowerCase() === want);
    const pick = copies.find(i => now[slot] === i.id && (used[i.id] || 0) < (i.qty || 1)) || copies.find(i => (used[i.id] || 0) < (i.qty || 1));
    if (!pick) { if (copies.length) illegal.push([slot, copies[0].name, "not enough copies"]); else missing.push({ slot, name }); return; }
    used[pick.id] = (used[pick.id] || 0) + 1;
    eq[slot] = pick.id;
  });
  // legality depends on the main hand (two-handed), so check against the loadout itself
  const asChar = { ...c, equipment: eq };
  Object.keys(eq).forEach(slot => { const it = itemById(c, eq[slot]); if (!fitsOk(it, slot, asChar)) { illegal.push([slot, it.name, "does not fit"]); delete eq[slot]; } });
  const slots = SLOTS.map(s => s.key);
  const changes = slots.filter(k => (now[k] || null) !== (eq[k] || null)).map(k => ({ slot: k, from: itemById(c, now[k]), to: itemById(c, eq[k]) }));
  const acNow = computeAC(c).total, acNew = computeAC({ ...c, equipment: eq }).total;
  const needAttune = [...new Set(Object.values(eq))].map(id => itemById(c, id)).filter(it => it && it.attune && !it.attuned).map(it => it.name);
  const total = Object.keys(loadoutNames(c, l)).length;
  return { eq, changes, acNow, acNew, missing, illegal, needAttune, total, ready: total - missing.length - illegal.length };
}

const pips = n => [0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("");

export function readinessStrip(app, c, d) {
  const w = carried(c), pct = Math.min(100, Math.round(w.total / w.capacity * 100));
  const att = (c.inventory || []).filter(i => i.attuned).length;
  const stealth = d.acInfo && d.acInfo.stealthDis;
  return `<div class="ld-ready">
    <div class="ld-m"><div class="h"><span>Carrying</span><b>${fmtLb(w.total)} / ${w.capacity} lb</b></div><div class="wbar ${w.total > w.capacity ? "over" : ""}" style="margin:0"><div class="track"><i style="width:${pct}%"></i></div></div></div>
    <div class="ld-m"><div class="h"><span>Attuned</span><b>${att} / 3</b></div><div class="ld-pips">${pips(att)}</div></div>
    ${stealth ? `<p class="ld-flag">Your armor gives Stealth disadvantage.</p>` : ""}
  </div>`;
}

// The way into the Loadouts page: a wide button like the Shop banner.
export function loadoutBanner(c) {
  const ls = loadoutsOf(c), on = ls.find(l => isActive(c, l));
  return `<button class="shopban ldban press" data-a="loadoutsMenu"><span class="sb-ic">${ICONS.loadout}</span><span class="sb-t"><b>Loadouts</b><i>${ls.length ? `${ls.length} saved${on ? " \u00b7 " + esc(on.name) + " worn" : ""}` : "Browse or save one"}</i></span><span class="sb-go" aria-hidden="true">${ICONS.chev || "\u203a"}</span></button>`;
}

export function wornRows(app, c) {
  return GROUPS.map(([g, tone, keys]) => {
    const filled = keys.filter(k => (c.equipment || {})[k]).length;
    return kGroup(g, `${filled}/${keys.length}`, { tone }) + `<div class="k-list">` + keys.map(k => {
      const it = itemById(c, (c.equipment || {})[k]);
      const main = itemById(c, (c.equipment || {}).main), blocked = k === "off" && !it && main && /two-handed/i.test(main.weapon?.props || "");
      if (!it) return kRow({ icon: ICONS[SLOT_ICON[k]] || ICONS.star, tone: "faint", off: true, title: blocked ? "Both hands used" : "Empty", cap: label(k), mainAttrs: `data-a="slotTap" data-slot="${k}"`, status: blocked ? "" : "Equip" });
      return kRow({ icon: glyph(it), tone, title: it.name, cap: label(k), sub: it.attune ? (it.attuned ? "Attuned" : "Needs attunement") : "", status: "Change", mainAttrs: `data-a="slotTap" data-slot="${k}"` });
    }).join("") + `</div>`;
  }).join("");
}

// ---- the equip confirmation: what changes, nothing applied until Equip ----
export function renderLoadoutEquip(app, c, m) {
  const l = loadoutsOf(c).find(x => x.id === m.id);
  if (!l) return { title: "Loadout", body: `<p class="muted">That loadout is gone.</p>`, foot: `<button class="btn" data-a="closeModal">Close</button>` };
  const p = loadoutPlan(c, l), dlt = p.acNew - p.acNow;
  const rows = p.changes.map(ch => {
    const word = ch.to && ch.from ? "Swap" : ch.to ? "Equip" : "Take off";
    return kRow({ icon: ch.to ? glyph(ch.to) : glyph(ch.from), tone: ch.to ? (ch.from ? "amber" : "green") : "red", cap: `${label(ch.slot)} \u00b7 ${word}`,
      title: ch.to ? ch.to.name : ch.from.name, sub: ch.from && ch.to ? `Instead of ${ch.from.name}` : "" });
  }).join("");
  const warn = [
    ...p.missing.map(x => `${x.name} is not in your bag. ${label(x.slot)} stays empty.`),
    ...p.illegal.map(([k, n, why]) => `${label(k)}: ${n} ${why}, so it is skipped.`),
    ...(p.needAttune.length ? [`Needs attunement first: ${p.needAttune.join(", ")}.`] : [])
  ];
  const body = `<div class="quick" style="grid-template-columns:repeat(2,1fr);margin:0 0 6px"><div><b>${p.acNow}</b><span>AC now</span></div><div><b>${p.acNew}${dlt ? ` <small style="color:var(--${dlt > 0 ? "green" : "red"})">${dlt > 0 ? "+" : ""}${dlt}</small>` : ""}</b><span>AC after</span></div></div>
    ${p.changes.length ? kGroup("What changes", p.changes.length, { tone: "amber" }) + `<div class="k-list">${rows}</div>` : `<p class="muted small" style="padding:10px 0">Nothing would change.</p>`}
    ${warn.length ? `<div class="tilewhy" role="note" style="margin-top:12px">${warn.map(w => `<span>${esc(w)}</span>`).join("")}</div>` : ""}`;
  return { title: `Equip ${l.name}?`, body, foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="loadoutApply" data-id="${esc(l.id)}" ${p.changes.length ? "" : "disabled"}>${p.missing.length && p.changes.length ? `Equip ${p.ready} of ${p.total}` : "Equip"}</button>` };
}

export function renderLoadoutSave(app, c) {
  const n = loadoutsOf(c).length + 1;
  const worn = Object.keys(c.equipment || {}).length;
  return { title: "Save current gear", body: `<p class="sub2" style="margin-bottom:10px">${worn ? `Saves the ${worn} slot${worn === 1 ? "" : "s"} you have filled right now.` : "Nothing is equipped right now, so this loadout would be empty."}</p>
    <div class="field"><label for="f-ldname">Name</label><input id="f-ldname" class="f" maxlength="24" value="Loadout ${n}" autocomplete="off"></div>`,
    foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="loadoutSave">Save</button>` };
}
