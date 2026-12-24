// Reference pages for the character PDF: species, background, feats, class and subclass features, spells and magic items,
// in full rules text, two columns. Appended after the sheet pages (works offline). ASCII only in this file.
import { findByName, findFeat } from "./data.js";
import { splitTables } from "./ui.js";

// Entries that only say "you gain a feature or feat here". The feature or feat itself is listed in its own place.
export const isFiller = name => /^(Ability Score Improvement|Epic Boon|Subclass Feature|[A-Z][a-z]+ Subclass)$/.test(String(name || ""));

const W = 612, H = 792, MX = 40, MT = 44, MB = 44, GAP = 26, CW = (W - 2 * MX - GAP) / 2;
const clean = t => String(t == null ? "" : t)
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014\u2212]/g, "-").replace(/\u2026/g, "...")
  .replace(/[\u00b7\u2022]/g, "-").replace(/\u2192/g, "->").replace(/\u00d7/g, "x").replace(/\t/g, "  ").replace(/\r/g, "")
  .replace(/[^\n\x20-\x7e\xa0-\xff]/g, "?");

const LV = n => (n === 0 ? "Cantrips" : `Level ${n} Spells`);
const SUFFIX = { 1: "st", 2: "nd", 3: "rd" };
const ord = n => n + (SUFFIX[n] || "th");

export async function appendReference(PDFLib, doc, char, library, campaign) {
  const { StandardFonts, rgb } = PDFLib;
  const reg = await doc.embedFont(StandardFonts.TimesRoman), bold = await doc.embedFont(StandardFonts.TimesRomanBold), ital = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const accent = rgb(0.5, 0.12, 0.08), ink = rgb(0.1, 0.08, 0.06), soft = rgb(0.4, 0.34, 0.28);
  let page = null, col = 0, y = 0, count = 0;
  const left = () => MX + col * (CW + GAP);
  const fresh = () => { page = doc.addPage([W, H]); col = 0; y = H - MT; count++; };
  const room = need => y - need >= MB;
  const next = () => { if (col === 0) { col = 1; y = H - MT; } else fresh(); };
  const ensure = need => { if (!page) fresh(); else if (!room(need)) next(); };
  const wrap = (text, font, size, width) => {
    const out = [];
    clean(text).split("\n").forEach(raw => {
      const words = raw.split(" "); let line = "";
      words.forEach(w => { const t = line ? line + " " + w : w; if (font.widthOfTextAtSize(t, size) <= width || !line) line = t; else { out.push(line); line = w; } });
      out.push(line);
    });
    return out;
  };
  const draw = (t, x, f, size, color) => page.drawText(t, { x, y, size, font: f, color });

  // Big section title across the column, with a rule
  function title(text) {
    ensure(70); const size = 17; y -= size;
    draw(clean(text), left(), bold, size, accent); y -= 5;
    page.drawLine({ start: { x: left(), y }, end: { x: left() + CW, y }, thickness: 0.8, color: soft }); y -= 10;
  }
  function head(text, small) {
    ensure(48); const size = small || 11.5; y -= size;
    draw(clean(text), left(), bold, size, ink); y -= 3;
  }
  function note(text) {
    const size = 9; wrap(text, ital, size, CW).forEach(l => { ensure(size + 3); y -= size + 1; draw(l, left(), ital, size, soft); y -= 1; }); y -= 1;
  }
  // A table of the rules text, cells split as the app splits them. Columns share the width by their longest cell.
  function table(t) {
    const all = [t.head, ...t.rows], n = Math.max(...all.map(r => r.length)), size = 8.5, lh = size * 1.2, gap = 8, avail = CW - gap * (n - 1);
    const need = Array.from({ length: n }, (_, i) => Math.max(...all.map((r, k) => (k || !t.title ? reg : bold).widthOfTextAtSize(clean(r[i] || ""), size))) + 1), sum = need.reduce((a, b) => a + b, 0);
    let w = need;
    if (sum > avail) { const small = need.map(x => x <= avail / n), used = need.reduce((a, x, i) => a + (small[i] ? x : 0), 0), big = need.reduce((a, x, i) => a + (small[i] ? 0 : x), 0); w = need.map((x, i) => (small[i] ? x : (avail - used) * x / big)); }
    if (t.title) { ensure(lh * 4); y -= lh + 1; draw(clean(t.title), left(), bold, 9.5, ink); }
    all.forEach((r, k) => {
      const cells = w.map((cw, i) => wrap(r[i] || "", k || !t.title ? reg : bold, size, cw)), h = Math.max(...cells.map(c => c.length)) * lh;
      ensure(h + 3); const top = y; let x = left();
      cells.forEach((ls, i) => { ls.forEach((l, j) => page.drawText(l, { x, y: top - lh * (j + 1), size, font: k || !t.title ? reg : bold, color: ink })); x += w[i] + gap; });
      y = top - h - 1.5;
      if (!k && t.title) page.drawLine({ start: { x: left(), y: y - 0.5 }, end: { x: left() + CW, y: y - 0.5 }, thickness: 0.5, color: soft });
    });
    y -= 5;
  }
  // Rows with no title line above them are a table too.
  function bare(seg) {
    if (seg.t === "table") return [seg];
    const ls = seg.s.split("\n"), row = l => l !== undefined && /\S(\t+| {3,})\S/.test(l.trim()), at = ls.findIndex((l, i) => row(l) && row(ls[i + 1]));
    if (at < 0) return [seg];
    let to = at; while (row(ls[to])) to++;
    const cells = ls.slice(at, to).map(l => l.trim().split(/\t+| {2,}/).map(x => x.trim()));
    return [at ? { t: "text", s: ls.slice(0, at).join("\n") } : null, { t: "table", title: "", head: cells[0], rows: cells.slice(1) }, to < ls.length ? { t: "text", s: ls.slice(to).join("\n") } : null].filter(Boolean);
  }
  // A paragraph; "Lead-in. rest" gets a bold lead-in (up to 6 words)
  function para(text, size = 9.5) {
    String(text || "").split(/\n{2,}/).flatMap(b => splitTables(b)).flatMap(bare).forEach(seg => {
      if (seg.t === "table") { table(seg); return; }
      const block = seg.s, t = clean(block).replace(/\n+/g, " ").trim(); if (!t) return;
      const m = /^([A-Z][A-Za-z0-9'\/ ,:-]{1,46}?[.:])\s+(?=\S)/.exec(t), lead = m && m[1].split(" ").length <= 7 ? m[1] : "";
      let rest = lead ? t.slice(lead.length).trim() : t;
      const lh = size * 1.22; let first = true, done = false;
      const leadW = lead ? bold.widthOfTextAtSize(lead + " ", size) : 0;
      // flow words; first line starts after the bold lead-in
      const words = rest.split(" "); let line = "", avail = CW - leadW;
      const flush = () => {
        ensure(lh + 2); y -= lh;
        if (first && lead) { draw(lead, left(), bold, size, ink); draw(line, left() + leadW, reg, size, ink); } else draw(line, left(), reg, size, ink);
        first = false; avail = CW; line = "";
      };
      words.forEach(w => { const tt = line ? line + " " + w : w; if (reg.widthOfTextAtSize(tt, size) <= avail || !line) line = tt; else { flush(); line = w; } });
      if (line || (first && lead)) flush();
      y -= 3;
    });
  }
  const entry = (name, sub, text) => { ensure(60); head(name); if (sub) note(sub); para(text); y -= 3; };

  // ---- gather
  const lib = library || {};
  const sp = (lib.species || []).find(s => s.name === char.species);
  const bg = (lib.backgrounds || []).find(b => b.name === char.background);
  const cls = (lib.classes || []).find(c => c.name === char.class);
  const sub = char.subclass && (lib.subclasses || []).find(s => s.name === char.subclass && s.cls === char.class);
  const lvl = char.level || 1;
  const home = (campaign && campaign.homebrew) || {};

  if (sp && sp.traits) { title(`${sp.name} Species Traits`); para(sp.traits); y -= 4; }
  if (bg) {
    title(`${bg.name} Background`);
    const bits = [bg.skills && bg.skills.length ? "Skills: " + bg.skills.join(", ") : "", bg.tool ? "Tool: " + bg.tool : "", bg.feat ? "Feat: " + bg.feat : ""].filter(Boolean).join("  |  ");
    if (bits) note(bits);
    if (bg.desc) para(bg.desc);
    y -= 4;
  }
  const feats = (char.feats || []).map(n => ({ n: typeof n === "string" ? n : n && n.name, f: findFeat([...(lib.feats || []), ...(home.feats || [])], typeof n === "string" ? n : n && n.name) })).filter(x => x.n);
  if (feats.length) { title("Feats"); feats.forEach(x => entry(x.n, x.f && x.f.type, x.f ? x.f.text : "Not in the rules data.")); }
  if (cls) {
    const rows = (cls.features || []).filter(f => (f.lv || 1) <= lvl && !isFiller(f.name)).sort((a, b) => (a.lv || 1) - (b.lv || 1));
    if (rows.length) { title(`${cls.name} Class Features`); rows.forEach(f => entry(`Level ${f.lv || 1}: ${f.name}`, "", f.text)); }
  }
  if (sub) {
    const rows = (sub.features || []).filter(f => (f.lv || 3) <= lvl).sort((a, b) => (a.lv || 3) - (b.lv || 3));
    if (rows.length) { title(`${sub.name} Features`); if (typeof sub.intro === "string") para(sub.intro); rows.forEach(f => entry(`Level ${f.lv || 3}: ${f.name}`, "", f.text)); }
  }
  // spells
  const sc = char.spellcasting || {}, all = [...(lib.spells || []), ...(home.spells || [])];
  const known = (sc.spells || []).map(s => ({ s, d: findByName(all, s.name) })).filter(x => x.d);
  if (known.length) {
    title("Spells");
    const byLevel = {}; known.forEach(x => { (byLevel[x.d.level || 0] = byLevel[x.d.level || 0] || []).push(x); });
    Object.keys(byLevel).map(Number).sort((a, b) => a - b).forEach(l => {
      head(LV(l), 13); y -= 2;
      byLevel[l].sort((a, b) => a.d.name.localeCompare(b.d.name)).forEach(({ s, d }) => {
        const tag = s.always ? "Always prepared" : s.prepared ? "Prepared" : "";
        const meta = `${l === 0 ? "Cantrip" : ord(l) + "-level"} ${d.school || ""}${d.ritual ? " (Ritual)" : ""}${tag ? " - " + tag : ""}`;
        ensure(70); head(d.name, 11); note(meta);
        para(`Casting Time: ${d.time || "-"}\nRange: ${d.range || "-"}\nComponents: ${d.comp || "-"}\nDuration: ${d.dur || "-"}`.replace(/\n/g, "  "), 9);
        para(d.text); y -= 3;
      });
    });
  }
  // magic items and notable gear
  const itemDefs = [...(lib.items || []), ...(lib.weapons || []), ...(home.items || []), ...(home.weapons || [])];
  const mags = [];
  (char.inventory || []).forEach(it => { const d = findByName(itemDefs, it.name); if (d && d.text && (d.rarity || d.magic || /attunement/i.test(d.text))) mags.push(d); });
  (char.weapons || []).forEach(w => { const d = findByName(itemDefs, w.name); if (d && d.text && (w.magic || d.rarity || d.magic) && !mags.includes(d)) mags.push(d); });
  if (mags.length) { title("Magic Items"); mags.forEach(d => entry(d.name, [d.type, d.rarity].filter(Boolean).join(", "), d.text)); }

  const noted = (char.inventory || []).filter(it => String(it.notes || "").trim());
  if (noted.length) { title("Gear Notes"); noted.forEach(it => entry(it.name, "", it.notes)); }

  // footer numbers on the reference pages only
  const pages = doc.getPages(), from = pages.length - count;
  pages.slice(from).forEach((p, i) => p.drawText(`${clean(char.name)} - reference ${i + 1}/${count}`, { x: MX, y: 22, size: 8, font: reg, color: soft }));
  return count;
}
