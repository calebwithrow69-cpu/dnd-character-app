// Studio history: a version is a named copy of one enemy, kept on the enemy (m.vers), so it is in backups. Also marks
// the stat block lines that changed. Pure. ASCII only.
export const MAX_VERS = 8;
const OWN = ["id", "vers", "changed"]; // not part of a version
export function body(m) { const o = {}; Object.keys(m).forEach(k => { if (!OWN.includes(k)) o[k] = m[k]; }); return JSON.parse(JSON.stringify(o)); }
export function putBody(m, b) { Object.keys(m).forEach(k => { if (!OWN.includes(k)) delete m[k]; }); return Object.assign(m, JSON.parse(JSON.stringify(b))); }
const stable = v => (Array.isArray(v) ? "[" + v.map(stable).join(",") + "]" : v && typeof v === "object" ? "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}" : JSON.stringify(v));
export const sameBody = (a, b) => stable(body(a)) === stable(body(b));

const made = (m, name, now) => ({ id: "v" + now.toString(36) + Math.random().toString(36).slice(2, 6), name, at: now, m: body(m) });
const own = m => (m.vers || []).filter(v => v.auto !== true); // "Before load" does not count
export const hasRoom = m => own(m).length < MAX_VERS;
// A full list takes no more: nothing is removed without the DM.
export function addVersion(m, name, now = Date.now()) {
  const list = m.vers || []; if (!hasRoom(m)) return null;
  let label = String(name || "").trim().slice(0, 40);
  if (!label) { let n = own(m).length + 1; while (list.some(v => v.name === "Version " + n)) n++; label = "Version " + n; }
  const v = made(m, label, now); m.vers = [v, ...list]; return v;
}
// Put version `id` on the enemy. State that no version holds is kept first, in one "Before load" entry.
export function loadVersion(m, id, now = Date.now()) {
  const v = (m.vers || []).find(x => x.id === id); if (!v || sameBody(m, v.m)) return false;
  const target = v.m;
  if (!m.vers.some(x => sameBody(m, x.m))) m.vers = [{ ...made(m, "Before load", now), auto: true }, ...own(m)];
  putBody(m, target); return true;
}
export function removeVersion(m, id) {
  const i = (m.vers || []).findIndex(v => v.id === id); if (i < 0) return null;
  return { i, v: m.vers.splice(i, 1)[0] };
}
export function restoreVersion(m, t) { if (t.v.auto ? (m.vers || []).some(v => v.auto) : !hasRoom(m)) return false; m.vers = m.vers || []; m.vers.splice(t.i, 0, t.v); return true; }

// ---- changed lines. A line is one paragraph or the title of the stat block.
const LINE = /<(p class="sb[el]"|h2)>([\s\S]*?)<\/(?:p|h2)>/g;
const words = h => h.replace(/<[^>]*>/g, "");
const had = html => new Set([...html.matchAll(LINE)].map(x => words(x[2])));
// `open` = the stat block as it was opened (a gold edge stays), `before` = before the last change (one flash).
export function markLines(html, open, before) {
  const a = open ? had(open) : null, b = before ? had(before) : null;
  return html.replace(LINE, (all, tag, inner) => {
    const t = words(inner), cls = [a && !a.has(t) ? "st-changed" : "", b && !b.has(t) ? "st-fresh" : ""].filter(Boolean).join(" ");
    if (!cls) return all;
    return tag === "h2" ? all.replace("<h2>", `<h2 class="${cls}">`) : all.replace(`<${tag}>`, `<${tag.slice(0, -1)} ${cls}">`);
  });
}
