#!/usr/bin/env node
// DM table screen (TV): no buttons, boss mode, hit reactions by damage type, condition auras, image groups, saved encounters.
//   CR_LIBRARY=<unlocked library.json> node tests/dmtv.test.mjs      (or CR_PASSWORD=...)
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
    const dm = await import("/js/dmmode.js"); const s = APP.dmm; const gob = APP.library.monsters.find(m => /^Goblin Warrior$|^Goblin$/.test(m.name)) || APP.library.monsters.find(m => /Goblin/.test(m.name));
    const cb = dm.newCombat();
    for (let i = 1; i <= 4; i++) cb.rows.push(dm.makeRow({ name: gob.name + " " + i, hp: 20, ac: 15, mid: gob.id }));
    cb.rows.push(dm.makeRow({ name: "Ogre Chief", hp: 100, ac: 13, boss: true }), dm.makeRow({ kind: "pc", name: "Mira", hp: 30, ac: 16 }), dm.makeRow({ kind: "pc", name: "Tor", hp: 40, ac: 18 }));
    cb.started = true; s.d.combat = cb; s.d.table.foeHp = "bar"; window.__gob = gob.name; window.CR.render();
  });
  // saved encounters (DM screen)
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const s = APP.dmm; const c = dm.sanitizeCreature({ id: "gx", name: "Gnoll", hp: 22, ac: 15 }); s.d.creatures.push(c); s.d.enc.picks = [{ cid: "gx", qty: 3, c, boss: false, grp: "" }, { cid: "gx2", qty: 1, c: dm.sanitizeCreature({ id: "gx2", name: "Gnoll Lord", hp: 80, ac: 16 }), boss: true, grp: "Gnoll" }]; s.ui.tab = "combat"; s.ui.csub = "encounters"; window.CR.render(); });
  await pg.evaluate(() => { window.__cb = APP.dmm.d.combat; APP.dmm.d.combat = null; APP.dmm.ui.csub = "run"; window.CR.render(); document.querySelector(".dmmore").open = true; });
  await pg.fill("#dm-encname", "Gnoll raid"); await syn("dmEncSave"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => APP.dmm.d.encs.length === 1 && APP.dmm.d.encs[0].picks.length === 2), w + " encounter saved");
  await pg.evaluate(() => { APP.dmm.d.enc.picks = []; window.CR.render(); });
  await pg.selectOption('[data-dmf="b-load"]', await pg.evaluate(() => APP.dmm.d.encs[0].id)); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => APP.dmm.d.enc.picks.length === 2 && APP.dmm.d.enc.picks[1].boss === true && APP.dmm.d.enc.picks[1].grp === "Gnoll"), w + " encounter loaded with boss and group");
  await pg.evaluate(() => { APP.dmm.d.enc.picks = []; APP.dmm.d.combat = window.__cb; APP.dmm.ui.csub = "run"; window.CR.render(); });
  // DM pane: types, boss, image controls
  await pg.evaluate(() => { const s = APP.dmm; s.ui.sel = s.d.combat.rows.find(r => r.boss).id; s.ui.side = "enemies"; window.CR.render(); });
  await syn("dmTypeToggle"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.querySelectorAll(".dmdt [data-a=\"dmDtype\"]").length === 13), w + " 13 damage types");
  await syn("dmGrp", { v: "tv" }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => !!document.querySelector('.dmtv [data-a="dmImgUp"]') && !!document.querySelector('.dmbossbox [data-a="dmBoss"]')), w + " image + boss controls");
  // open the TV screen
  await pg.evaluate(() => { APP.screen = "dmview"; window.CR.render(); }); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !!document.querySelector(".vstage.fx.bossmode .vboss") && !!document.querySelector(".vbossbar")), w + " boss mode");
  ok(await pg.evaluate(() => document.querySelectorAll(".vstage button, .vstage [data-a]").length === 0), w + " no buttons on the TV");
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + " no sideways scroll");
  await pg.screenshot({ path: "/tmp/tv-boss-" + w + ".png" });
  // image group: all goblins share one image
  await pg.evaluate(async (png) => { const im = await import("/js/dmimages.js"); const tv = await import("/js/tvfx.js"); const r = APP.dmm.d.combat.rows.find(x => /Goblin|Hobgob/i.test(x.name) && x.kind === "mon"); await im.importImages({ [tv.groupKey(r)]: png }); window.CR.render(); }, PNG);
  const nImg = await pg.evaluate(() => [...document.querySelectorAll(".vside.foe .vrow img.vcut")].length);
  ok(nImg === 4, w + " 4 goblins share one image", String(nImg));
  // hit: fire damage on the boss
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const cb = APP.dmm.d.combat, b = cb.rows.find(r => r.boss); dm.damage(b, 30); dm.recordHit(cb, b, "dmg", 30, "fire"); window.CR.render(); });
  await pg.waitForTimeout(120);
  const hit = await pg.evaluate(() => ({ cls: !!document.querySelector(".vboss .vsh.hit-burn"), num: (document.querySelector(".vboss .vfloat") || {}).textContent, ov: !!document.querySelector(".vboss .vfxo-burn") }));
  ok(hit.cls && hit.num === "-30" && hit.ov, w + " fire hit on boss", JSON.stringify(hit));
  await pg.screenshot({ path: "/tmp/tv-boss-hit-" + w + ".png" });
  // a redraw in the middle of the effect must not cut it off
  await pg.evaluate(() => window.CR.render()); await pg.waitForTimeout(60);
  ok(await pg.evaluate(() => !!document.querySelector(".vboss .vfloat") && !!document.querySelector(".vboss .vsh.hit-burn")), w + " effect survives a redraw");
  // rage rises as hp falls
  const r1 = await pg.evaluate(() => +getComputedStyle(document.querySelector(".vboss")).getPropertyValue("--rg"));
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const b = APP.dmm.d.combat.rows.find(r => r.boss); dm.damage(b, 62); dm.recordHit(APP.dmm.d.combat, b, "dmg", 62, "lightning"); window.CR.render(); });
  await pg.waitForTimeout(150);
  const r2 = await pg.evaluate(() => ({ rg: +getComputedStyle(document.querySelector(".vboss")).getPropertyValue("--rg"), tier: /tier-(\d)/.exec(document.querySelector(".vboss").className)[1], zap: !!document.querySelector(".vboss .vsh.hit-zap") }));
  ok(r2.rg > r1 && r2.tier === "4" && r2.zap, w + " rage grows, lightning reaction", JSON.stringify([r1, r2]));
  await pg.screenshot({ path: "/tmp/tv-boss-low-" + w + ".png" });
  // a goblin hit and a condition aura
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const cb = APP.dmm.d.combat, g = cb.rows.find(r => /Goblin|Hobgob/i.test(r.name) && r.kind === "mon"); g.conds = [{ n: "Poisoned" }, { n: "Prone" }]; dm.damage(g, 7); dm.recordHit(cb, g, "dmg", 7, "slashing"); window.CR.render(); });
  await pg.waitForTimeout(120);
  ok(await pg.evaluate(() => !!document.querySelector(".vrow .vsh.hit-slash") && !!document.querySelector(".vrow .vaura.a-bubbles") && !!document.querySelector(".vrow .vimg.b-prone")), w + " goblin slash, poison aura, prone pose");
  // boss defeated
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const cb = APP.dmm.d.combat, b = cb.rows.find(r => r.boss); dm.damage(b, 999); window.CR.render(); });
  await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => /Defeated/.test((document.querySelector(".vboss .vtag") || {}).textContent || "")), w + " boss shows Defeated");
  // keys: n = next turn, Escape leaves
  const t0 = await pg.evaluate(() => APP.dmm.d.combat.turn); await pg.keyboard.press("n"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(t => APP.dmm.d.combat.turn !== t || APP.dmm.d.combat.round > 1, t0), w + " N advances the turn");
  await pg.evaluate(() => { const b = APP.dmm.d.combat.rows.find(r => r.boss); b.out = false; b.cur = b.hp; APP.dmm.d.combat.rows.forEach(r => { if (r.kind === "mon" && !r.boss) r.boss = false; }); window.CR.render(); });
  // normal (non-boss) layout
  await pg.evaluate(() => { APP.dmm.d.combat.rows.forEach(r => { r.boss = false; }); window.CR.render(); }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !document.querySelector(".vstage.bossmode") && document.querySelectorAll(".vside").length === 2), w + " normal layout");
  await pg.screenshot({ path: "/tmp/tv-normal-" + w + ".png" });
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.screen === "dmmode"), w + " Escape leaves the TV");
  if (w === 1280) {
    // two windows: the DM window applies cold damage, the TV window (its own page) plays it from the shared storage
    const p2 = await ctx.newPage(); p2.on("pageerror", e => { console.log("tv page error:", String(e).slice(0, 200)); bad++; });
    await p2.setViewportSize({ width: 1280, height: 720 }); await p2.goto(URL_ + "index.html#dmview"); await p2.waitForTimeout(2000);
    ok(await p2.evaluate(() => APP.screen === "dmview" && !!document.querySelector(".vstage.fx")), "TV window opened on the table screen");
    await pg.bringToFront();
    await pg.evaluate(() => { const s = APP.dmm; s.ui.tab = "combat"; s.ui.csub = "run"; s.ui.side = "enemies"; s.ui.sel = s.d.combat.rows.find(r => /Goblin/.test(r.name) && r.kind === "mon").id; window.CR.render(); });
    await syn("dmDtype", { v: "cold" }); await pg.fill("#dm-wamt", "6"); await syn("dmWDamage"); await p2.waitForTimeout(700);
    const r = await p2.evaluate(() => ({ f: [...document.querySelectorAll(".vfloat")].map(e => e.textContent), c: !!document.querySelector(".vsh.hit-freeze"), o: !!document.querySelector(".vfxo-freeze") }));
    ok(r.f.length > 0 && r.c && r.o, "second window plays the cold hit", JSON.stringify(r));
    await p2.close();
  }
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
console.log(bad ? bad + " FAILED" : "dmtv: all ok"); process.exit(bad ? 1 : 0);
