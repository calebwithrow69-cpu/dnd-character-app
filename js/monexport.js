// A monster's stat block out of the app: PNG, PDF on Letter pages, plain text, print, or a monster file that another device
// can open in Studio. Drawn on the device, so it works offline. The pictures use the same
// colors and system serif as the stat block on screen, one column. The PDF pages hold pictures, so its text is not
// selectable. pdf-lib puts them in the PDF. ASCII only.
import { abilMod, cleanMon } from "./dmmode.js";
import { SECTIONS } from "./views/studioparts.js";
import { loadLib } from "./pdf.js";

const W = 760, PAD = 34, SCALE = 2, INK = "#1f1a14", RED = "#7a1f13", PAPER = "#f6edd8", SHADE = "#ecdfc2";
const PAGE_H = Math.round(W * 792 / 612);
const font = (size, style = "") => `${style} ${size}px Georgia,"Times New Roman",serif`.trim();
const AB = ["str", "dex", "con", "int", "wis", "cha"], ABN = ["Str", "Dex", "Con", "Int", "Wis", "Cha"];
const sgn = n => (n >= 0 ? "+" : "-") + Math.abs(n);
const STRONG = /((?:Melee or Ranged|Melee|Ranged) Attack Roll: [+-]\d+|\d+ \([0-9d+\- ]+?\)(?: [A-Z][a-z]+)? damage|DC \d+)/g;

// What the block says, in order. { type: "text", runs: [[text, style]] } | "title" | "rule" | "head" | "abil".
export function blocks(m) {
  const out = [], line = (label, text) => { if (text) out.push({ type: "text", runs: [[label + " ", "bold", RED], [String(text)]] }); };
  const list = k => (m[k] || []).join(", ");
  out.push({ type: "title", text: m.name });
  out.push({ type: "text", runs: [[`${m.size} ${m.type}${m.align ? ", " + m.align : ""}`, "italic"]] }, { type: "rule" });
  out.push({ type: "text", runs: [["AC ", "bold", RED], [`${m.ac}${m.acNote ? ` (${m.acNote})` : ""}    `], ["Initiative ", "bold", RED], [sgn(m.init != null ? m.init : abilMod(m.abil[1]))]] });
  line("HP", `${m.hp}${m.hpRoll ? ` (${m.hpRoll})` : ""}`); line("Speed", m.speed || "-"); out.push({ type: "rule" });
  out.push({ type: "abil", cells: AB.map((a, i) => [ABN[i], m.abil[i], sgn(abilMod(m.abil[i])), sgn(m.saves && m.saves[a] != null ? m.saves[a] : abilMod(m.abil[i]))]) }, { type: "rule" });
  line("Skills", Object.entries(m.skills || {}).map(([k, v]) => `${k} ${sgn(v)}`).join(", "));
  [["dr", "Resistances"], ["dv", "Vulnerabilities"], ["di", "Immunities"], ["ci", "Condition Immunities"]].forEach(([k, l]) => line(l, list(k)));
  line("Senses", m.senses || "None"); line("Languages", m.langs || "None");
  line("CR", `${m.cr} (XP ${Number(m.xp || 0).toLocaleString("en-US")}; PB ${sgn(m.pb)})`); line("Gear", m.gear);
  SECTIONS.forEach(([sec, title]) => {
    if (!(m[sec] || []).length) return; out.push({ type: "head", text: title });
    m[sec].forEach(e => out.push({ type: "text", gap: 7, runs: [[`${e.n}${e.u ? ` (${e.u})` : ""}. `, "bold italic"], ...String(e.d || "").split(STRONG).filter(Boolean).map(t => [t, new RegExp("^(?:" + STRONG.source + ")$").test(t) ? "bold" : ""])] }));
  });
  return out;
}

// Break styled runs into lines no wider than max.
function wrap(ctx, runs, size, max) {
  const lines = [[]]; let x = 0;
  runs.forEach(([text, style = "", color = INK]) => {
    ctx.font = font(size, style);
    String(text).split(/(\n|\s+)/).forEach(word => {
      if (!word) return; if (word === "\n") { lines.push([]); x = 0; return; }
      const w = ctx.measureText(word).width, space = /^\s+$/.test(word);
      if (!space && x + w > max && x > 0) { lines.push([]); x = 0; }
      if (space && !x) return;
      lines[lines.length - 1].push([word, style, color, x]); x += w;
    });
  });
  return lines.filter(l => l.length);
}

// Rows that must not be cut. keep = stays on the same page as the next row.
export function rows(ctx, m) {
  const out = [], max = W - PAD * 2, row = (h, draw, keep = false) => out.push({ h, draw, keep });
  const words = (line, size, y) => line.forEach(([t, style, color, x]) => { ctx.font = font(size, style); ctx.fillStyle = color; ctx.fillText(t, PAD + x, y); });
  blocks(m).forEach(b => {
    if (b.type === "title") wrap(ctx, [[b.text, "bold", RED]], 30, max).forEach(l => row(38, y => words(l, 30, y + 29), true));
    else if (b.type === "rule") row(16, y => { ctx.fillStyle = RED; ctx.fillRect(PAD, y + 7, max, 2); });
    else if (b.type === "head") row(42, y => { ctx.font = font(21); ctx.fillStyle = RED; ctx.fillText(b.text.toUpperCase(), PAD, y + 28); ctx.fillRect(PAD, y + 34, max, 1); }, true);
    else if (b.type === "abil") [b.cells.slice(0, 3), b.cells.slice(3)].forEach(three => row(34, y => three.forEach(([n, score, mod, save], i) => {
      const x = PAD + i * (max / 3);
      ctx.fillStyle = SHADE; ctx.fillRect(x + 2, y + 2, max / 3 - 4, 30);
      ctx.font = font(16, "bold"); ctx.fillStyle = RED; ctx.fillText(n, x + 10, y + 23);
      ctx.font = font(16, "bold"); ctx.fillStyle = INK; ctx.fillText(String(score), x + 70, y + 23);
      ctx.font = font(16); ctx.fillText(mod, x + 130, y + 23); ctx.fillText(save, x + 180, y + 23);
    })));
    else { const ls = wrap(ctx, b.runs, 16, max); ls.forEach((l, i) => row(23 + (i === ls.length - 1 ? b.gap || 0 : 0), y => words(l, 16, y + 17))); }
  });
  return out;
}

// Rows into pages no taller than limit.
export function paginate(list, limit) {
  const pages = [[]]; let y = 0;
  for (let i = 0; i < list.length; i++) {
    let need = 0, j = i; do { need += list[j].h; } while (list[j].keep && ++j < list.length);
    if (y && y + need > limit) { pages.push([]); y = 0; }
    pages[pages.length - 1].push(list[i]); y += list[i].h;
  }
  return pages;
}

function draw(height) {
  const c = document.createElement("canvas"); c.width = W * SCALE; c.height = height * SCALE;
  const ctx = c.getContext("2d"); ctx.scale(SCALE, SCALE); ctx.textBaseline = "alphabetic";
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, height);
  ctx.fillStyle = RED; ctx.fillRect(0, 0, W, 6); ctx.fillRect(0, height - 6, W, 6);
  return { c, ctx, fill(rs) { let y = PAD - 8; rs.forEach(r => { r.draw(y); y += r.h; }); } };
}
const measure = m => rows(document.createElement("canvas").getContext("2d"), m);
const blobOf = c => new Promise((ok, fail) => c.toBlob(b => (b ? ok(b) : fail(new Error("No picture"))), "image/png"));
export const fileName = (m, ext) => `${String(m.name || "monster").replace(/[^\p{L}\p{N} _-]+/gu, "").trim() || "monster"}.${ext}`;
function download(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
// Rows are bound to one canvas context, so each page lays the block out again on its own canvas.
function sheet(m, height, part) { const s = draw(height); s.fill(part(rows(s.ctx, m))); return s.c; }

export async function pngBlob(m) {
  const total = measure(m).reduce((n, r) => n + r.h, 0) + PAD * 2 - 8;
  return blobOf(sheet(m, total, all => all));
}
export async function savePng(m) { download(await pngBlob(m), fileName(m, "png")); }
export async function savePdf(m) {
  const PDFLib = await loadLib(), doc = await PDFLib.PDFDocument.create();
  const pages = paginate(measure(m), PAGE_H - PAD * 2);
  let start = 0;
  for (const part of pages) {
    const from = start, to = start + part.length; start = to;
    const png = await doc.embedPng(await (await blobOf(sheet(m, PAGE_H, all => all.slice(from, to)))).arrayBuffer());
    doc.addPage([612, 792]).drawImage(png, { x: 0, y: 0, width: 612, height: 792 });
  }
  download(new Blob([await doc.save()], { type: "application/pdf" }), fileName(m, "pdf"));
}

// ---- plain text
export const textOf = m => blocks(m).map(b => (b.type === "title" ? b.text : b.type === "rule" ? "" : b.type === "head" ? "\n" + b.text.toUpperCase()
  : b.type === "abil" ? b.cells.map(([n, score, mod, save]) => `${n} ${score} (${mod}, save ${save})`).join(", ") : b.runs.map(r => r[0]).join(""))).join("\n");

// ---- print: the PDF pages as pictures, alone on the paper
export async function printMon(m) {
  const box = document.createElement("div"); box.className = "sw-print";
  let start = 0;
  for (const part of paginate(measure(m), PAGE_H - PAD * 2)) {
    const from = start, to = start + part.length; start = to;
    const img = document.createElement("img"); img.alt = m.name; img.src = sheet(m, PAGE_H, all => all.slice(from, to)).toDataURL("image/png"); box.appendChild(img);
    await img.decode().catch(() => {});
  }
  document.querySelectorAll(".sw-print").forEach(e => e.remove());
  const done = () => { box.remove(); document.body.classList.remove("sw-printing"); window.removeEventListener("afterprint", done); };
  document.body.appendChild(box); document.body.classList.add("sw-printing"); window.addEventListener("afterprint", done); window.print();
}

// ---- monster file
export const fileData = m => ({ app: "the-sheet", type: "monster", v: 1, monster: m });
export const saveFile = m => download(new Blob([JSON.stringify(fileData(m), null, 1)], { type: "application/json" }), fileName(m, "monster.json"));
// The monster in a file, or null when the file is not one.
export function readFile(text) {
  try { const o = JSON.parse(text); return o && o.type === "monster" && o.monster ? cleanMon(o.monster) : null; } catch (e) { return null; }
}
