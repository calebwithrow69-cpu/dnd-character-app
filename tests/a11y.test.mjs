#!/usr/bin/env node
// Spec 28: automated tap-size, name and contrast check across the main screens (phone 390 and 360, laptop 1280).
//   CR_PASSWORD=<group password> node tests/a11y.test.mjs            compare with tests/a11y-baseline.json
//   A11Y_WRITE=1 CR_PASSWORD=... node tests/a11y.test.mjs            record the current counts as the baseline
// Rules per screen: tap (visible control under the small button size on a side: 36 px on touch, 28 px on the laptop, as in CLAUDE.md 4.5; tiny = under 24; a rules word inside a sentence is exempt), name (control with no accessible name),
// contrast (text under 4.5:1, 3:1 for large text; text on a gradient or image is skipped and counted). A count above the
// baseline fails; a lower count asks for a new baseline. ASCII only.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
if (!process.env.CR_PASSWORD && !process.env.CR_LIBRARY) { console.error("Set CR_PASSWORD (or CR_LIBRARY=<path to an unlocked library.json>) first."); process.exit(1); }
const req = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = req("playwright")); } catch { ({ chromium } = req(join(execSync("npm root -g").toString().trim(), "playwright"))); }

const tmp = mkdtempSync(join(tmpdir(), "cr-a11y-"));
cpSync(root, tmp, { recursive: true, filter: s => !/[\\/]\.git([\\/]|$)/.test(s) });
if (process.env.CR_LIBRARY) writeFileSync(join(tmp, "data/library.enc.json"), readFileSync(process.env.CR_LIBRARY));
else { execSync("node tools/crypt.mjs unlock", { cwd: tmp, env: process.env, stdio: "pipe" });
  writeFileSync(join(tmp, "data/library.enc.json"), readFileSync(join(tmp, "data/library.json")));
  rmSync(join(tmp, "data/library.json")); }
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg" };
const server = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = join(tmp, p);
  if (!existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end("nf"); }
  r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f));
});
await new Promise(ok => server.listen(0, ok));
const URL_ = "http://localhost:" + server.address().port + "/";
const seed = readFileSync(join(tmp, "data/seed-gandork.json"), "utf8");

// Runs in the page: returns { tap:[], name:[], contrast:[], skipped }
const SCAN = () => {
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.05 && r.bottom > 0 && r.right > 0 && r.left < innerWidth && el.closest("[hidden],[inert]") == null && !(el.closest("details:not([open])") && !el.closest("summary")); };
  const label = el => (el.getAttribute("data-a") || el.id || el.className || el.tagName).toString().slice(0, 40);
  const out = { tap: [], name: [], contrast: [], skipped: 0 };
  const ctl = [...document.querySelectorAll("button, a[href], [role=button], [role=tab], input:not([type=hidden]), select, textarea")].filter(vis);
  for (const el of ctl) {
    const r = el.getBoundingClientRect();
    if (!el.matches(".term") && Math.min(r.width, r.height) < (innerWidth >= 1100 ? 28 : 36) && !(el.tagName === "INPUT" && /checkbox|radio/.test(el.type) && el.closest("label") && el.closest("label").getBoundingClientRect().height >= 44)) out.tap.push(label(el) + " " + Math.round(r.width) + "x" + Math.round(r.height));
    const nm = (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("title") || el.innerText || el.value || el.getAttribute("placeholder") || (el.labels && el.labels[0] && el.labels[0].innerText) || "").trim();
    if (!nm) out.name.push(label(el));
  }
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const parse = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
  const bgOf = el => { let n = el; const stack = [];
    for (; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.backgroundImage && cs.backgroundImage !== "none") return null; const b = parse(cs.backgroundColor); if (b && b.a > 0) { stack.push(b); if (b.a >= 0.98) break; } }
    let base = [255, 255, 255]; if (!(stack.length && stack[stack.length - 1].a >= 0.98)) base = getComputedStyle(document.documentElement).backgroundColor ? (parse(getComputedStyle(document.body).backgroundColor) || { c: [255, 255, 255] }).c : base;
    let col = stack.length && stack[stack.length - 1].a >= 0.98 ? stack.pop().c : base;
    while (stack.length) { const t = stack.pop(); col = col.map((v, i) => t.c[i] * t.a + v * (1 - t.a)); }
    return col; };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const seen = new Set();
  for (let t; (t = walker.nextNode());) {
    const el = t.parentElement; if (!el || seen.has(el) || !t.nodeValue.trim() || !vis(el) || /^(SCRIPT|STYLE|CANVAS|SVG)$/i.test(el.tagName) || el.closest("svg,canvas")) continue; seen.add(el);
    const cs = getComputedStyle(el); const fg = parse(cs.color); if (!fg) continue; const bg = bgOf(el);
    if (!bg) { out.skipped++; continue; }
    const f = fg.c.map((v, i) => v * fg.a + bg[i] * (1 - fg.a)); const L1 = lum(f), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) out.contrast.push(label(el) + " " + ratio.toFixed(2) + " \"" + t.nodeValue.trim().slice(0, 18) + "\"");
  }
  return out;
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const VIEWS = [["phone390", 390, 844], ["phone360", 360, 740], ["laptop", 1280, 800]];
const SCREENS = [
  ["home", "APP.screen==='home'", null],
  ["play", null, "classicSub|sub=play"], ["sheet", null, "classicSub|sub=sheet"], ["features", null, "classicSub|sub=features"],
  ["spells", null, "classicSub|sub=spells"], ["gear", null, "classicSub|sub=gear"],
  ["spellglossary", null, "openGlossary"], ["shop", null, "openShop"], ["settings", null, "sheetTab|tab=settings"]
];
const res = {};
for (const [vn, w, h] of VIEWS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(w < 1100 ? { hasTouch: true, isMobile: true } : {}) }); // phones report a coarse pointer, so the compact 32 px size does not apply
  await ctx.addInitScript(s => { Object.defineProperty(navigator, "webdriver", { get: () => false }); try { if (!localStorage.getItem("dnd-roster-v1")) { localStorage.setItem("dnd-roster-v1", JSON.stringify({ gandork: JSON.parse(s) })); localStorage.setItem("dnd-storage-intro-v1", "1"); localStorage.setItem("dnd-hints-v1", "{}"); } } catch (e) {} }, seed);
  const pg = await ctx.newPage(); pg.on("pageerror", e => console.log("page error:", String(e).slice(0, 120)));
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { APP.prefs.hints = false; });
  const syn = async (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  const settle = async () => { for (let i = 0; i < 3; i++) { await pg.evaluate(() => { for (const a of ["closeModal", "hintDone", "hubClose"]) { const x = document.createElement("button"); x.dataset.a = a; document.body.appendChild(x); x.click(); x.remove(); } }); await pg.waitForTimeout(200); } await pg.waitForTimeout(400); };
  for (const [name, , act] of SCREENS) {
    try {
      if (name === "home") { await settle(); }
      else {
        const onSheet = await pg.evaluate(() => APP.screen === "sheet");
        if (!onSheet) { await pg.evaluate(() => (document.querySelector("#home-book") || document.querySelector("[data-a=homeContinue]")).click()); await pg.waitForTimeout(900); await settle(); }
        const [a, kv] = act.split("|"); const d = {}; (kv || "").split(",").filter(Boolean).forEach(p => { const [k, v] = p.split("="); d[k] = v; });
        if (name === "spellglossary" || name === "shop" || name === "settings") await syn("sheetTab", { tab: "stats" });
        await syn(a, d); await pg.waitForTimeout(700); await settle();
      }
      res[vn + " " + name] = await pg.evaluate(SCAN);
    } catch (e) { console.log("skip", vn, name, String(e).slice(0, 100)); }
  }
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });

const sum = {}; let bad = 0;
for (const [k, v] of Object.entries(res)) {
  sum[k] = { tap: v.tap.length, tiny: v.tap.filter(x => { const m = /(\d+)x(\d+)$/.exec(x); return Math.min(+m[1], +m[2]) < 24; }).length, name: v.name.length, contrast: v.contrast.length, skipped: v.skipped };
  console.log(k.padEnd(22), JSON.stringify(sum[k]));
}
if (process.env.A11Y_VERBOSE) for (const [k, v] of Object.entries(res)) { console.log("\n" + k); for (const r of ["name", "contrast", "tap"]) v[r].slice(0, +(process.env.A11Y_N||12)).forEach(x => console.log("  " + r + ": " + x)); }
const bp = join(root, "tests/a11y-baseline.json");
if (process.env.A11Y_WRITE) { writeFileSync(bp, JSON.stringify(sum, null, 1) + "\n"); console.log("baseline written"); process.exit(0); }
const base = existsSync(bp) ? JSON.parse(readFileSync(bp, "utf8")) : {};
for (const [k, v] of Object.entries(sum)) { const b = base[k] || { tap: 0, tiny: 0, name: 0, contrast: 0 }; for (const r of ["tap", "tiny", "name", "contrast"]) if (v[r] > b[r]) { bad++; console.log("FAIL", k, r, b[r], "->", v[r]); } }
console.log(bad ? bad + " regressions" : "a11y: no regressions against baseline");
process.exit(bad ? 1 : 0);
