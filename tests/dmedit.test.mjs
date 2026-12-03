#!/usr/bin/env node
// DM: manual characters (class and level guess HP, advanced entry, edit), edit stats on a fight row, save as new monster, calm option.
//   CR_LIBRARY=<unlocked library.json> node tests/dmedit.test.mjs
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
  const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; });
  await syn("goDmMode"); await pg.waitForTimeout(600);
  // manual character: class + level guess
  await syn("dmPcOpen"); await pg.waitForTimeout(300);
  await pg.fill("#pc-name", "Brann"); await pg.selectOption("#pc-cls", "Fighter"); await pg.fill("#pc-lv", "5"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.getElementById("pc-hp").placeholder) === "39", w + " HP guess placeholder 39");
  ok(await pg.evaluate(() => document.getElementById("pc-ac").placeholder) === "10", w + " AC defaults 10");
  ok(await pg.evaluate(() => !document.querySelector(".dmadv").open), w + " advanced entry is closed");
  await syn("dmPcSave"); await pg.waitForTimeout(300);
  let card = await pg.evaluate(() => Object.values(APP.dmm.d.party).find(c => c.name === "Brann"));
  ok(card && card.hp === 39 && card.ac === 10 && card.cls === "Fighter" && card.level === 5, w + " card saved with guessed HP " + (card && card.hp));
  // advanced: Con 16 raises the guess, Dex sets initiative
  await syn("dmPcOpen"); await pg.waitForTimeout(250);
  await pg.fill("#pc-name", "Sera"); await pg.selectOption("#pc-cls", "Wizard"); await pg.fill("#pc-lv", "3"); await pg.evaluate(() => { document.querySelector(".dmadv").open = true; });
  await pg.fill("#pc-con", "16"); await pg.fill("#pc-dex", "14"); await pg.fill("#pc-wis", "12"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.getElementById("pc-hp").placeholder) === "23", w + " Con 16 raises the guess " + await pg.evaluate(() => document.getElementById("pc-hp").placeholder));
  await syn("dmPcSave"); await pg.waitForTimeout(300);
  card = await pg.evaluate(() => Object.values(APP.dmm.d.party).find(c => c.name === "Sera"));
  ok(card && card.hp === 23 && card.init === 2 && card.pp === 11, w + " advanced fills init and passive " + JSON.stringify(card && [card.hp, card.init, card.pp]));
  // edit the card
  await pg.evaluate(id => { APP.dmm.ui.tab = "party"; window.CR.render(); }, 0); await pg.waitForTimeout(250);
  await syn("dmPcEdit", { id: card.id }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => document.getElementById("pc-name").value) === "Sera" && await pg.evaluate(() => document.getElementById("pc-hp").value) === "23", w + " edit opens filled");
  await pg.fill("#pc-hp", "30"); await syn("dmPcSave"); await pg.waitForTimeout(300);
  ok(await pg.evaluate(id => APP.dmm.d.party[id].hp, card.id) === 30, w + " edit saved");
  // fight with a library monster: edit stats, save as new monster
  await pg.evaluate(async () => {
    const dm = await import("/js/dmmode.js"); const s = APP.dmm; const mon = APP.library.monsters.find(m => m.name === "Troll");
    const cb = dm.newCombat(); cb.rows.push(dm.makeRow({ name: "Troll", hp: mon.hp, ac: mon.ac, mid: mon.id }));
    cb.started = true; s.d.combat = cb; s.ui.tab = "combat"; s.ui.csub = "run"; window.CR.render();
  });
  await pg.waitForTimeout(400);
  const id = await pg.evaluate(() => APP.dmm.d.combat.rows[0].id);
  await syn("dmEditOpen", { id }); await pg.waitForTimeout(300);
  await pg.fill("#ed-hp", "150"); await pg.fill("#ed-cur", "150"); await pg.fill("#ed-ac", "17"); await pg.fill("#ed-atk", "2"); await pg.fill("#ed-dmg", "3");
  await syn("dmEditSave"); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => APP.dmm.d.combat.rows[0]);
  ok(r.hp === 150 && r.cur === 150 && r.ac === 17 && r.fx.some(f => f.t === "atk" && f.v === 2) && r.fx.some(f => f.t === "dmg" && f.v === 3), w + " row edited " + JSON.stringify([r.hp, r.ac, r.fx.length]));
  ok(await pg.evaluate(() => !APP.dmm.d.mons.length), w + " edit alone saves no monster");
  await syn("dmEditOpen", { id }); await pg.waitForTimeout(250);
  ok(await pg.evaluate(() => document.getElementById("ed-atk").value) === "2", w + " edit modal remembers bonuses");
  await syn("dmEditNew"); await pg.waitForTimeout(300);
  const cm = await pg.evaluate(() => APP.dmm.d.mons[0]);
  ok(cm && cm.hp === 150 && cm.ac === 17 && /custom/.test(cm.name) && cm.id.startsWith("u-"), w + " saved as new monster " + (cm && cm.name));
  ok(cm && /Attack Roll: \+9/.test(cm.actions.map(a => a.d).join(" ")), w + " attack bonus baked in: " + (cm && (cm.actions.find(a => /Attack Roll/.test(a.d)) || {}).d.slice(0, 60)));
  ok(await pg.evaluate(() => APP.library.monsters.find(m => m.id === "troll").hp) === 84 || await pg.evaluate(() => APP.library.monsters.find(m => m.id === "troll").hp) < 150, w + " library Troll untouched");
  await pg.evaluate(() => { APP.dmm.ui.csub = "bestiary"; APP.dmm.ui.q = "troll"; APP.dmm.ui.src = "mine"; window.CR.render(); }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => /custom/.test(document.body.innerText)), w + " custom monster listed under Mine");
  await pg.evaluate(id => { const cb = APP.dmm.d.combat; cb.rows.push(window.__dmx = null); }, 0).catch(() => {});
  // calm option
  await pg.evaluate(() => { APP.dmm.d.combat.rows = APP.dmm.d.combat.rows.filter(Boolean); APP.dmm.ui.csub = "run"; window.CR.render(); });
  await syn("dmCalm"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.dmm.d.opts.calm === true), w + " calm option on");
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + " no sideways scroll");
  await pg.screenshot({ path: "/tmp/dmedit-" + w + ".png" }); await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
console.log(bad ? bad + " failed" : "all passed"); process.exit(bad ? 1 : 0);
