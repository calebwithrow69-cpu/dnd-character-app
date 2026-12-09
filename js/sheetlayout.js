// Layout of the Classic Sheet page: which blocks show and in what order. Pure (no DOM).
// Stored per device in prefs.sheetLayout = { preset, blocks: [{id, on, col?, full?}] }. col ("l"|"r") and full (bool) are optional laptop placement:
// the array order is the phone order and the order inside a column; a block with no col is placed automatically. Every read goes through layoutOf, so bad data cannot break the page.
export const BLOCKS = [
  { id: "identity", label: "Identity", about: "Class, subclass, species, background", wide: true },
  { id: "status", label: "Status", about: "Inspiration, size, hit dice, death saves, one strip", wide: true },
  { id: "abilities", label: "Abilities and skills", about: "Six tiles with check and save, then every skill", wide: true },
  { id: "favorites", label: "Favorites", about: "Your one-tap attacks, spells, items and abilities", wide: true },
  { id: "physical", label: "Physical traits", about: "Age, height, weight, eyes, hair, skin" },
  { id: "allies", label: "Allies and organizations", about: "Free notes on who you travel with" },
  { id: "statweb", label: "Stat web", about: "Radar of the six scores, tap to roll" },
  { id: "skills", label: "Saves and skills list", about: "One searchable list, as on the Stats page" },
  { id: "weapons", label: "Weapons and damage", about: "Attacks and cantrips" },
  { id: "spellcasting", label: "Spellcasting", about: "Ability, DC, attack bonus, slots", caster: true },
  { id: "senses", label: "Senses and defenses", about: "Passives, senses, resistances" },
  { id: "trackers", label: "Trackers", about: "Limited-use counters and rations" },
  { id: "equipped", label: "Equipped", about: "Armor class, attunement, worn gear, weight" },
  { id: "coins", label: "Coins", about: "Purse with add and spend" },
  { id: "feats", label: "Feats", about: "Your feats, tap to read" },
  { id: "profs", label: "Proficiencies and languages", about: "Armor, weapons, tools, languages" },
  { id: "details", label: "Character details", about: "Alignment, appearance, backstory" }
];
export const PRESETS = [
  { id: "printed", label: "Character sheet", about: "Only what other tabs do not show", on: ["identity", "status", "favorites", "abilities", "senses", "physical", "profs", "details", "allies"] },
  { id: "web", label: "Stat web", about: "Radar, then saves and skills", on: ["status", "favorites", "statweb", "skills", "senses", "physical", "profs", "details", "allies"] },
  { id: "numbers", label: "Numbers", about: "Scores, saves, skills, proficiencies", on: ["status", "abilities", "senses", "profs"] },
  { id: "caster", label: "Caster", about: "Spells up front", on: ["status", "favorites", "spellcasting", "abilities", "trackers", "senses"] },
  { id: "combat", label: "Combat", about: "Attacks and counters first", on: ["status", "favorites", "weapons", "trackers", "abilities", "senses", "spellcasting"] },
  { id: "full", label: "Everything", about: "Stat web and skill roller up top, then every block", on: ["identity", "status", "statweb", "skills", "favorites", "weapons", "spellcasting", "senses", "trackers", "equipped", "coins", "feats", "physical", "profs", "details", "allies"] }
];
const IDS = BLOCKS.map(b => b.id);
export const blockOf = id => BLOCKS.find(b => b.id === id);

// A preset as a full list: its blocks on in its order, the rest off after them.
export function presetBlocks(id) {
  const p = PRESETS.find(x => x.id === id) || PRESETS[0];
  return [...p.on.map(i => ({ id: i, on: true })), ...IDS.filter(i => !p.on.includes(i)).map(i => ({ id: i, on: false }))];
}

// Clean layout: known blocks once each, anything missing appended off, at least one block on.
export function layoutOf(prefs) {
  const raw = prefs && prefs.sheetLayout && typeof prefs.sheetLayout === "object" ? prefs.sheetLayout : {};
  const preset = PRESETS.some(p => p.id === raw.preset) ? raw.preset : "full";
  let blocks = Array.isArray(raw.blocks) ? raw.blocks.filter(b => b && IDS.includes(b.id)).filter((b, i, a) => a.findIndex(x => x.id === b.id) === i).map(b => ({ id: b.id, on: b.on !== false, ...(b.col === "l" || b.col === "r" ? { col: b.col } : {}), ...(typeof b.full === "boolean" ? { full: b.full } : {}) })) : null;
  if (!blocks || !blocks.length) return { preset, blocks: presetBlocks(preset), custom: false };
  IDS.forEach(i => { if (!blocks.some(b => b.id === i)) blocks.push({ id: i, on: false }); });
  if (!blocks.some(b => b.on)) blocks = presetBlocks(preset);
  const base = presetBlocks(preset);
  const custom = blocks.some((b, i) => b.id !== base[i].id || b.on !== base[i].on || b.col || b.full != null);
  return { preset, blocks, custom };
}

export function moveBlock(layout, id, dir) {
  const b = layout.blocks.map(x => ({ ...x })), i = b.findIndex(x => x.id === id), j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= b.length) return b;
  [b[i], b[j]] = [b[j], b[i]];
  return b;
}
// Turning the last visible block off is refused (returns null).
export function toggleBlock(layout, id) {
  const b = layout.blocks.map(x => x.id === id ? { ...x, on: !x.on } : { ...x });
  return b.some(x => x.on) ? b : null;
}

// The Favorites bar lives on the Sheet page of the Classic sheet when that block is shown; otherwise Play keeps it.
export function favoritesOnSheet(prefs) {
  return prefs && layoutOf(prefs).blocks.some(b => b.id === "favorites" && b.on);
}

// ---- Laptop placement (two columns) ----
// Rough height of each block in rows, used only to balance blocks that have no column yet.
const WEIGHT = { identity: 2, status: 2, abilities: 14, favorites: 5, physical: 3, allies: 3, statweb: 9, skills: 12, weapons: 6, spellcasting: 6, senses: 4, trackers: 4, equipped: 5, coins: 3, feats: 4, profs: 6, details: 7 };
export const weightOf = id => WEIGHT[id] || 4;
export const fullOf = b => b.full != null ? !!b.full : !!(blockOf(b.id) || {}).wide;

// Shown blocks as rows: { full: block } spans both columns; { l: [blocks], r: [blocks] } is a two-column band between full blocks.
// Each block also gets `o`, its place in the shown order (phone order).
export function plan(blocks) {
  const rows = []; let cur = null, o = 0;
  blocks.filter(b => b.on).forEach(b => {
    const x = { ...b, o: o++ };
    if (fullOf(b)) { cur = null; rows.push({ full: x }); return; }
    if (!cur) { cur = { l: [], r: [], a: [] }; rows.push(cur); }
    (b.col === "l" ? cur.l : b.col === "r" ? cur.r : cur.a).push(x);
  });
  rows.forEach(r => {
    if (!r.a) return;
    const w = list => list.reduce((n, b) => n + (WEIGHT[b.id] || 4), 0);
    let wl = w(r.l), wr = w(r.r);
    r.a.forEach(b => { if (wl <= wr) { r.l.push(b); wl += WEIGHT[b.id] || 4; } else { r.r.push(b); wr += WEIGHT[b.id] || 4; } });
    r.l.sort((p, q) => p.o - q.o); r.r.sort((p, q) => p.o - q.o); delete r.a;
  });
  return rows;
}

// Write the planned column of every shown half block into the list, so what the editor shows stays put while one block moves.
export function freeze(blocks) {
  const col = {};
  plan(blocks).forEach(r => { if (!r.full) { r.l.forEach(b => col[b.id] = "l"); r.r.forEach(b => col[b.id] = "r"); } });
  return blocks.map(b => col[b.id] ? { ...b, col: col[b.id] } : { ...b });
}

// Move a block next to another one (opts.before or opts.after = a block id) and optionally set its column / fullness. A hidden block becomes shown.
export function moveTo(blocks, id, opts = {}) {
  const all = freeze(blocks), me = all.find(b => b.id === id);
  if (!me) return blocks.map(b => ({ ...b }));
  const next = { ...me, on: true };
  if (opts.col === "l" || opts.col === "r") next.col = opts.col;
  if (typeof opts.full === "boolean") next.full = opts.full;
  const rest = all.filter(b => b.id !== id), ref = opts.before || opts.after;
  let at = ref ? rest.findIndex(b => b.id === ref) : rest.length;
  if (at < 0) at = rest.length; else if (opts.after) at += 1;
  rest.splice(at, 0, next);
  return rest;
}

export function setFull(blocks, id, full) {
  return freeze(blocks).map(b => b.id === id ? { ...b, full: !!full } : b);
}
export function hideBlock(blocks, id) {
  const b = blocks.map(x => x.id === id ? { ...x, on: false } : { ...x });
  return b.some(x => x.on) ? b : null;
}

// Keyboard move on the laptop editor: "left"/"right" change column, "up"/"down" step past the next block in the same column (or a full block).
export function nudge(blocks, id, key) {
  const all = freeze(blocks), me = all.find(b => b.id === id);
  if (!me || !me.on) return all;
  if (key === "left" || key === "right") {
    if (fullOf(me)) return all;
    return all.map(b => b.id === id ? { ...b, col: key === "left" ? "l" : "r" } : b);
  }
  const on = all.filter(b => b.on), i = on.findIndex(b => b.id === id), step = key === "up" ? -1 : 1;
  for (let j = i + step; j >= 0 && j < on.length; j += step) {
    const o = on[j];
    if (fullOf(me) || fullOf(o) || o.col === me.col) return moveTo(all, id, step < 0 ? { before: o.id } : { after: o.id });
  }
  return all;
}
