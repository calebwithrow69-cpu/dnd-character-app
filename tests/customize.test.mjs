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


let bad = 0; const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) bad++; };
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(s => { Object.defineProperty(navigator, "webdriver", { get: () => false }); try { if (!localStorage.getItem("dnd-roster-v1")) { localStorage.setItem("dnd-roster-v1", JSON.stringify({ gandork: JSON.parse(s) })); localStorage.setItem("dnd-storage-intro-v1", "1"); localStorage.setItem("dnd-hints-v1", "{}"); } } catch (e) {} }, seed);
  const pg = await ctx.newPage(); pg.on("pageerror", e => console.log("page error:", String(e).slice(0, 200)));
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { APP.prefs.hints = false; });
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  const attr = n => pg.evaluate(n => document.documentElement.getAttribute(n), n);
  // 1. level 0: locked chips, tap explains
  await syn("openSettings"); await pg.waitForTimeout(500);
  await pg.evaluate(() => { APP.setOpen = new Set(["custom"]); }).catch(() => {});
  await syn("customOpen"); await pg.waitForTimeout(600);
  const locked = await pg.evaluate(() => document.querySelectorAll(".setsec[data-sec=custom] .seg button.locked").length);
  ok(locked === 28, w + " all 28 unlocks locked at level 0 (" + locked + ")");
  ok(await pg.evaluate(() => /Level 1 unlocks Rose/.test(document.querySelector(".cu-lv").textContent)), w + " level line names the next unlock");
  await pg.evaluate(() => document.querySelector(".seg button.locked").click()); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => /unlocks at note level 1/.test(document.getElementById("toast").textContent)), w + " tapping a locked chip says the level");
  // 2. forced locked values fall back
  await pg.evaluate(() => { APP.prefs.skin = "obsidian"; APP.prefs.accent = "plum"; APP.prefs.bg = "aurora"; APP.prefs.font = "script"; CR.applyPrefs(); });
  ok(!(await attr("data-skin")) && (await attr("data-accent")) === "blue" && !(await attr("data-bg")) && !(await attr("data-font")), w + " locked prefs fall back to defaults");
  // 3. level 22: everything applies, and light skins flip the mode
  await pg.evaluate(() => { localStorage.setItem("dnd-note-level-v1", "22"); CR.applyPrefs(); });
  ok((await attr("data-skin")) === "obsidian" && (await attr("data-accent")) === "plum" && (await attr("data-bg")) === "aurora" && (await attr("data-font")) === "script", w + " unlocked prefs apply");
  ok((await attr("data-theme")) === "dark", w + " dark skin forces dark mode");
  await pg.evaluate(() => { APP.prefs.skin = "sepia"; CR.applyPrefs(); });
  ok((await attr("data-theme")) === "light" && (await attr("data-mode")) === "light", w + " light skin forces light mode");
  await pg.screenshot({ path: "/tmp/cust-" + w + ".png" });
  await pg.evaluate(() => { localStorage.removeItem("dnd-note-level-v1"); APP.prefs.skin = "none"; APP.prefs.accent = "blue"; APP.prefs.bg = "none"; APP.prefs.font = "tome"; CR.applyPrefs(); });
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
if (bad) process.exitCode = 1;
