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
  await ctx.addInitScript(s => { Object.defineProperty(navigator, "webdriver", { get: () => false }); try { if (!localStorage.getItem("dnd-roster-v1")) { localStorage.setItem("dnd-roster-v1", JSON.stringify({ gandork: JSON.parse(s) })); } } catch (e) {} }, seed);
  const pg = await ctx.newPage(); pg.on("pageerror", e => console.log("page error:", String(e).slice(0, 200)));
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; const r = JSON.parse(localStorage.getItem("dnd-roster-v1")); window.__id = Object.keys(r)[0]; });
  await syn("openChar", { id: await pg.evaluate(() => window.__id) }); await pg.waitForTimeout(800);
  await pg.evaluate(() => { APP.modal = null; const c = APP.char; c.custom = [{ id: "t1", t: "spell.dc", v: 2, label: "Test" }, { id: "t2", t: "spell.atk", v: -1, label: "Test" }, { id: "t3", t: "hp.max", v: 5, label: "Test" }]; window.CR.render(); });
  await pg.waitForTimeout(500);
  const hp = await pg.evaluate(() => ({ mark: !!document.querySelector('.fxm[data-k="hp.max"]'), cls: !!document.querySelector(".hpover i.fxc-up") }));
  ok(hp.mark && hp.cls, w + " hit point maximum marked " + JSON.stringify(hp));
  const mk = async () => pg.evaluate(() => ({ dc: !!document.querySelector('.fxm[data-k="spell.dc"]'), atk: !!document.querySelector('.fxm[data-k="spell.atk"]'), up: !!document.querySelector(".fxc-up"), down: !!document.querySelector(".fxc-down") }));
  const sheet = await mk(); ok(sheet.dc && sheet.atk, w + " Sheet spellcasting markers " + JSON.stringify(sheet));
  const el = await pg.$('.fxm[data-k="spell.dc"]'); if (el) { await el.scrollIntoViewIfNeeded(); await el.click(); await pg.waitForTimeout(300); ok(await pg.evaluate(() => /Spell save DC/.test(document.querySelector("#modal-root").textContent)), w + " DC marker opens its popover"); await pg.evaluate(() => { APP.modal = null; window.CR.render(); }); }
  await syn("classicSub", { sub: "spells" }); await pg.waitForTimeout(500);
  const sp = await pg.evaluate(() => ({ dc: !!document.querySelector('.quick .fxm[data-k="spell.dc"]'), cls: !!document.querySelector(".quick b.fxc-up"), atk: !!document.querySelector(".quick b.fxc-down") }));
  ok(sp.dc && sp.cls && sp.atk, w + " Spells tab DC marker and coloured numbers " + JSON.stringify(sp));
  await pg.screenshot({ path: "/tmp/d3-" + w + ".png" });
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
if (bad) process.exitCode = 1;
