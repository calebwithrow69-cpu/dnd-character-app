#!/usr/bin/env node
// 0.1.197: XP pace, fight results, exploring screen, initiative list.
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



let bad = 0; const ok = (c, m, i = "") => { console.log(c ? "ok  " : "FAIL", m, i); if (!c) bad++; };
for (const [w, h] of [[1280, 720], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; });
  await syn("goDmMode"); await pg.waitForTimeout(600);
  // pure: pace, start HP, results
  const pure = await pg.evaluate(async () => {
    const dm = await import("/js/dmmode.js"); const d = dm.blank();
    const c1 = dm.sanitizeCard({ id: "a1", name: "Mira", hp: 30, cur: 30, ac: 16, level: 3, xp: 900 }), c2 = dm.sanitizeCard({ id: "a2", name: "Tor", hp: 40, cur: 40, ac: 17, level: 3, xp: 900 });
    d.party.a1 = c1; d.party.a2 = c2;
    const cb = dm.newCombat(); cb.rows.push(...dm.partyRows(d).map(r => ({ ...r, card: r.id })), dm.makeRow({ name: "Orc", hp: 15, xp: 100 }), dm.makeRow({ name: "Orc 2", hp: 15, xp: 100 }));
    d.combat = cb; cb.rows.filter(r => r.kind === "mon").forEach(r => { r.out = true; r.cur = 0; });
    const pc = cb.rows.find(r => r.kind === "pc"); pc.cur = 12;
    const out = {};
    for (const m of ["slow", "normal", "fast"]) { d.opts.xpMode = m; out[m] = dm.fightResults(d).each; }
    const rt = dm.clean(JSON.parse(JSON.stringify({ ...d, opts: { xpMode: "fast" } })));
    out.rt = rt.opts.xpMode; out.start = rt.combat.rows.find(r => r.kind === "pc").start; out.cur = rt.combat.rows.find(r => r.kind === "pc").cur; out.bad = dm.clean({ opts: { xpMode: "zzz" } }).opts.xpMode;
    return out;
  });
  ok(pure.slow === 50 && pure.normal === 100 && pure.fast === 200, w + " pace halves and doubles per-hero XP", JSON.stringify(pure));
  ok(pure.rt === "fast" && pure.bad === "normal" && pure.start === 30, w + " xpMode and start HP survive save", JSON.stringify(pure));
  // exploring screen with no fight
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); const s = APP.dmm; s.d.party = {}; ["Mira", "Tor", "Elin"].forEach((n, i) => { const c = dm.sanitizeCard({ id: "p" + i, name: n, hp: 30, cur: 30 - i * 6, ac: 15, level: 3, xp: 900 }); s.d.party[c.id] = c; }); s.d.combat = null; APP.screen = "dmview"; window.CR.render(); });
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => /Exploring/.test(document.querySelector(".vstage").textContent) && document.querySelectorAll(".vexp .vcard").length === 3), w + " no fight shows the party exploring");
  await pg.screenshot({ path: "/tmp/pace-explore-" + w + ".png" });
  // a fight, the initiative list, a turn change
  await pg.evaluate(async () => {
    const dm = await import("/js/dmmode.js"); const s = APP.dmm; s.d.opts.xpMode = "slow";
    const cb = dm.startFight(s.d, { rng: () => .5 }); cb.rows.filter(r => r.kind === "pc").forEach((r, i) => { r.init = 18 - i * 4; });
    dm.addCreatures(cb, { name: "Orc", hp: 15, ac: 13, init: 1, xp: 100 }, 3, {}); cb.rows.filter(r => r.kind === "mon").forEach((r, i) => { r.init = 15 - i * 5; });
    dm.sortRows(cb); cb.started = true; window.CR.render();
  });
  await pg.waitForTimeout(500);
  const wh = await pg.evaluate(() => { const l = document.querySelector(".vstage .vmid ol.vlist"); if (!l) return null; const li = [...l.querySelectorAll(".vo")]; const x = li.map(e => Math.round(e.getBoundingClientRect().left)); return { n: li.length, now: l.querySelectorAll(".vo.now").length, tags: [...l.querySelectorAll(".vtg")].map(e => e.textContent), icons: l.querySelectorAll(".vo .vk svg").length, nums: l.querySelectorAll(".vo .vi").length, aligned: Math.max(...x) - Math.min(...x) <= 2, shown: getComputedStyle(l).display }; });
  if (w >= 1000) ok(wh && wh.n >= 5 && wh.now === 1 && wh.tags.join() === "Next" && wh.icons === wh.n && wh.aligned && wh.shown !== "none", w + " initiative is a straight list with the next creature tagged", JSON.stringify(wh));
  await pg.screenshot({ path: "/tmp/pace-list-" + w + ".png" });
  await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"); dm.nextTurn(APP.dmm.d.combat); window.CR.render(); });
  await pg.waitForTimeout(150);
  const up = await pg.evaluate(() => { const l = document.querySelector(".vstage .vmid ol.vlist"); return l ? l.querySelector(".vo.now").dataset.id === APP.dmm.d.combat.rows[APP.dmm.d.combat.turn].id : false; });
  if (w >= 1000) ok(up, w + " list follows the turn");
  await pg.waitForTimeout(800);
  // end the fight: the screen shows the results at the paced XP
  await pg.evaluate(async () => { const s = APP.dmm, cb = s.d.combat; cb.rows.filter(r => r.kind === "mon").forEach(r => { r.out = true; r.cur = 0; }); const pc = cb.rows.find(r => r.kind === "pc"); pc.cur = Math.max(0, pc.cur - 7); APP.screen = "dmmode"; window.CR.render(); });
  await syn("dmEndCombat"); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => APP.dmm.d.combat.over === true && !!document.querySelector('[data-a="dmXpMode"]')), w + " End fight flags the fight and shows the pace control");
  await syn("dmXpMode", { v: "fast" }); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.dmm.d.opts.xpMode === "fast"), w + " DM sets pace");
  await pg.evaluate(() => { APP.screen = "dmview"; window.CR.render(); }); await pg.waitForTimeout(500);
  const res = await pg.evaluate(() => { const t = document.querySelector(".vstage").textContent; return { heroes: document.querySelectorAll(".vres").length, fight: /Fight over/.test(t), xp: [...document.querySelectorAll(".vrxp b")].map(b => b.textContent), pace: /slow|fast|double|half/i.test(t) }; });
  ok(res.fight && res.heroes === 3 && res.xp.every(x => x === "+200") && !res.pace, w + " results show paced XP and never name the pace", JSON.stringify(res));
  const rt0 = await pg.evaluate(() => document.querySelector(".vres").textContent); ok(/\d+ to \d+ of \d+/.test(rt0) && /HP|Unhurt/.test(rt0), w + " results show health change", rt0);
  await pg.screenshot({ path: "/tmp/pace-results-" + w + ".png" });
  // back to the fight clears the results; closing returns to exploring
  await pg.evaluate(() => { APP.screen = "dmmode"; window.CR.render(); });
  await syn("dmCsub", { v: "run" }); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.dmm.d.combat.over === false), w + " back to fight clears the results");
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + " no sideways scroll");
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
console.log(bad ? bad + " FAILED" : "all passed"); process.exit(bad ? 1 : 0);
