#!/usr/bin/env node
// 0.1.194: HP colours, hide before the TV, undo, quick edit, big damage effects, death sequence with XP, boss personalities.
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



const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAEAQMAAACTPww9AAAAA1BMVEUAAACnej3aAAAAAXRSTlMAQObYZgAAAApJREFUCNdjYAAAAAIAAeIhvDMAAAAASUVORK5CYII=";
let bad = 0; const ok = (c, m, i = "") => { console.log(c ? "ok  " : "FAIL", m, i); if (!c) bad++; };
for (const [w, h] of [[1280, 720], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; });
  await syn("goDmMode"); await pg.waitForTimeout(600);
  await pg.evaluate(async () => {
    const dm = await import("/js/dmmode.js"); const s = APP.dmm; const cb = dm.newCombat();
    for (let i = 1; i <= 3; i++) cb.rows.push(dm.makeRow({ name: "Goblin " + i, hp: 20, ac: 15, xp: 50 }));
    cb.rows.push(dm.makeRow({ name: "Ogre Chief", hp: 100, ac: 13, boss: true, xp: 450, pers: "brute" }), dm.makeRow({ kind: "pc", name: "Mira", hp: 30, ac: 16 }));
    cb.started = true; s.d.combat = cb; s.d.table.foeHp = "bar"; window.CR.render();
  });
  // colours: green at full, red and staying red low
  const hue = p => pg.evaluate(async p => (await import("/js/tvfx.js")).hpHue(p), p);
  const hs = [await hue(100), await hue(60), await hue(30), await hue(18), await hue(5), await hue(0)];
  ok(hs[0] === 120 && hs[1] > hs[2] && hs[2] > 0 && hs[3] === 0 && hs[4] === 0 && hs[5] === 0, w + " hp hue green to red, stays red", hs.join(","));
  // hide before the TV
  await syn("dmHideRow", { id: await pg.evaluate(() => APP.dmm.d.combat.rows[0].id) }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => APP.dmm.d.combat.rows[0].hid === true), w + " hide toggles the row");
  await pg.evaluate(() => { APP.screen = "dmview"; window.CR.render(); }); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => !/Goblin 1\b/.test(document.querySelector(".vstage").textContent)), w + " hidden creature is not on the TV");
  await pg.evaluate(() => { APP.screen = "dmmode"; window.CR.render(); }); await pg.waitForTimeout(200);
  await syn("dmHideRow", { id: await pg.evaluate(() => APP.dmm.d.combat.rows[0].id) });
  // undo
  const before = await pg.evaluate(() => APP.dmm.d.combat.rows[1].cur);
  await pg.evaluate(() => { APP.dmm.ui.sel = APP.dmm.d.combat.rows[1].id; window.CR.render(); });
  await pg.evaluate(() => { document.getElementById("dm-wamt").value = "7"; }); await syn("dmWDamage"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(b => APP.dmm.d.combat.rows[1].cur === b - 7, before), w + " damage applied");
  await syn("dmUndo"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(b => APP.dmm.d.combat.rows[1].cur === b, before), w + " undo restores HP");
  // quick edit modal
  await syn("dmQuickOpen", { id: await pg.evaluate(() => APP.dmm.d.combat.rows[1].id) }); await pg.waitForTimeout(250);
  ok(await pg.evaluate(() => !!document.querySelector(".modal .dmq #dm-wamt") && !!document.querySelector('.modal [data-a="dmUndo"]')), w + " quick edit modal");
  await pg.evaluate(() => { document.getElementById("dm-wamt").value = "5"; }); await syn("dmWTemp"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => APP.dmm.d.combat.rows[1].temp === 5), w + " temp HP from quick edit");
  await syn("closeModal"); await pg.waitForTimeout(150);
  // screen modal replaces the TV tab
  await syn("dmScreenOpen"); await pg.waitForTimeout(250);
  ok(await pg.evaluate(() => !!document.querySelector('.modal [data-a="dmViewWindow"]') && !document.querySelector('nav.tabs [data-v="tv"]')), w + " screen options behind one button");
  await syn("closeModal"); await pg.waitForTimeout(150);
  // TV: each damage type draws its big effect
  await pg.evaluate(() => { APP.screen = "dmview"; window.CR.render(); }); await pg.waitForTimeout(600);
  const hit = async (type, n, sel) => { await pg.evaluate(async ([type, n]) => { const dm = await import("/js/dmmode.js"); const cb = APP.dmm.d.combat, b = cb.rows.find(r => r.boss); dm.damage(b, n); dm.recordHit(cb, b, "dmg", n, type); window.CR.render(); }, [type, n]); await pg.waitForTimeout(450); };
  await hit("fire", 8); ok(await pg.evaluate(() => document.querySelectorAll(".vboss .vpt-ember").length >= 8 && !!document.querySelector(".vboss .vfx-burn")), w + " fire particles");
  await pg.screenshot({ path: "/tmp/fx-fire-" + w + ".png" }); await pg.waitForTimeout(1900);
  await hit("slashing", 8); ok(await pg.evaluate(() => !!document.querySelector(".vboss .vfx-slash")), w + " slash mark");
  await pg.screenshot({ path: "/tmp/fx-slash-" + w + ".png" }); await pg.waitForTimeout(1500);
  await hit("piercing", 8); ok(await pg.evaluate(() => !!document.querySelector(".vboss .vfx-jab")), w + " pierce jab");
  await pg.screenshot({ path: "/tmp/fx-pierce-" + w + ".png" }); await pg.waitForTimeout(1500);
  await hit("bludgeoning", 8); ok(await pg.evaluate(() => !!document.querySelector(".vboss .vfx-wind") && !!document.querySelector(".vboss .vsh.hit-slam")), w + " bludgeon wind-up");
  await pg.waitForTimeout(450); await pg.screenshot({ path: "/tmp/fx-smack-" + w + ".png" }); await pg.waitForTimeout(1500);
  // personality class
  ok(await pg.evaluate(() => /pers-brute/.test(document.querySelector(".vboss").className)), w + " boss personality class");
  // death of a goblin: beams, cracks, XP
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const cb = APP.dmm.d.combat, g = cb.rows.find(r => r.name === "Goblin 2"); dm.damage(g, 99); dm.recordHit(cb, g, "dmg", 20, "fire"); window.CR.render(); });
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => document.querySelectorAll(".vdeath .dbeam").length >= 6 && !!document.querySelector(".vdeath .dcrack")), w + " death beams and cracks");
  await pg.screenshot({ path: "/tmp/fx-death1-" + w + ".png" }); await pg.waitForTimeout(1600);
  await pg.screenshot({ path: "/tmp/fx-death2-" + w + ".png" }); await pg.waitForTimeout(700);
  ok(await pg.evaluate(() => /\+50 XP/.test((document.querySelector(".vxp") || {}).textContent || "")), w + " XP pops up");
  await pg.screenshot({ path: "/tmp/fx-death3-" + w + ".png" });
  // death survives a redraw
  await pg.evaluate(() => window.CR.render()); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => !!document.querySelector(".vxp") || !!document.querySelector(".vdeath")), w + " death effect survives a redraw");
  // boss death
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const cb = APP.dmm.d.combat, b = cb.rows.find(r => r.boss); dm.damage(b, 999); dm.recordHit(cb, b, "dmg", 90, "slashing"); window.CR.render(); });
  await pg.waitForTimeout(900); await pg.screenshot({ path: "/tmp/fx-bossdeath1-" + w + ".png" }); await pg.waitForTimeout(1300);
  await pg.screenshot({ path: "/tmp/fx-bossdeath2-" + w + ".png" }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: "/tmp/fx-bossdeath3-" + w + ".png" });
  ok(await pg.evaluate(() => /\+450 XP/.test((document.querySelector(".vxp") || {}).textContent || "")), w + " boss XP popup");
  await pg.waitForTimeout(2500);
  // death off
  await pg.evaluate(async () => { APP.dmm.d.table.death.on = false; const dm = await import("/js/dmmode.js"); const cb = APP.dmm.d.combat, g = cb.rows.find(r => r.name === "Goblin 3"); dm.damage(g, 99); window.CR.render(); });
  await pg.waitForTimeout(500); ok(await pg.evaluate(() => !document.querySelector(".vdeath")), w + " death animation can be turned off");
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + " no sideways scroll");
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
console.log(bad ? bad + " FAILED" : "all passed"); process.exit(bad ? 1 : 0);
