// Extradimensional containers: Bag of Holding, Portable Hole, Handy Haversack, Efficient Quiver. Pure; no DOM. ASCII only.
// A container is an ordinary bag item recognised by name. What is inside lives in `it.stash`:
// [{ id, comp, item }] where `item` is the full bag item (weapon data, notes, qty) taken out of the bag.
// Stash contents are NOT in c.inventory, so they never count toward carried weight: the container weighs what its text says.
import { unitWeight, qtyOf } from "./weights.js";

// comps: capacity per compartment. unit "lb" = pounds of contents, "n" = pieces. cap null = no limit stated.
export const KINDS = {
  holding: { id: "holding", label: "Bag of Holding", re: /^bag of holding$/i, comps: [{ id: "main", label: "Interior", cap: 500, unit: "lb" }], destroys: "Overloading, piercing or tearing destroys the bag; its contents are scattered in the Astral Plane." },
  hole: { id: "hole", label: "Portable Hole", re: /^portable hole$/i, comps: [{ id: "main", label: "Hole", cap: null, unit: "lb" }], destroys: "Folding it with a Bag of Holding or Handy Haversack inside destroys both." },
  haversack: { id: "haversack", label: "Handy Haversack", re: /^(heward's )?handy haversack$/i, comps: [{ id: "mid", label: "Central pouch", cap: 500, unit: "lb" }, { id: "l", label: "Left pouch", cap: 200, unit: "lb" }, { id: "r", label: "Right pouch", cap: 200, unit: "lb" }], destroys: "An overloaded, pierced or torn pouch destroys the haversack and its contents." },
  quiver: { id: "quiver", label: "Efficient Quiver", re: /^efficient quiver$/i, comps: [{ id: "short", label: "Short", cap: 60, unit: "n", hint: "Arrows, Bolts, darts" }, { id: "mid", label: "Midsize", cap: 18, unit: "n", hint: "Javelins" }, { id: "long", label: "Long", cap: 6, unit: "n", hint: "Bows, Quarterstaffs, Spears" }], destroys: "" }
};

export const kindOf = it => { const n = String(it && it.name || "").trim(); return Object.values(KINDS).find(k => k.re.test(n)) || null; };
export const isContainer = it => !!kindOf(it);
export const stashOf = it => (it && Array.isArray(it.stash) ? it.stash : []);
// Bags of Holding, Portable Holes and Haversacks make an extradimensional space; putting one inside another destroys both.
export const extradim = it => { const k = kindOf(it); return !!k && k.id !== "quiver"; };

const name = x => String(x && x.name || "").toLowerCase();
// Which compartment of this container can take the item (quiver is picky; the rest take anything).
export function compFor(kind, item) {
  if (!kind) return null;
  if (kind.id !== "quiver") return kind.comps[0].id;
  const n = name(item);
  if (/javelin/.test(n)) return "mid";
  if (/\b(arrows?|bolts?|darts?|needles?|bullets?|stones?)\b/.test(n)) return "short";
  if (/(bow|quarterstaff|spear|staff|lance|pike|glaive|halberd)\b/.test(n)) return "long";
  return null;
}
// What one stack counts against its compartment: pounds or pieces.
export function amount(comp, item) { return comp.unit === "n" ? qtyOf(item) : (unitWeight(item) ?? 0) * qtyOf(item); }

// { comps: [{ id, label, cap, unit, used, free, over }], lb, unknown } for one container.
export function usage(it) {
  const k = kindOf(it); if (!k) return null;
  const list = stashOf(it);
  const comps = k.comps.map(cp => {
    const used = list.filter(s => s.comp === cp.id).reduce((t, s) => t + amount(cp, s.item), 0);
    return { ...cp, used, free: cp.cap == null ? null : Math.max(0, cp.cap - used), over: cp.cap != null && used > cp.cap + 1e-9 };
  });
  let lb = 0, unknown = 0;
  list.forEach(s => { const u = unitWeight(s.item); if (u == null) unknown++; else lb += u * qtyOf(s.item); });
  return { kind: k, comps, lb, unknown, count: list.reduce((t, s) => t + qtyOf(s.item), 0) };
}

// Can `item` (qty n) go in `it`? -> { ok, comp, why, risk } ; risk "overload" | "nest" means it works but destroys things.
export function checkPut(it, item, n) {
  const k = kindOf(it); if (!k) return { ok: false, why: "Not a container" };
  if (item.id === it.id) return { ok: false, why: "Can't put it inside itself" };
  const compId = compFor(k, item);
  if (!compId) return { ok: false, why: k.id === "quiver" ? "Doesn't fit a compartment" : "Won't fit" };
  const comp = k.comps.find(x => x.id === compId), u = usage(it).comps.find(x => x.id === compId);
  const add = comp.unit === "n" ? n : (unitWeight(item) ?? 0) * n;
  if (extradim(it) && extradim(item)) return { ok: true, comp: compId, risk: "nest" };
  if (comp.cap != null && u.used + add > comp.cap + 1e-9) return { ok: comp.unit === "lb" && k.id !== "quiver", comp: compId, risk: comp.unit === "lb" ? "overload" : null, why: comp.unit === "n" ? `${comp.label} compartment is full` : "" };
  return { ok: true, comp: compId };
}

// Merge key: plain stacks of the same item combine inside the stash.
const plain = x => !x.weapon && !x.notes && !x.attune && !Array.isArray(x.contents) && !Array.isArray(x.stash);
export function put(it, item, n, comp, newId) {
  const list = it.stash = stashOf(it);
  const take = Math.max(1, Math.min(qtyOf(item), Math.floor(n) || 1));
  const part = { ...item, qty: take, id: newId ? newId() : item.id }; delete part.attuned;
  if (plain(part)) { const same = list.find(s => s.comp === comp && plain(s.item) && name(s.item) === name(part)); if (same) { same.item.qty = qtyOf(same.item) + take; return take; } }
  list.push({ id: "s" + Math.random().toString(36).slice(2, 9), comp, item: part });
  return take;
}
// Remove n from a stash entry; returns the item (qty = what came out) or null.
export function take(it, sid, n) {
  const list = stashOf(it), s = list.find(x => x.id === sid); if (!s) return null;
  const have = qtyOf(s.item), out = Math.max(1, Math.min(have, n === "all" ? have : Math.floor(+n) || 1));
  const back = { ...s.item, qty: out };
  if (out >= have) it.stash = list.filter(x => x !== s); else s.item = { ...s.item, qty: have - out };
  return back;
}
