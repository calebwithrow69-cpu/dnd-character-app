#!/usr/bin/env node
// 0.1.204: saved fights (save, load, replace, delete) and the roll card keeping the attack roll open.
//   CR_LIBRARY=<unlocked library.json> node tests/dmfx.test.mjs      (or CR_PASSWORD=...)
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
const tmp = mkdtempSync(join(tmpdir(), "cr-sf-"));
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

// 0.1.202: XP results: live Bonus XP, Apply to party (two taps, once), tap after typing is not lost.
let bad = 0; const ok = (c, m, i = "") => { console.log(c ? "ok  " : "FAIL", m, i); if (!c) bad++; };

for (const [w, h] of [[1280, 800], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; });
  await syn("goDmMode"); await pg.waitForTimeout(600);
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const d = APP.dmm.d;
    d.party.a1 = dm.sanitizeCard({ id: "a1", name: "Mira", hp: 30, cur: 30, ac: 16, level: 3 });
    const cb = dm.newCombat(); cb.rows.push(...dm.partyRows(d).map(r => ({ ...r, card: r.id })), dm.makeRow({ name: "Orc", hp: 15, xp: 100 })); cb.round = 4; d.combat = cb; dm.save(d); APP.dmm.ui.tab = "combat"; APP.render ? APP.render() : 0; });
  await syn("dmFightsOpen"); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => APP.modal && APP.modal.type === "dmFights" && !!document.getElementById("dm-fname")), w + " Saved fights window opens with a name field");
  await pg.fill("#dm-fname", "Orc camp"); await syn("dmFightSave"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.dmm.d.fights.length === 1 && /Orc camp/.test(document.body.innerText)), w + " fight saved and listed");
  await syn("closeModal"); await pg.evaluate(() => { APP.dmm.d.combat = null; APP.dmm.ui.csub = "run"; });
  await syn("dmFightsOpen"); await pg.waitForTimeout(200);
  const id = await pg.evaluate(() => APP.dmm.d.fights[0].id);
  await syn("dmFightLoad", { id }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => APP.dmm.d.combat && APP.dmm.d.combat.round === 4 && APP.dmm.d.combat.rows.length === 2 && !APP.modal), w + " load restores round and creatures, window closes");
  const stored = await pg.evaluate(() => JSON.parse(localStorage.getItem("dnd-dm-mode-v1")).fights.length);
  ok(stored === 1, w + " saved fights persist in storage");
  await syn("dmFightsOpen"); await syn("dmFightLoad", { id }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => APP.modal && APP.modal.type === "dmFights"), w + " loading over a running fight asks first");
  await syn("dmFightDel", { id }); await syn("dmFightDel", { id }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => APP.dmm.d.fights.length === 0), w + " delete takes two taps");
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
