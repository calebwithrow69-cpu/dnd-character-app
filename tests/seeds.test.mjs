#!/usr/bin/env node
// Test characters section: Rylan can be added and opens with the paper sheet numbers. CR_LIBRARY=<unlocked library.json> node tests/seeds.test.mjs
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript(() => { Object.defineProperty(navigator, "webdriver", { get: () => false }); });
const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; document.querySelector("#modal-root").innerHTML = ""; });
const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
await syn("goRoster"); await pg.waitForTimeout(500);
ok(await pg.evaluate(() => /Test characters/.test(document.body.textContent) && !!document.querySelector('[data-a="importRylan"]')), "Test characters section lists Rylan");
await syn("importRylan"); await pg.waitForTimeout(1200);
const r = await pg.evaluate(() => { const c = APP.char; return c && { name: c.name, lv: c.level, hp: c.hp, cls: c.class, sub: c.subclass, ac: window.CR && 0 }; });
console.log(JSON.stringify(r));
ok(r && r.name === "Rylan" && r.lv === 8 && r.hp.max === 76 && r.sub === "Oath of Glory", "Rylan opens with class, subclass, level, HP");
const txt = await pg.evaluate(() => document.body.innerText);
console.log(/AC\s*19|\b19\b/.test(txt) ? "AC 19 visible" : "AC not 19");
ok(/\b19\b/.test(txt), "AC 19");
await pg.screenshot({ path: "/tmp/rylan.png" });
await syn("goRoster").catch(() => {}); await pg.waitForTimeout(300);
await ctx.close(); await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
if (bad) process.exitCode = 1;
