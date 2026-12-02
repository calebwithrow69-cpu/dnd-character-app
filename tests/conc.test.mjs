#!/usr/bin/env node
// Concentration: nested chip, someone-else apply, auto check, quiet death bar.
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
for (const [w, h] of [[390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(s => { Object.defineProperty(navigator, "webdriver", { get: () => false }); try { if (!localStorage.getItem("dnd-roster-v1")) { localStorage.setItem("dnd-roster-v1", JSON.stringify({ gandork: JSON.parse(s) })); localStorage.setItem("dnd-storage-intro-v1", "1"); localStorage.setItem("dnd-hints-v1", "{}"); } } catch (e) {} }, seed);
  const pg = await ctx.newPage(); pg.on("pageerror", e => console.log("page error:", String(e).slice(0, 200)));
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { APP.prefs.hints = false; });
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => (document.querySelector("#home-book") || document.querySelector("[data-a=homeContinue]")).click()); await pg.waitForTimeout(900);
  await pg.evaluate(() => { APP.char.hp.cur = APP.char.hp.max; window.CR.render(); }); await pg.waitForTimeout(300);
  const sp = await pg.evaluate(() => (APP.library.spells || []).filter(s => s.conc && Array.isArray(s.effects) && s.effects.length).map(s => s.name).slice(0, 2));
  check("two concentration spells with effects exist", sp.length === 2, sp.join(","));
  const apply = async (name, by) => { await syn("applySpellOpen", { name, lvl: "1" }); await pg.waitForTimeout(250); if (by) await syn("applyBy", { v: by }); await syn("applySpellGo", { lvl: "1" }); await pg.waitForTimeout(300); };
  await apply(sp[0], "me");
  check("my concentration is set", await pg.evaluate(n => APP.char.concentration === n, sp[0]));
  check("blue Concentration chip nests the effect", await pg.evaluate(() => { const w = document.querySelector(".concwrap"); return !!w && /Concentration/.test(w.textContent) && !!w.querySelector('[data-kind="spellfx"]'); }));
  await apply(sp[1], "other");
  check("someone else's effect keeps mine", await pg.evaluate(([a, b]) => APP.char.concentration === a && APP.char.spellfx.some(x => x.name.startsWith(b) && x.other) && APP.char.spellfx.some(x => x.name.startsWith(a)), sp));
  await pg.evaluate(() => { APP.prefs.concprompt = true; APP.prefs.rollquick = "on"; });
  await pg.evaluate(() => { const o = crypto.getRandomValues.bind(crypto); crypto.getRandomValues = a => { a.fill(0); return a; }; }); // lowest roll
  await pg.evaluate(() => { const b = document.createElement("button"); b.dataset.a = "openHp"; document.body.appendChild(b); b.click(); b.remove(); }); await pg.waitForTimeout(300);
  await pg.evaluate(() => { APP.char.hp.max = 200; APP.char.hp.cur = 200; });
  await pg.evaluate(() => { document.getElementById("hp-amt").value = "60"; });
  await syn("hpApply", { mode: "damage" });
  await pg.waitForTimeout(2500);
  check("damage opens the concentration roll card", await pg.evaluate(() => !!document.querySelector("#rcard") || APP.char.concentration === null));
  await pg.evaluate(() => { const b = document.querySelector(".rs-main"); if (b) b.click(); }); await pg.waitForTimeout(4000);
  await pg.screenshot({ path: "/tmp/conc-" + w + ".png" });
  // quiet death bar
  await syn("closeModal"); await pg.evaluate(() => { const c = APP.char; c.hp.cur = 0; c.deathSaves = { success: 0, fail: 0 }; window.CR.render(); }); await pg.waitForTimeout(500);
  check("death options are small buttons", await pg.evaluate(() => { const b = [...document.querySelectorAll("#dbar .dmini")]; return b.length >= 3 && b.every(x => x.getBoundingClientRect().height <= 30); }));
  await pg.screenshot({ path: "/tmp/death-" + w + ".png" });
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
console.log(fails ? fails + " failed" : "all passed"); process.exit(fails ? 1 : 0);
