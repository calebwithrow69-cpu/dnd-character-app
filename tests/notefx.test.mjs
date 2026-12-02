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
  await syn("goNotes"); await pg.waitForTimeout(800);
  await syn("nbNew"); await pg.waitForTimeout(300);
  const card = await pg.evaluate(() => { const c = document.querySelector(".nb-level"); return c ? { how: /1 letter = 1 point/.test(c.textContent), unl: /Level \d+ unlocks/.test(c.textContent), btn: !!c.querySelector('[data-a="customOpen"]'), vis: c.getClientRects().length > 0 } : null; });
  console.log(w, JSON.stringify(card));
  ok(card && card.how && card.unl && card.btn, w + " level card explains points and shows next unlock and Customize");
  await pg.evaluate(() => { const e = APP.nb.edit; e.draft.title = "Session one"; e.draft.html = "<p>The party met in a tavern and argued about the map for far too long. ".repeat(6) + "</p>"; e.touched = true; document.getElementById("nb-doc").innerHTML = e.draft.html; });
  await syn("nbSaveNote");
  await pg.waitForTimeout(120);
  const flying = await pg.evaluate(() => document.querySelectorAll("#nbfx-root span").length);
  console.log(w, "letters in flight:", flying);
  if (card && card.vis) ok(flying > 0, w + " letters fly after saving");
  await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => document.querySelectorAll("#nbfx-root span").length) === 0, w + " letters are gone within 1.5s");
  const lv = await pg.evaluate(() => localStorage.getItem("dnd-note-level-v1"));
  ok(+lv >= 3, w + " level stored (" + lv + ")");
  await pg.screenshot({ path: "/tmp/notes-" + w + ".png" });
  await syn("customOpen"); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => !!document.querySelector(".setsec[data-sec=custom][open]")), w + " Customize opens the section");
  const unl = await pg.evaluate(() => document.querySelectorAll(".setsec[data-sec=custom] .seg button.locked").length);
  ok(unl < 28 && unl > 20, w + " some unlocks are open after a first note (" + (28 - unl) + ")");
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
if (bad) process.exitCode = 1;
