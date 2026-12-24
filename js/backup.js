// What a full backup carries besides characters, notes, portraits and DM campaigns: builds, own rulesets, own backgrounds,
// glossary bookmarks and unpublished DM editor changes. Pure over localStorage, no DOM. ASCII only.
//   file.extra = { builds: [build], rulesets: [ruleset], backgrounds: [custom background], marks: [string], dmEdits: {patch} }
// A restore only adds: anything already on the device stays, except a build whose copy in the file is newer.
import * as BLD from "./builds.js";
import { loadSets, saveSets, clean as cleanSet } from "./rulesets.js";
import { loadCustom, saveCustom, customValid } from "./custombg.js";
import { loadMarks, saveMarks } from "./glossary.js";
import { loadPatch, savePatch, patchCount } from "./dm.js";

const arr = v => (Array.isArray(v) ? v : []);
export function collectExtra() {
  const out = {}, put = (k, v) => { if (v.length) out[k] = v; };
  put("builds", BLD.load()); put("rulesets", loadSets().sets); put("backgrounds", loadCustom()); put("marks", loadMarks());
  const p = loadPatch(); if (patchCount(p)) out.dmEdits = p;
  return out;
}
// -> how many of each were added: { builds, rulesets, backgrounds }
export function restoreExtra(x) {
  const n = { builds: 0, rulesets: 0, backgrounds: 0 }; if (!x || typeof x !== "object") return n;
  let mine = BLD.load();
  arr(x.builds).map(BLD.clean).filter(b => b.for.class).forEach(b => {
    const i = mine.findIndex(y => y.id === b.id);
    if (i >= 0) { if (b.updated > mine[i].updated) { mine[i] = b; n.builds++; } } else if (mine.length < BLD.MAX_BUILDS) { mine.push(b); n.builds++; }
  });
  if (n.builds) BLD.save(mine);
  const sets = loadSets();
  arr(x.rulesets).map(cleanSet).filter(Boolean).forEach(r => { if (!sets.sets.some(y => y.id === r.id)) { sets.sets.push(r); n.rulesets++; } });
  if (n.rulesets) saveSets(sets);
  const bgs = loadCustom(), have = new Set(bgs.map(b => String(b.name).toLowerCase()));
  arr(x.backgrounds).forEach(b => { try { if (b && b.name && !customValid(b) && !have.has(String(b.name).toLowerCase())) { bgs.push(b); have.add(String(b.name).toLowerCase()); n.backgrounds++; } } catch (e) { /* damaged entry */ } });
  if (n.backgrounds) saveCustom(bgs);
  const marks = arr(x.marks).filter(m => typeof m === "string"); if (marks.length) saveMarks([...new Set([...loadMarks(), ...marks])]);
  if (x.dmEdits && typeof x.dmEdits === "object" && patchCount(x.dmEdits) && !patchCount(loadPatch())) savePatch(x.dmEdits);
  return n;
}
// A backup may hold no characters (a DM's device). True when it holds anything else worth restoring.
export function hasMore(text) {
  try { const d = JSON.parse(text); return !!(d && !Array.isArray(d) && (d.notes || d.dmc || d.dm || (d.extra && Object.keys(d.extra).length))); } catch (e) { return false; }
}
// "Restored 4 characters, 2 builds"
export function restoredText(n) {
  const one = [["characters", "character"], ["campaigns", "campaign"], ["fights", "fight"], ["builds", "build"], ["rulesets", "ruleset"], ["portraits", "portrait"]];
  const parts = one.filter(([k]) => n[k]).map(([k, s]) => `${n[k]} ${n[k] === 1 ? s : k}`);
  return parts.length ? "Restored " + parts.slice(0, 3).join(", ") : "Nothing new in that file";
}
