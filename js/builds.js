// Builds (pure): a saved, shareable set of level plans for one class. ASCII only.
// { id, name, blurb?, src: "mine"|"imported"|"preset", for: {class, subclass?, from, to}, levels: {"5": {...plan entry}}, created, updated }
// Stored per device in localStorage "dnd-builds-v1". Shared as "CRB1." + base64url JSON or a {kind:"build"} file.
import { cleanPlan, planEmpty, plannedLevels, keepValid, checkLevel, MAX_LEVEL } from "./buildplan.js";

export const MAX_BUILDS = 24;
export const CODE = "CRB1.";
export const LS_BUILDS = "dnd-builds-v1";
const txt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export function clean(b) {
  b = b && typeof b === "object" ? b : {};
  const levels = cleanPlan({ levels: b.levels }).levels, ls = Object.keys(levels).map(Number).sort((x, y) => x - y);
  const f = b.for && typeof b.for === "object" ? b.for : {};
  const out = {
    id: /^[a-z0-9][a-z0-9-]{2,30}$/i.test(String(b.id || "")) ? String(b.id) : newId(),
    name: txt(b.name, 30) || "Build", src: b.src === "imported" ? "imported" : b.src === "preset" ? "preset" : "mine",
    for: { class: txt(f.class, 40), from: ls[0] || 0, to: ls[ls.length - 1] || 0 }, levels,
    created: Number(b.created) > 0 ? Math.floor(Number(b.created)) : 0, updated: Number(b.updated) > 0 ? Math.floor(Number(b.updated)) : 0
  };
  if (txt(f.subclass, 60)) out.for.subclass = txt(f.subclass, 60);
  if (txt(b.blurb, 80)) out.blurb = txt(b.blurb, 80);
  return out;
}
export function newId() { return "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

// A build from a character's plan (levels above the character's level only).
export function fromPlan(c, name, now) {
  const levels = {}; const pl = cleanPlan(c.plan);
  for (const l of plannedLevels(pl)) if (l > c.level) levels[l] = pl.levels[l];
  const sub = c.subclass || Object.values(levels).map(e => e.subclass).find(Boolean) || "";
  return clean({ name, src: "mine", for: { class: c.class, subclass: sub }, levels, created: now, updated: now });
}

// ---- storage
export function load() {
  try { const d = JSON.parse(localStorage.getItem(LS_BUILDS) || "null"); if (d && Array.isArray(d.list)) return d.list.map(clean).filter(b => b.for.class).slice(0, MAX_BUILDS); } catch (e) { /* none */ }
  return [];
}
export function save(list) { try { localStorage.setItem(LS_BUILDS, JSON.stringify({ v: 1, list })); return true; } catch (e) { return false; } }

// ---- codes and files
const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
const payload = b => { const o = clean(b); return { kind: "build", v: 1, name: o.name, blurb: o.blurb, for: o.for, levels: o.levels }; };
export const encode = b => CODE + b64(JSON.stringify(payload(b)));
export const file = b => payload(b);
export function decode(text) {
  const t = String(text || "").trim(); let data;
  if (!t) throw new Error("Nothing to import.");
  try { const i = t.indexOf(CODE); data = JSON.parse(i >= 0 ? unb64(t.slice(i + CODE.length).split(/\s/)[0]) : t); } catch (e) { throw new Error("Not a build code or file."); }
  if (!data || data.kind !== "build") throw new Error("Not a build code or file.");
  const b = clean({ ...data, id: "", src: "imported", created: 0, updated: 0 });
  if (!Object.keys(b.levels).length || !b.for.class) throw new Error("No levels in that build.");
  return { ...b, src: "imported" };
}

// ---- what applying a build to a character would do
// -> { classOk, subclassNote, taken: [levels already reached], rows: [{level, status: "new"|"replace"|"same", steps}], dropped: [{level, step, why}], plan (merged, ready to store), n }
export function report(b, c, env) {
  const classOk = b.for.class === c.class;
  const subclassNote = classOk && b.for.subclass && c.subclass && b.for.subclass !== c.subclass ? `Built for ${b.for.subclass}` : "";
  const have = cleanPlan(c.plan), taken = [], incoming = {};
  for (const [l, e] of Object.entries(b.levels)) { if (+l <= c.level || +l > MAX_LEVEL) taken.push(+l); else incoming[l] = e; }
  const merged = { levels: { ...have.levels, ...incoming } };
  const kv = keepValid(merged, c, env);
  const mine = new Set(Object.keys(incoming).map(Number));
  const dropped = kv.dropped.filter(d => mine.has(d.level));
  const rows = [];
  for (const l of [...mine].sort((x, y) => x - y)) {
    const e = kv.plan.levels[l]; if (!e) continue;
    const r = checkLevel(kv.plan, c, l, env);
    rows.push({ level: l, entry: e, status: !have.levels[l] ? "new" : JSON.stringify(have.levels[l]) === JSON.stringify(e) ? "same" : "replace",
      steps: r.steps.filter(s => s.status === "ok" || s.status === "partial") });
  }
  const plan = classOk ? kv.plan : cleanPlan(c.plan);
  return { classOk, subclassNote, taken: taken.sort((x, y) => x - y), rows, dropped, plan, n: rows.filter(r => r.status !== "same").length, empty: planEmpty(plan) };
}

// Presets live in the locked rules file (library.builds); they are read-only and always marked preset.
export function presets(library) {
  const out = [];
  for (const x of (library && Array.isArray(library.builds) ? library.builds : [])) {
    const b = clean({ ...x, src: "preset" }); if (Object.keys(b.levels).length && b.for.class && !out.some(y => y.id === b.id)) out.push({ ...b, src: "preset" });
  }
  return out.slice(0, 60);
}
export const slug = n => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 26);
