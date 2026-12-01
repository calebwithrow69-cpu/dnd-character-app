// Note level unlocks: looks you earn by writing. Pure data and helpers, no DOM. ASCII only.
//
// Economy (why the levels sit where they do). A point is one character in a saved note. Levels are the 22
// length badges in milestones.js. Realistic reach: levels 1-5 inside the first session (under 3,000
// characters), 6-8 over a few weeks of session notes (to about 25,000), 9-14 for long campaign journals
// (125,000 to 270,000), 15-22 are book-length and rare. So:
//   - Levels 1-8 carry 14 of the 28 unlocks. Levels 9-22 carry one each, so no level is empty, and the
//     later ones are rarer looks (palettes, patterns), not more of the same.
//   - Nothing needed to use the app is behind a level: size, contrast, the plain font, light/dark and every
//     accent that shipped before this feature stay free. Unlocks are looks only.
//   - Levels never go down: the highest level reached is kept on the device.
export const KEY = "dnd-note-level-v1";

// kind: accent | font | skin (theme) | bg | other. `sw` is a preview colour for accents and skins.
export const UNLOCKS = [
  { id: "rose", kind: "accent", name: "Rose", lv: 1, sw: "#E58AA8" },
  { id: "serif", kind: "font", name: "Book serif", lv: 2 },
  { id: "grain", kind: "bg", name: "Parchment grain", lv: 3 },
  { id: "copper", kind: "accent", name: "Copper", lv: 4, sw: "#D99058" },
  { id: "midnight", kind: "skin", name: "Midnight", lv: 4, sw: "#0C111C" },
  { id: "mono", kind: "font", name: "Typewriter", lv: 5 },
  { id: "graph", kind: "bg", name: "Graph paper", lv: 5 },
  { id: "jade", kind: "accent", name: "Jade", lv: 6, sw: "#5ED1A5" },
  { id: "forest", kind: "skin", name: "Forest", lv: 6, sw: "#0E1510" },
  { id: "round", kind: "font", name: "Rounded", lv: 7 },
  { id: "dots", kind: "bg", name: "Dots", lv: 7 },
  { id: "plum", kind: "accent", name: "Plum", lv: 8, sw: "#C27AD6" },
  { id: "ember", kind: "skin", name: "Ember", lv: 8, sw: "#1A0F0B" },
  { id: "stone", kind: "bg", name: "Stone", lv: 8 },
  { id: "ice", kind: "accent", name: "Ice", lv: 9, sw: "#8FD8F0" },
  { id: "stars", kind: "bg", name: "Starfield", lv: 10 },
  { id: "sepia", kind: "skin", name: "Sepia", lv: 11, sw: "#D9C7A0" },
  { id: "script", kind: "font", name: "Script", lv: 12 },
  { id: "rust", kind: "accent", name: "Rust", lv: 13, sw: "#D8663A" },
  { id: "vellum", kind: "bg", name: "Vellum", lv: 14 },
  { id: "obsidian", kind: "skin", name: "Obsidian", lv: 15, sw: "#000000" },
  { id: "neon", kind: "accent", name: "Lime", lv: 16, sw: "#B6F04A" },
  { id: "runes", kind: "bg", name: "Runes", lv: 17 },
  { id: "fantasy", kind: "font", name: "Fantasy", lv: 18 },
  { id: "dawn", kind: "skin", name: "Dawn", lv: 19, sw: "#F1E3DF" },
  { id: "gilt", kind: "other", name: "Gilded frames", lv: 20 },
  { id: "aurora", kind: "bg", name: "Aurora", lv: 21 },
  { id: "platinum", kind: "accent", name: "Platinum", lv: 22, sw: "#E6E1F2" }
];

// What is free in each kind. `none` entries clear the setting.
export const FREE = {
  accent: [["oxblood", "Oxblood"], ["teal", "Teal"], ["violet", "Violet"], ["gold", "Gold"], ["blue", "Blue"], ["green", "Green"]],
  font: [["tome", "Tome serif"], ["plain", "Plain sans"]],
  skin: [["none", "Default"]],
  bg: [["none", "None"]],
  other: [["none", "Plain frames"]]
};
export const KINDS = [["accent", "Accent colours"], ["font", "Fonts"], ["skin", "Themes"], ["bg", "Backgrounds"], ["other", "Other"]];
export const MODE = { midnight: "dark", forest: "dark", ember: "dark", obsidian: "dark", sepia: "light", dawn: "light" };

export const find = (kind, id) => UNLOCKS.find(u => u.kind === kind && u.id === id) || null;
export const isFree = (kind, id) => (FREE[kind] || []).some(([v]) => v === id) || id === "silver" && kind === "accent";
export const isOpen = (kind, id, level) => isFree(kind, id) || (!!find(kind, id) && find(kind, id).lv <= level);
export const levelFor = (kind, id) => { const u = find(kind, id); return u ? u.lv : 0; };
export const gainedAt = lv => UNLOCKS.filter(u => u.lv === lv);
export const ownedCount = level => UNLOCKS.filter(u => u.lv <= level).length;
// The next level above `level` that unlocks something: { lv, items } or null.
export function nextUnlock(level) {
  const lv = Math.min(...UNLOCKS.filter(u => u.lv > level).map(u => u.lv));
  return Number.isFinite(lv) ? { lv, items: gainedAt(lv) } : null;
}
// A pref value that is not open yet falls back to the default (a settings file or old backup can carry one).
export const safe = (kind, id, level, dflt) => isOpen(kind, id, level) ? id : dflt;

export function noteLevel(st) {
  try { const n = parseInt(st.getItem(KEY), 10); return Number.isFinite(n) && n > 0 ? Math.min(22, n) : 0; } catch (e) { return 0; }
}
// Only ever raises. Returns true when the stored level changed.
export function noteLevelSet(st, n) {
  const cur = noteLevel(st), v = Math.min(22, Math.max(0, Math.floor(Number(n) || 0)));
  if (v <= cur) return false;
  try { st.setItem(KEY, String(v)); return true; } catch (e) { return false; }
}
