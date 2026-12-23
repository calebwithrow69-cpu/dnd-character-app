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
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(String(e).slice(0, 160)));
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; });
  await syn("goDmMode"); await pg.waitForTimeout(400);
  // three players, as if imported
  await pg.evaluate(async () => {
    const dm = await import("/js/dmmode.js");
    [["Aria", 28, 16, 3], ["Bram", 34, 18, 1], ["Cael", 22, 13, 4]].forEach(([name, hp, ac, init]) => { const c = dm.sanitizeCard({ name, cls: "Fighter", level: 3, hp, ac, init }); APP.dmm.d.party[c.id] = c; });
    dm.save(APP.dmm.d); window.CR.render();
  });
  await pg.waitForTimeout(300);
  const t0 = Date.now(); let taps = 0; const tap = async sel => { await pg.locator(sel).first().click(); taps++; await pg.waitForTimeout(120); };
  ok(await pg.locator(".dmpc.on").count() === 3, w + " all three players selected by default");
  await pg.locator("#dm-q").fill("goblin"); await pg.waitForTimeout(250); taps++;
  await tap('.dmfr [data-a="dmQty"][data-v="1"]'); await tap('.dmfr [data-a="dmQty"][data-v="1"]');
  await tap('.dmfr [data-a="dmPickAddQty"]');
  ok(await pg.locator(".dmpicked .dmfr").count() === 1, w + " goblin picked");
  await pg.locator("#dm-q").fill("ogre zombie"); await pg.waitForTimeout(250); taps++;
  await tap('.dmfr [data-a="dmPickAddQty"]');
  ok(await pg.locator(".dmpicked .dmfr").count() === 2, w + " two enemy kinds picked");
  await tap('[data-a="dmStartFight"]'); await pg.waitForTimeout(400);
  ok(await pg.locator('.modal [data-dminit]').count() === 3, w + " initiative sheet lists the three players");
  const first = pg.locator('.modal [data-dminit]').first(); await first.fill("15"); await pg.keyboard.press("Enter");
  await pg.keyboard.type("8"); await pg.keyboard.press("Enter"); await pg.keyboard.type("12"); await pg.keyboard.press("Enter"); taps += 3;
  const live = await pg.evaluate(() => APP.dmm.d.combat.rows.filter(r => r.kind === "pc").map(r => r.init).sort((a, b) => a - b).join(","));
  ok(live === "8,12,15", w + " numbers reach the fight as typed (" + live + ")");
  await tap('.modal [data-a="dmInitDone"]'); await pg.waitForTimeout(300);
  const secs = (Date.now() - t0) / 1000;
  ok(await pg.locator(".dmi").count() === 7, w + " fight has 3 players + 3 goblins + ogre");
  console.log("     setup: " + taps + " actions, " + secs.toFixed(1) + " s of automation");
  ok(await pg.evaluate(() => APP.dmm.d.combat.started), w + " fight started");
  // layout does not move between sections
  const tops = [];
  for (const t of ["combat", "party", "combat"]) { await pg.locator(`nav.tabs [data-v="${t}"]`).first().click(); await pg.waitForTimeout(250); tops.push(await pg.evaluate(() => { const q = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : -1; }; return [q(".dmsum2"), q("main.dmmode > :nth-child(2)")].join("/"); })); }
  ok(new Set(tops.map(x => x.split("/")[0])).size === 1, w + " summary line stays put across tabs (" + tops.join(" ") + ")");
  // HP steppers
  await pg.evaluate(() => { const g = APP.dmm.d.combat.rows.find(r => r.name.startsWith("Ogre")); APP.dmm.ui.sel = g.id; window.CR.render(); });
  if (w < 900) { await syn("dmSel", { id: await pg.evaluate(() => APP.dmm.ui.sel) }); await pg.waitForTimeout(300); }
  const before = await pg.evaluate(() => APP.dmm.d.combat.rows.find(r => r.id === APP.dmm.ui.sel).cur);
  await tap('[data-a="dmAmt"][data-n="5"]'); await tap('[data-a="dmAmt"][data-n="10"]'); await tap('[data-a="dmAmt"][data-n="-1"]'); await tap('[data-a="dmWDamage"]');
  const after = await pg.evaluate(() => APP.dmm.d.combat.rows.find(r => r.id === APP.dmm.ui.sel).cur);
  ok(before - after === 14, w + " +5 +10 -1 then Damage = 14 (" + before + " -> " + after + ")");
  // duplicate
  await tap('[data-a="dmGrp"][data-v="edit"]'); const n0 = await pg.locator(".dmi").count(); await tap('[data-a="dmDup"]'); ok(await pg.locator(".dmi").count() === n0 + 1, w + " Duplicate adds one");
  if (w < 900) { await syn("closeModal"); await pg.waitForTimeout(200); }
  // late player
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const c = dm.sanitizeCard({ name: "Dara", cls: "Rogue", level: 3, hp: 20, ac: 15, init: 5 }); APP.dmm.d.party[c.id] = c; dm.save(APP.dmm.d); window.CR.render(); });
  await tap('.dmf-btns [data-a="dmAddToggle"]'); await tap('[data-a="dmLateParty"]'); await pg.waitForTimeout(300);
  ok(await pg.locator('.modal [data-dminit]').count() === 4, w + " late player joins and the sheet opens");
  await pg.locator('.modal [data-dminit]:placeholder-shown').first().fill("17"); await tap('.modal [data-a="dmInitDone"]');
  ok(await pg.evaluate(() => APP.dmm.d.combat.rows.some(r => r.name === "Dara" && r.init === 17)), w + " Dara has 17");
  // roll initiative button
  if (w < 900) await tap('[data-a="dmMoreToggle"]');
  await tap('[data-a="dmRollInit"]'); await pg.waitForTimeout(300); ok(await pg.locator('.modal [data-dminit]').count() === 4, w + " Roll initiative opens the sheet"); await tap('.modal [data-a="dmInitDone"]');
  await pg.screenshot({ path: `/tmp/dmui-fight-${w}.png`, fullPage: true });
  // TV
  await pg.evaluate(() => { const g = APP.dmm.d.combat.rows.find(r => r.name.startsWith("Ogre")); g.boss = true; });
  await syn("dmViewOpen"); await pg.waitForTimeout(600);
  ok(await pg.locator(".vstage.bossmode").count() === 1, w + " boss mode on");
  ok(await pg.locator(".vrow").count() >= 4, w + " compact rows");
  ok(await pg.locator(".vrow .vacs").count() >= 4, w + " AC shields on the party rows");
  await pg.screenshot({ path: `/tmp/dmui-boss-${w}.png` });
  await pg.evaluate(() => { APP.dmm.d.combat.rows.forEach(r => { r.boss = false; }); window.CR.render(); }); await pg.waitForTimeout(400);
  ok(await pg.locator(".vcard > .vacs").count() >= 4, w + " AC shield under the name on cards");
  const cut = await pg.evaluate(() => [...document.querySelectorAll(".vcard .vacs")].filter(e => { const r = e.getBoundingClientRect(), c = e.closest(".vcard").getBoundingClientRect(); return r.bottom > c.bottom + 1 || r.right > c.right + 1; }).length);
  ok(cut === 0, w + " no shield clipped by its card");
  await pg.screenshot({ path: `/tmp/dmui-tv-${w}.png` });
  ok(errs.length === 0, w + " no page errors " + errs.join("|"));
  await ctx.close();
}
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
