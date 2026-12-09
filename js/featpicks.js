// Feature picks: a class or subclass feature in the rules file can carry `picks`, a list of choices the player
// makes from named options (Armor Model, Magic Item Plans, Strange Modifications ...). The answer is stored in
// c.choices[pick.key] (an array), so an effect can read it with the condition { pick: [key, option] }.
//   picks: [{ key, label, n, optional?, tool?, change?, options: [{ v, text?, minLv?, free? }] }]
//   n: a number or { "2": 4, "6": 5 } (the value of the highest level reached)
//   option.minLv: the character's class level needed; option.free: the option is learned by typing a name
//     (stored as "<v>: <name>"), and can be learned more than once.
//   feature.grants: { armor: ["heavy"], weapons: ["martial"], tools: ["Smith's Tools"], text: "..." } training the
//     feature gives; `syncGrants` writes it onto the character (idempotent).
// No DOM in here. ASCII only.

const lvOf = (f, d) => (Number(f && f.lv) || d);

export function countAt(n, level) {
  if (typeof n === "number") return n;
  if (!n || typeof n !== "object") return 1;
  let r = 0;
  Object.keys(n).map(Number).sort((a, b) => a - b).forEach(k => { if (level >= k) r = Number(n[k]) || 0; });
  return r;
}

// Every active pick group of a character: class features at or below the level, subclass features likewise.
export function picksOf(L, c) {
  if (!L || !c) return [];
  const lv = c.level || 1, out = [];
  const cls = (L.classes || []).find(x => x.name === c.class);
  const sub = c.subclass && (L.subclasses || []).find(s => s.name === c.subclass && s.cls === c.class);
  const add = (list, from, dflt) => (list || []).forEach(f => {
    if (!f || !Array.isArray(f.picks) || lvOf(f, dflt) > lv) return;
    f.picks.forEach(p => {
      if (!p || !p.key || !Array.isArray(p.options)) return;
      const n = countAt(p.n, lv), have = [].concat((c.choices || {})[p.key] || []).filter(Boolean);
      out.push({ ...p, n, from, feature: f.name, lv: lvOf(f, dflt), have, need: Math.max(0, n - have.length), over: have.length > n,
        options: p.options.filter(o => !o.minLv || o.minLv <= lv) });
    });
  });
  if (cls) add(cls.features, cls.name, 1);
  if (sub) add(sub.features, sub.name, 3);
  return out;
}

// Groups with something left to choose (an optional group never counts).
export const pending = (L, c) => picksOf(L, c).filter(p => !p.optional && p.need > 0);

export const optionOf = (def, v) => {
  const s = String(v || "");
  return def.options.find(o => o.v === s) || def.options.find(o => o.free && s.startsWith(o.v + ": ")) || null;
};
// Whether `v` is a legal member of the group right now.
export function legal(def, v) {
  const s = String(v || "").trim();
  if (!s) return false;
  const o = def.options.find(x => x.v === s);
  if (o) return !o.free;
  const f = def.options.find(x => x.free && s.startsWith(x.v + ": "));
  return !!f && s.length > f.v.length + 2 && s.length < 80;
}
// Store the player's picks: legal ones only, no repeats, never more than the group allows.
export function setPicks(c, def, values) {
  const seen = new Set(), out = [];
  [].concat(values || []).forEach(v => { const s = String(v || "").trim(); if (legal(def, s) && !seen.has(s)) { seen.add(s); out.push(s); } });
  c.choices = c.choices || {};
  c.choices[def.key] = out.slice(0, Math.max(def.n, 0));
  return c.choices[def.key];
}

// Training a feature gives (heavy armor, martial weapons, tool proficiencies), plus tools picked as replacements.
// Written onto the character the same way each time, so running it twice changes nothing.
export function syncGrants(c, L) {
  if (!L || !c) return [];
  const lv = c.level || 1, cls = (L.classes || []).find(x => x.name === c.class);
  const sub = c.subclass && (L.subclasses || []).find(s => s.name === c.subclass && s.cls === c.class);
  const tools = [], text = [], added = [];
  c.profs = c.profs || { armor: [], weapons: [] };
  const give = (grp, k) => { if (!c.profs[grp].includes(k)) { c.profs[grp].push(k); added.push(k); } };
  [[cls, 1], [sub, 3]].forEach(([o, d]) => ((o && o.features) || []).forEach(f => {
    if (!f.grants || lvOf(f, d) > lv) return;
    (f.grants.armor || []).forEach(k => give("armor", k));
    (f.grants.weapons || []).forEach(k => give("weapons", k));
    (f.grants.tools || []).forEach(t => { if (!tools.includes(t)) tools.push(t); });
    if (f.grants.text && !text.includes(f.grants.text)) text.push(f.grants.text);
  }));
  picksOf(L, c).filter(p => p.tool).forEach(p => p.have.forEach(t => { if (!tools.includes(t)) tools.push(t); }));
  const line = [tools.length ? "Tools: " + tools.join(", ") : "", ...text].filter(Boolean).join(". ");
  const old = String(c.ptText || "");
  if (old !== line) {
    let t = String(c.profsText || "");
    if (old) t = t.split(". " + old).join("").split(old).join("");
    c.profsText = [t.replace(/^\.\s*/, "").trim(), line].filter(Boolean).join(". ");
    c.ptText = line;
  }
  return added;
}

// One line for a group: "2/4" and what is chosen.
export const summary = d => `${d.have.length}/${d.n}`;
