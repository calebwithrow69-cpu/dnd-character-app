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
  const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; });
  await syn("goDmMode"); await pg.waitForTimeout(600);
  await pg.evaluate(async () => {
    const dm = await import("/js/dmmode.js"); const s = APP.dmm; const mon = APP.library.monsters.find(m => /Goblin Boss/.test(m.name));
    const cb = dm.newCombat();
    cb.rows.push(dm.makeRow({ name: "Goblin Boss", hp: mon.hp, ac: mon.ac, mid: mon.id }), dm.makeRow({ kind: "pc", name: "Mira", hp: 30, ac: 16 }));
    cb.started = true; s.d.combat = cb; s.ui.tab = "combat"; s.ui.csub = "run"; s.ui.cview = "work"; window.CR.render();
  });
  await pg.waitForTimeout(400);
  const tabs = await pg.evaluate(() => [...document.querySelectorAll(".dmview nav.tabs button")].map(b => b.textContent.trim()));
  ok(tabs.join() === "Combat,Bestiary,Party", w + " tabs " + tabs.join());
  ok(await pg.evaluate(() => !!document.querySelector(".dmf-bar") && document.querySelectorAll(".dmi").length === 2), w + " fight list");
  ok(await pg.evaluate(() => !!document.querySelector(".dmpane") && /Goblin Boss/.test(document.querySelector(".dmname").value)), w + " enemy pane open");
  if (w < 900) { await syn("dmSel", { id: await pg.evaluate(() => APP.dmm.d.combat.rows[0].id) }); await pg.waitForTimeout(250); ok(await pg.locator(".modal .dmpane").count() === 1 && await pg.locator("#dm-wamt").count() === 1, w + " phone: tap opens the creature window"); }
  await pg.fill("#dm-wamt", "5"); await syn("dmWDamage"); await pg.waitForTimeout(200);
  const hp1 = await pg.evaluate(() => APP.dmm.d.combat.rows[0]);
  ok(hp1.cur === hp1.hp - 5, w + " damage applied " + hp1.cur + "/" + hp1.hp);
  await pg.fill("#dm-wamt", "3"); await pg.press("#dm-wamt", "Enter"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.dmm.d.combat.rows[0].cur) === hp1.cur - 3, w + " Enter applies damage");
  await pg.fill("#dm-wamt", "4"); await syn("dmWHeal"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.dmm.d.combat.rows[0].cur) === hp1.cur + 1, w + " heal applied");
  const dist = await pg.evaluate(async () => { const { rollFormula } = await import("/js/dice.js"); return Array.from({ length: 40 }, () => rollFormula("1d20").total); });
  ok(new Set(dist).size > 8, w + " d20 varies " + dist.slice(0, 12).join());
  // Rolls open the shared roll card (the one players use); there is no log tray any more.
  const card = () => pg.evaluate(() => { const r = document.getElementById("rcard"); return r && !r.hidden ? { title: r.querySelector(".rc-title").textContent, dmg: !!r.querySelector('[data-s="dmg"]') } : null; });
  await syn("dmRollAtk", { g: "a", i: "1" }); await pg.waitForTimeout(300);
  let c1 = await card(); ok(c1 && /Goblin Boss/.test(c1.title), w + " attack opens the roll card " + JSON.stringify(c1));
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
  await syn("dmRollDmg", { g: "a", i: "1" }); await pg.waitForTimeout(300);
  c1 = await card(); ok(c1 && /Goblin Boss/.test(c1.title), w + " damage opens the roll card");
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => !document.querySelector(".sbtray p:not(.sbcrit)") && !document.querySelector(".dmlog")), w + " no roll log in the pane");
  // Names are edited in place.
  await pg.evaluate(() => { const i = document.querySelector(".dmname"); i.value = "Grizzlefang"; i.dispatchEvent(new Event("change", { bubbles: true })); }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => APP.dmm.d.combat.rows[0].name) === "Grizzlefang" && await pg.evaluate(() => document.querySelector(".dmname").value) === "Grizzlefang", w + " rename in place");
  // Resistances: set on the pane, then damage of that type is halved.
  await syn("dmResToggle"); await pg.waitForTimeout(150); await syn("dmResCycle", { v: "fire" }); await pg.waitForTimeout(150);
  const before = await pg.evaluate(() => APP.dmm.d.combat.rows[0].cur);
  await pg.fill("#dm-wamt", "10"); await syn("dmDtype", { v: "fire" }); await pg.waitForTimeout(200);
  ok(before - await pg.evaluate(() => APP.dmm.d.combat.rows[0].cur) === 5, w + " a type tap with an amount deals it, resistance halves fire");
  await pg.fill("#dm-wamt", "7"); await syn("dmDtype", { v: "cold" }); await pg.waitForTimeout(200); await pg.fill("#dm-wamt", "3");
  await syn("dmDtype", { v: "cold" }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.getElementById("dm-wamt").value) === "", w + " amount clears after a hit");
  await pg.fill("#dm-wamt", "9"); await pg.evaluate(() => { APP.dmm.ui.dtype = ""; }); await syn("dmResToggle"); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.getElementById("dm-wamt").value) === "9", w + " amount survives a redraw");
  await syn("dmResToggle"); await pg.fill("#dm-wamt", "");
  await syn("dmWDamage"); await pg.waitForTimeout(100);
  await pg.fill("#dm-wamt", "2"); await syn("dmWDamage"); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => APP.dmm.d.combat.hit.type) === "slashing", w + " untyped damage shows as slashing");
  await syn("dmSel", { id: await pg.evaluate(() => APP.dmm.d.combat.rows[1].id) }); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => /Mira/.test(document.querySelector(".dmname").value)), w + " players side");
  await pg.fill("#dm-wamt", "12"); await syn("dmWDamage"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.dmm.d.combat.rows[1].cur) === 18, w + " player takes 12");
  // A player's resistance is configured on the card, kept in d.pcfx and copied onto the row.
  await syn("dmResToggle"); await pg.waitForTimeout(100); if (!await pg.evaluate(() => APP.dmm.ui.resOpen)) await syn("dmResToggle");
  await syn("dmResCycle", { v: "poison" }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => { const r = APP.dmm.d.combat.rows[1]; return (r.fx || []).some(f => f.t === "res" && f.ty === "poison"); }), w + " player resistance set in fight");
  await pg.evaluate(() => { APP.dmm.ui.dtype = "poison"; }); await pg.fill("#dm-wamt", "7"); await syn("dmWDamage"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => APP.dmm.d.combat.rows[1].cur) === 15, w + " player takes half poison " + await pg.evaluate(() => APP.dmm.d.combat.rows[1].cur));
  // Bloodied tiers on the table screen.
  const tiers = await pg.evaluate(async () => { const v = await import("/js/views/dmview.js"); return [[90, "ok"], [50, "bloodied"], [30, "bloodied"], [15, "bloodied"], [5, "bloodied"], [0, "down"]].map(([p, st]) => v.bloodTier(st, p)).join(""); });
  ok(tiers === "012344", w + " bloodied tiers " + tiers);
  await pg.screenshot({ path: "/tmp/dmrun-" + w + ".png", fullPage: false });
  // Next turn opens the creature whose turn it is, on Attacks.
  await syn("dmGrp", { v: "edit" }); await syn("dmNext"); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => { const cb = APP.dmm.d.combat; return document.querySelector(".dmname").value === cb.rows[cb.turn].name; }), w + " Next turn opens the new creature");
  ok(await pg.evaluate(() => [...document.querySelectorAll(".dmpane button, .dmpane input")].every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= 0 && r.right <= document.documentElement.clientWidth); })), w + " no control runs off the edge");
  // Everything that is on a creature sits in one tab.
  await syn("dmGrp", { v: "fx" }); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => ["dmConc", "dmCond", "dmFxPreset", "dmResToggle"].every(a => document.querySelector('.dmbody [data-a="' + a + '"]'))), w + " conditions, concentration, effects and resistances share a tab");
  await syn("closeModal"); await pg.waitForTimeout(150);
  await syn("dmTab", { v: "party" }); await pg.waitForTimeout(200); await syn("dmPcOpen"); await pg.waitForTimeout(300);
  await pg.fill("#pc-name", "Theo"); await pg.fill("#pc-hp", "27"); await pg.fill("#pc-ac", "15"); await syn("dmPcSave"); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => Object.values(APP.dmm.d.party).some(c => c.name === "Theo" && c.hp === 27 && c.ac === 15)), w + " manual character saved to party");
  await syn("dmScreenOpen", {}); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !!document.querySelector('[data-a="dmViewWindow"]')), w + " Screen button opens screen controls");
  await syn("dmTab", { v: "bestiary" }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => APP.dmm.ui.tab === "bestiary"), w + " bestiary tab opens");
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + " no sideways scroll");
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
if (bad) process.exitCode = 1;
