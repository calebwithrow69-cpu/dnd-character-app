#!/usr/bin/env node
// 0.1.198: monster effects, stat block, resistances, grouped controls.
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
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => { APP.prefs.hints = false; APP.modal = null; });
  await syn("goDmMode"); await pg.waitForTimeout(600);
  const pure = await pg.evaluate(async () => {
    const mf = await import("/js/monfx.js"), lib = APP.library, dragon = lib.monsters.find(x => x.id === "adult-red-dragon"), gob = lib.monsters.find(x => x.id === "goblin-boss");
    const o = {};
    const prone = mf.modsOf({ conds: [{ n: "Prone", r: null }], fx: [] }); o.proneSpeed = mf.speedNow(dragon, prone).map(x => x.now); o.proneDis = mf.modeFor(prone, "atk", "").mode;
    const par = mf.modsOf({ conds: [{ n: "Paralyzed", r: null }], fx: [] }); o.parSpeed = mf.speedNow(dragon, par).map(x => x.now).join(","); o.parFail = mf.autoFail(par, "save.dex"); o.parConFail = mf.autoFail(par, "save.con");
    const none = mf.modsOf({ conds: [], fx: [] }); o.fire = mf.takeDamage(dragon, none, 20, "fire"); o.cold = mf.takeDamage(dragon, none, 20, "cold");
    const hasted = mf.modsOf({ conds: [], fx: mf.cleanFx(mf.PRESETS.filter(p => p.n === "Haste")) }); o.hasteAc = mf.effAc({ ac: 15 }, hasted); o.hasteSpeed = mf.speedNow(gob, hasted)[0].now; o.hasteSave = mf.modeFor(hasted, "save.dex", "").mode;
    const ward = mf.modsOf({ conds: [], fx: mf.cleanFx([{ n: "Ward", t: "res", ty: "slashing" }, { n: "Cursed", t: "vuln", ty: "cold" }]) }); o.ward = mf.takeDamage(gob, ward, 9, "slashing"); o.vuln = mf.takeDamage(gob, ward, 9, "cold");
    o.bad = mf.cleanFx([{ n: "x", t: "nope" }, { n: "", t: "ac", v: 2 }, { n: "no type", t: "res" }]).length;
    o.slowSpeed = mf.speedNow(gob, mf.modsOf({ conds: [], fx: mf.cleanFx(mf.PRESETS.filter(p => p.n === "Slow")) }))[0].now;
    const undead = lib.monsters.find(x => (x.ci || []).includes("Poisoned")); o.imm = mf.condImmune(undead, "Poisoned") + "," + mf.condImmune(gob, "Poisoned"); o.undead = undead.id;
    return o;
  });
  ok(pure.proneSpeed[0] === 20 && pure.proneSpeed.join() === "20,20,40" && pure.proneDis === "dis", w + " prone halves every speed and gives disadvantage", JSON.stringify(pure));
  ok(pure.parSpeed === "0,0,0" && pure.parFail === "Paralyzed" && !pure.parConFail, w + " paralyzed: speed 0, Dex save fails, Con does not");
  ok(pure.fire.n === 0 && pure.fire.mode === "immune" && pure.cold.n === 20, w + " fire immunity zeroes damage");
  ok(pure.hasteAc === 17 && pure.hasteSpeed === 60 && pure.hasteSave === "adv" && pure.slowSpeed === 15, w + " effects change AC, speed and advantage", JSON.stringify(pure));
  ok(pure.ward.n === 4 && pure.ward.mode === "resist" && pure.vuln.n === 18 && pure.vuln.mode === "vuln" && pure.bad === 0, w + " effect resist and vulnerability, bad entries dropped");
  ok(pure.imm === "true,false", w + " condition immunity read from the stat block");
  // a fight with a dragon and a goblin boss
  await pg.evaluate(async () => {
    const dm = await import("/js/dmmode.js"); const s = APP.dmm, cb = dm.newCombat();
    const mk = (id, name, xp) => { const m = APP.library.monsters.find(x => x.id === id); return dm.makeRow({ name, hp: m.hp, ac: m.ac, xp, mid: id, init: 10 }); };
    cb.rows.push(mk("adult-red-dragon", "Ember", 18000), mk("goblin-boss", "Snig", 200), dm.makeRow({ kind: "pc", name: "Mira", hp: 30, ac: 16, init: 12 }));
    cb.started = true; s.d.combat = cb; s.ui.csub = "run"; s.ui.tab = "combat"; s.ui.sel = cb.rows[0].id; s.ui.grp = ""; window.CR.render();
  });
  await pg.waitForTimeout(300);
  if (w >= 900) {
    await syn("dmGrp", { v: "sb" }); await pg.waitForTimeout(200);
    ok(await pg.evaluate(() => !!document.querySelector(".dmpane .sbpage") && /Adult Red Dragon|Ember/.test(document.querySelector(".sbpage h2").textContent) && document.querySelectorAll(".sbpage .sbr").length > 15), w + " tapping a monster shows its stat block with rollable numbers", await pg.evaluate(() => JSON.stringify({ pane: !!document.querySelector(".dmpane"), sb: !!document.querySelector(".sbpage"), h2: (document.querySelector(".sbpage h2") || {}).textContent, n: document.querySelectorAll(".sbpage .sbr").length, grp: APP.dmm.ui.grp })));
    await pg.screenshot({ path: "/tmp/mon-block-" + w + ".png" }); await (await pg.$(".sbpage")).screenshot({ path: "/tmp/mon-page-" + w + ".png" });
  } else {
    await syn("dmSel", { id: await pg.evaluate(() => APP.dmm.d.combat.rows[0].id) }); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => !!document.querySelector(".modal .dmact [data-a=dmRollAtk]")), w + " phone: tap opens the creature with its attacks"); await syn("dmGrp", { v: "sb" }); await pg.waitForTimeout(200);
    ok(await pg.evaluate(() => !!document.querySelector(".modal .sbpage")), w + " phone: stat block tab");
    await pg.screenshot({ path: "/tmp/mon-block-" + w + ".png" }); await (await pg.$(".modal .sbpage")).screenshot({ path: "/tmp/mon-page-" + w + ".png" });
    await syn("closeModal"); await pg.waitForTimeout(200);
    await pg.evaluate(() => { APP.dmm.ui.grp = "sb"; window.CR.render(); });
  }
  const lastLog = async () => { const t = await pg.evaluate(() => { const r = document.getElementById("rcard"); return r && !r.hidden ? r.querySelector(".rc-title").textContent + " | " + r.querySelector(".rc-info").textContent : ""; }); await pg.keyboard.press("Escape"); await pg.waitForTimeout(100); return t; };
  const row0 = () => pg.evaluate(() => APP.dmm.d.combat.rows[0].id);
  const open = async () => { if (w < 900) { await pg.evaluate(() => { APP.modal = { type: "dmMon", id: "m:adult-red-dragon", rowId: APP.dmm.d.combat.rows[0].id }; window.CR.render(); }); await pg.waitForTimeout(200); } };
  await open();
  await syn("sbRoll", { k: "save", ab: "dex", b: "6", l: "Dex save", r: await row0(), mid: "adult-red-dragon" }); await pg.waitForTimeout(100);
  { const t = await lastLog(); ok(/Dex save/.test(t) && !/Auto-fail|Disadvantage/.test(t), w + " save rolls plain with no conditions", t); }
  await pg.evaluate(() => { APP.dmm.d.combat.rows[0].conds = [{ n: "Paralyzed", r: null }]; window.CR.render(); }); await open();
  await syn("sbRoll", { k: "save", ab: "dex", b: "6", l: "Dex save", r: await row0(), mid: "adult-red-dragon" }); await pg.waitForTimeout(100);
  { const t = await lastLog(); ok(/Auto-fail/.test(t) && /Paralyzed/.test(t), w + " paralyzed Dex save fails by itself", t); }
  await pg.evaluate(() => { APP.dmm.d.combat.rows[0].conds = [{ n: "Prone", r: null }]; window.CR.render(); }); await open();
  await syn("sbRoll", { k: "atk", b: "14", n: "Rend", r: await row0(), mid: "adult-red-dragon" }); await pg.waitForTimeout(100);
  { const t = await lastLog(); ok(/Disadvantage/.test(t) && /Prone/.test(t), w + " prone attack rolls with disadvantage", t); }
  ok(await pg.evaluate(() => /Speed/.test(document.querySelector(".sbpage").textContent) && !!document.querySelector(".sbpage .sbv.down") && !!document.querySelector(".sbpage .sbfx .fxc.down")), w + " effect chip and lowered speed are marked");
  await pg.screenshot({ path: "/tmp/mon-prone-" + w + ".png" });
  if (w >= 900) {
    // fire damage against an immune dragon, a resisted type, then the amount reaches HP
    await pg.evaluate(() => { APP.dmm.d.combat.rows[0].conds = []; window.CR.render(); });
    const hp0 = await pg.evaluate(() => APP.dmm.d.combat.rows[0].cur);
    await pg.evaluate(() => { APP.dmm.ui.dtype = "fire"; window.CR.render(); document.getElementById("dm-wamt").value = "30"; }); await syn("dmWDamage"); await pg.waitForTimeout(150);
    ok(await pg.evaluate(h => APP.dmm.d.combat.rows[0].cur === h, hp0), w + " fire damage on an immune dragon does nothing");
    await pg.evaluate(() => { APP.dmm.ui.dtype = "cold"; window.CR.render(); document.getElementById("dm-wamt").value = "30"; }); await syn("dmWDamage"); await pg.waitForTimeout(150);
    ok(await pg.evaluate(h => APP.dmm.d.combat.rows[0].cur === h - 30, hp0), w + " cold damage goes through in full");
    await syn("dmTypeToggle"); await pg.waitForTimeout(150);
    ok(await pg.evaluate(() => !!document.querySelector(".dmdt .rb.i")), w + " damage types are marked immune");
    // effects group: custom effect form and condition immunity
    await syn("dmGrp", { v: "fx" }); await pg.waitForTimeout(150);
    await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"), cb = APP.dmm.d.combat, u = APP.library.monsters.find(x => (x.ci || []).includes("Poisoned")); const r = dm.makeRow({ name: "Husk", hp: u.hp, ac: u.ac, mid: u.id, init: 3 }); cb.rows.push(r); APP.dmm.ui.sel = r.id; window.CR.render(); });
    await syn("dmCond", { n: "Poisoned" }); await pg.waitForTimeout(100);
    ok(await pg.evaluate(() => !APP.dmm.d.combat.rows[3].conds.length), w + " an immune creature refuses the condition");
    await pg.evaluate(() => { APP.dmm.ui.sel = APP.dmm.d.combat.rows[0].id; window.CR.render(); });
    await pg.evaluate(() => { document.getElementById("dm-fxn").value = "Ward"; document.getElementById("dm-fxt").value = "ac"; document.getElementById("dm-fxv").value = "3"; document.getElementById("dm-fxr").value = "2"; }); await syn("dmFxAdd"); await pg.waitForTimeout(150);
    ok(await pg.evaluate(() => { const f = APP.dmm.d.combat.rows[0].fx; return f.length === 1 && f[0].t === "ac" && f[0].v === 3 && f[0].r === 2; }), w + " custom effect is stored");
    await syn("dmFxPreset", { n: "Haste" }); await pg.waitForTimeout(100);
    ok(await pg.evaluate(() => APP.dmm.d.combat.rows[0].fx.length === 4), w + " preset adds its parts");
    await pg.screenshot({ path: "/tmp/mon-fx-" + w + ".png" });
    // rounds tick on the creature's own turn
    await pg.evaluate(async () => { const dm = await import("/js/dmmode.js"), cb = APP.dmm.d.combat; cb.turn = 0; dm.nextTurn(cb); });
    ok(await pg.evaluate(() => { const f = APP.dmm.d.combat.rows[0].fx.find(x => x.n === "Ward"); return f && f.r === 1; }), w + " effect rounds count down at the end of the turn");
    await syn("dmGrp", { v: "sb" }); await pg.waitForTimeout(100);
    ok(await pg.evaluate(() => { const t = document.querySelector(".sbpage").textContent; return /AC/.test(t) && !!document.querySelector(".sbpage .sbl .sbv.up"); }), w + " raised AC shows in the stat block");
  }
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + " no sideways scroll");
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
console.log(bad ? bad + " FAILED" : "all passed"); process.exit(bad ? 1 : 0);
