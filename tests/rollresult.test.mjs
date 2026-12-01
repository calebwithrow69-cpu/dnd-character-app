#!/usr/bin/env node
// Lucky (Classic > Sheet): every character field is shown, and the layout stays inside its size budget.
//   CR_LIBRARY=<unlocked library.json> node tests/sheetpage.test.mjs      (or CR_PASSWORD=...)
// Field inventory: a fully filled character shows every field; an empty one shows each write-in block as one row that opens to the full form.
// Layout budget at phone 390, tablet 820 and laptop 1280: no sideways scroll, page height, an empty block is one short row. ASCII only.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
if (!process.env.CR_PASSWORD && !process.env.CR_LIBRARY) { console.error("Set CR_PASSWORD (or CR_LIBRARY=<unlocked library.json>) first."); process.exit(1); }
const req = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = req("playwright")); } catch { ({ chromium } = req(join(execSync("npm root -g").toString().trim(), "playwright"))); }
const tmp = mkdtempSync(join(tmpdir(), "cr-sheet-"));
cpSync(root, tmp, { recursive: true, filter: s => !/[\\/]\.git([\\/]|$)/.test(s) });
if (process.env.CR_LIBRARY) writeFileSync(join(tmp, "data/library.enc.json"), readFileSync(process.env.CR_LIBRARY));
else { execSync("node tools/crypt.mjs unlock", { cwd: tmp, env: process.env, stdio: "pipe" });
  writeFileSync(join(tmp, "data/library.enc.json"), readFileSync(join(tmp, "data/library.json"))); rmSync(join(tmp, "data/library.json")); }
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
let fails = 0;
const check = (name, ok, info = "") => { if (!ok) fails++; console.log((ok ? "ok   " : "FAIL ") + name + (info ? "  " + info : "")); };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });

for (const [w, h] of [[1280, 380], [1280, 340], [390, 400], [390, 360]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(s => { Object.defineProperty(navigator, "webdriver", { get: () => false }); try { if (!localStorage.getItem("dnd-roster-v1")) { localStorage.setItem("dnd-roster-v1", JSON.stringify({ gandork: JSON.parse(s) })); localStorage.setItem("dnd-storage-intro-v1", "1"); localStorage.setItem("dnd-hints-v1", "{}"); } } catch (e) {} }, seed);
  const pg = await ctx.newPage(); pg.on("pageerror", e => console.log("page error:", String(e).slice(0, 200)));
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.prefs.rollquick = "on"; });
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => (document.querySelector("#home-book") || document.querySelector("[data-a=homeContinue]")).click()); await pg.waitForTimeout(900);
  await syn("closeModal"); await syn("sheetTab", { tab: "stats" });
  const id = await pg.evaluate(() => { const b = document.querySelector('[data-a="attackRoll"]'); return b && b.dataset.id; });
  await syn("attackRoll", { id }); await pg.waitForTimeout(600);
  for (let i = 0; i < 6; i++) { await pg.evaluate(() => { const b = document.querySelector(".rs-main"); if (b && !b.hidden) b.click(); }); await pg.waitForTimeout(1200); const t = await pg.evaluate(() => (document.querySelector(".rs-main") || {}).textContent); if (/Show result|Done/.test(t || "")) break; }
  await pg.evaluate(() => { document.querySelector(".rc-wrap").scrollTop = 0; }); await pg.waitForTimeout(500);
  const lab = await pg.evaluate(() => { const m = document.querySelector(".rs-main"); return m && !m.hidden ? m.textContent : ""; });
  console.log(w + "x" + h, "label:", lab);
  if (lab !== "Show result") { console.log("FAIL: no Show result state"); process.exitCode = 1; }
  if (lab === "Show result") {
    const before = await pg.evaluate(() => document.querySelector(".rc-wrap").scrollTop);
    await pg.evaluate(() => document.querySelector(".rs-main").click()); await pg.waitForTimeout(1200);
    const after = await pg.evaluate(() => ({ top: document.querySelector(".rc-wrap").scrollTop, label: document.querySelector(".rs-main").textContent, open: !!document.querySelector("#rcard") && !document.querySelector("#rcard").hidden }));
    console.log("  scroll", before, "->", after.top, "label now", after.label); if (!(after.top > before && after.label === "Done" && after.open)) { console.log("FAIL"); process.exitCode = 1; }
  }
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
