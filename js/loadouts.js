// Loadout data (pure). One format for saved loadouts, imported ones and the shop's premade kits:
// { id, name, blurb?, src: "mine"|"imported", from?: "kit:<id>", names: {slot: itemName}, items: [{name, qty}] }
// `names` says where a piece is worn; `items` is everything the set needs (packs, ammo, extra copies).
// A name in either counts once toward ownership (the larger quantity wins). ASCII only.
export const MAX_LOADOUTS = 24;
export const CODE = "CRL1.";
const SLOT_KEY = /^[a-z0-9]{2,8}$/;
const txt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export function clean(l) {
  l = l && typeof l === "object" ? l : {};
  const names = {};
  if (l.names && typeof l.names === "object") Object.entries(l.names).forEach(([k, v]) => { if (SLOT_KEY.test(k) && typeof v === "string" && txt(v, 80)) names[k] = txt(v, 80); });
  const items = [];
  (Array.isArray(l.items) ? l.items : []).forEach(x => {
    const name = txt(x && x.name, 80), qty = Math.max(1, Math.min(99, Math.floor(Number(x && x.qty)) || 1));
    if (name && !items.some(y => y.name.toLowerCase() === name.toLowerCase()) && items.length < 40) items.push({ name, qty });
  });
  const out = { name: txt(l.name, 24) || "Loadout", names, items, src: l.src === "imported" ? "imported" : "mine" };
  if (txt(l.blurb, 60)) out.blurb = txt(l.blurb, 60);
  if (typeof l.from === "string" && /^kit:[a-z0-9-]{1,30}$/.test(l.from)) out.from = l.from;
  return out;
}

// Everything a loadout needs: [{name, qty, slot|null}] (slotted gear first).
export function gearOf(l) {
  const out = [], find = n => out.find(x => x.name.toLowerCase() === n.toLowerCase());
  Object.entries(l.names || {}).forEach(([slot, name]) => { const x = find(name); if (x) { if (!x.slot) x.slot = slot; } else out.push({ name, qty: 1, slot }); });
  (l.items || []).forEach(it => { const x = find(it.name); if (x) x.qty = Math.max(x.qty, it.qty); else out.push({ name: it.name, qty: it.qty, slot: null }); });
  return out;
}

export const haveQty = (c, name) => (c.inventory || []).reduce((t, i) => t + (String(i.name).toLowerCase() === String(name).toLowerCase() ? (i.qty || 1) : 0), 0);

// Ownership rows. priceOf(name) -> price in copper per item, or null when the shop does not sell it.
export function ownership(c, l, priceOf) {
  const rows = gearOf(l).map(g => {
    const have = haveQty(c, g.name), lack = Math.max(0, g.qty - have), each = priceOf ? priceOf(g.name) : null;
    return { ...g, have, lack, ok: lack === 0, each, cp: each == null ? 0 : each * lack, sold: each != null };
  });
  const lacking = rows.filter(r => !r.ok);
  return { rows, ownedCount: rows.length - lacking.length, total: rows.length, lackCp: lacking.reduce((t, r) => t + r.cp, 0), buyable: lacking.filter(r => r.sold) };
}

// ---- share codes and files
const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
const payload = l => { const o = clean(l); return { kind: "loadout", v: 1, name: o.name, blurb: o.blurb, names: o.names, items: o.items }; };
export const encodeLoadout = l => CODE + b64(JSON.stringify(payload(l)));
export const loadoutFile = l => payload(l);
// Accepts a code, a file's JSON, or a list ({kind:"loadouts", list:[...]}); returns clean loadouts marked imported.
export function decodeLoadouts(text) {
  let t = String(text || "").trim(), data;
  if (!t) throw new Error("Nothing to import.");
  try {
    const i = t.indexOf(CODE);
    data = JSON.parse(i >= 0 ? unb64(t.slice(i + CODE.length).split(/\s/)[0]) : t);
  } catch (e) { throw new Error("Not a loadout code or file."); }
  const list = data && data.kind === "loadouts" && Array.isArray(data.list) ? data.list : [data];
  const out = list.filter(x => x && x.kind === "loadout").slice(0, 12).map(x => ({ ...clean({ ...x, src: "imported" }), src: "imported" }))
    .filter(x => Object.keys(x.names).length || x.items.length);
  if (!out.length) throw new Error("No gear in that loadout.");
  return out;
}

// Slot guess for a kit's items: first item that fits each slot, tried in this order. fitsFn(name, slot) -> bool.
export function autoSlots(itemNames, fitsFn, order = ["armor", "main", "off", "ranged", "head", "cloak", "gloves", "boots", "neck", "belt"]) {
  const names = {}, used = new Set();
  order.forEach(slot => { const n = itemNames.find(x => !used.has(x) && fitsFn(x, slot)); if (n) { names[slot] = n; used.add(n); } });
  return names;
}
