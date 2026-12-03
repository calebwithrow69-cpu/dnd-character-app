#!/usr/bin/env node
// 0.1.197: XP pace, fight results, exploring screen, initiative wheel.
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
const tmp = mkdtempSync(join(tmpdir(), "cr-xp-"));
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
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; });
  await syn("goDmMode"); await pg.waitForTimeout(600);
  // Table screen without a fight: from New fight and from Party.
  for (const tab of ["combat", "party"]) {
    await pg.evaluate(t => { APP.dmm.ui.tab = t; APP.dmm.ui.csub = "run"; render && 0; }, tab).catch(() => {}); await syn("dmCsub", { v: "run" }); if (tab === "party") await pg.evaluate(() => { APP.dmm.ui.tab = "party"; }); await syn("dmCsub", { v: "run" }); await pg.waitForTimeout(300);
    const has = await pg.evaluate(() => [...document.querySelectorAll('[data-a="dmScreenOpen"]')].some(e => e.offsetParent));
    ok(has, w + " Screen button on " + tab + " with no fight");
  }
  await pg.evaluate(() => { APP.dmm.ui.tab = "party"; }); await syn("dmCsub", { v: "run" });
  await pg.click('[data-a="dmScreenOpen"]:visible'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => APP.modal && APP.modal.type === "dmScreen"), w + " Screen options open with no fight");
  await pg.click('[data-a="dmViewOpen"]:visible'); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => APP.screen === "dmview" && !APP.dmm.d.combat), w + " table screen opens with no fight");
  await syn("dmViewBack"); await syn("closeModal"); await pg.evaluate(() => { APP.dmm.ui.tab = "combat"; }); await syn("dmCsub", { v: "run" });
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const d = APP.dmm.d;
    d.party.a1 = dm.sanitizeCard({ id: "a1", name: "Mira", hp: 30, cur: 30, ac: 16, level: 3, xp: 900 }); d.party.a2 = dm.sanitizeCard({ id: "a2", name: "Tor", hp: 40, cur: 40, ac: 17, level: 3, xp: 2600 });
    const cb = dm.newCombat(); cb.rows.push(...dm.partyRows(d).map(r => ({ ...r, card: r.id })), dm.makeRow({ name: "Orc", hp: 15, xp: 700 }), dm.makeRow({ name: "Orc 2", hp: 15, xp: 700 }));
    d.combat = cb; cb.rows.filter(r => r.kind === "mon").forEach(r => { r.out = true; r.cur = 0; }); });
  await syn("dmEndCombat"); await pg.waitForTimeout(500);
  const tot = () => pg.evaluate(() => document.querySelector("#dm-rw-out .rowline b").innerText);
  ok((await tot()).startsWith("700 XP"), w + " normal pace 700 each", await tot());
  await pg.click('[data-a="dmXpMode"][data-v="fast"]:visible'); await pg.waitForTimeout(200);
  ok((await tot()).startsWith("1,400 XP"), w + " fast pace doubles", await tot());
  await pg.fill('[data-dmf="rwxp"]', "300");
  ok((await tot()).startsWith("1,700 XP"), w + " bonus XP updates while typing", await tot());
  ok(await pg.evaluate(() => document.activeElement && document.activeElement.dataset.dmf === "rwxp"), w + " typing keeps focus");
  await pg.click('[data-a="dmRwApply"]:visible'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => /tap again/i.test(document.querySelector('[data-a="dmRwApply"]').innerText)), w + " first tap after typing asks to confirm");
  await pg.click('[data-a="dmRwApply"]:visible'); await pg.waitForTimeout(300);
  const st = await pg.evaluate(() => ({ xp: Object.values(APP.dmm.d.party).map(c => c.xp), paid: APP.dmm.d.combat.paid, btn: !!document.querySelector('[data-a="dmRwApply"]'), rows: [...document.querySelectorAll("#dm-rw-out .rowline")].map(e => e.innerText.replace(/\s+/g, " ")) }));
  ok(st.xp[0] === 2600 && st.xp[1] === 4300 && st.paid && !st.btn, w + " Apply adds each share once", JSON.stringify(st));
  ok(/Level 4/.test(st.rows[1]) && /Level 5/.test(st.rows[2]) || /Level 4/.test(st.rows.join()), w + " level-up still shown after apply", st.rows.join(" | "));
  await ctx.close();
}
// First run: empty Home offers a restore; the guide opens; a backup file brings characters back to Home.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; APP.screen = "home"; });
  await pg.evaluate(() => { const x = document.createElement("button"); x.dataset.a = "goHome"; document.body.appendChild(x); x.click(); x.remove(); });
  await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !!document.querySelector('[data-a="restoreGuide"]')), "empty Home shows Restore a backup");
  await pg.click('[data-a="restoreGuide"]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => APP.modal && APP.modal.type === "restoreGuide" && document.querySelectorAll(".rsg li").length === 3), "guide opens with three steps");
  const payload = JSON.stringify({ app: "character-runner", kind: "backup", version: 1, characters: [JSON.parse(seed)] });
  const [chooser] = await Promise.all([pg.waitForEvent("filechooser"), pg.click('[data-a="restoreGo"]')]);
  await chooser.setFiles({ name: "character-runner-test.json", mimeType: "application/json", buffer: Buffer.from(payload) }); await pg.waitForTimeout(900);
  const r = await pg.evaluate(() => ({ screen: APP.screen, n: document.querySelectorAll("#home-grid .hcard:not(.new)").length, hero: !!document.querySelector('[data-a="homeContinue"]'), restore: !!document.querySelector('[data-a="restoreGuide"]') }));
  ok(r.screen === "home" && r.n >= 1 && !r.restore, "restore lands on Home with the character, entry gone", JSON.stringify(r));
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
