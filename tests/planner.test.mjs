#!/usr/bin/env node
// Sheet page (Classic > Sheet): every character field is shown, and the layout stays inside its size budget.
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
for (const [w, h] of [[390, 844], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(s => { Object.defineProperty(navigator, "webdriver", { get: () => false }); try { if (!localStorage.getItem("dnd-roster-v1")) { localStorage.setItem("dnd-roster-v1", JSON.stringify({ gandork: JSON.parse(s) })); localStorage.setItem("dnd-storage-intro-v1", "1"); localStorage.setItem("dnd-hints-v1", "{}"); } } catch (e) {} }, seed);
  const pg = await ctx.newPage(); pg.on("pageerror", e => { fails++; console.log("page error:", String(e).slice(0, 160)); });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { APP.prefs.hints = false; });
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => (document.querySelector("#home-book") || document.querySelector("[data-a=homeContinue]")).click()); await pg.waitForTimeout(900);
  await syn("closeModal"); await syn("sheetTab", { tab: "stats" });
  const tag = w + "px ";
  const lvl0 = await pg.evaluate(() => ({ lv: APP.char.level, id: APP.char.id, plan: !!APP.char.plan }));
  // open the page from the Features banner
  await syn("classicSub", { sub: "features" }); await pg.waitForTimeout(300);
  check(tag + "Features has the Build Planner banner", await pg.evaluate(() => !!document.querySelector('.shopban[data-a="plannerOpen"]')));
  await pg.evaluate(() => document.querySelector('.shopban[data-a="plannerOpen"]').click()); await pg.waitForTimeout(400);
  const cards = await pg.evaluate(() => ({ n: document.querySelectorAll(".plc").length, over: document.documentElement.scrollWidth > innerWidth + 1, tab: APP.sheetTab }));
  check(tag + "one card per level above " + lvl0.lv, cards.tab === "planner" && cards.n === 20 - lvl0.lv, JSON.stringify(cards));
  check(tag + "no sideways scroll", !cards.over);
  // edit the next level
  const next = lvl0.lv + 1;
  await pg.evaluate(n => document.querySelector('.plc-main[data-lv="' + n + '"]').click(), next); await pg.waitForTimeout(500);
  const ed = await pg.evaluate(() => ({ screen: APP.screen, plan: !!(APP.lvl && APP.lvl.planMode), swapped: !!APP._planReal, title: (document.querySelector(".topbar, header") || {}).textContent }));
  check(tag + "editing opens the level-up screen in plan mode", ed.screen === "levelup" && ed.plan && ed.swapped, JSON.stringify(ed));
  check(tag + "title says Plan level", /Plan level/.test(ed.title || ""), (ed.title || "").slice(0, 60));
  // real character is untouched while editing: stored copy has same level
  const stored = await pg.evaluate(id => JSON.parse(localStorage.getItem("dnd-characters-v1") || "{}"), lvl0.id);
  // walk steps, clear step button present, save
  for (let i = 0; i < 12; i++) {
    const st = await pg.evaluate(() => ({ save: !!document.querySelector('[data-a="planSave"]'), next: !!document.querySelector('[data-a="lvlNext"]:not([disabled])'), hp: !!document.querySelector('[data-a="lvlHp"]') }));
    if (st.save) break; if (!st.next) break; await syn("lvlNext"); await pg.waitForTimeout(150);
  }
  // make a real choice: ASI at the planned level (Constitution +2) if that step exists
  const hasAsi = await pg.evaluate(() => { const d = APP.lvl; if (document.querySelector('[data-a="lvlHp"]')) return false; d.asiMode = "asi"; d.asiSplit = "2"; d.a2 = "con"; d.feat = "Ability Score Improvement"; return true; });
  await pg.evaluate(() => window.CR.render());
  check(tag + "plan mode has no hit point step", !(await pg.evaluate(() => !!document.querySelector('[data-a="lvlHp"]'))));
  check(tag + "last step offers Save plan", await pg.evaluate(() => !!document.querySelector('[data-a="planSave"]')));
  await syn("planSave"); await pg.waitForTimeout(500);
  const after = await pg.evaluate(() => ({ screen: APP.screen, tab: APP.sheetTab, lvl: APP.char.level, swapped: !!APP._planReal, plan: !!APP.char.plan, name: APP.char.name }));
  check(tag + "Save plan returns to the planner on the real character", after.screen === "sheet" && after.tab === "planner" && !after.swapped && after.lvl === lvl0.lv, JSON.stringify(after));
  check(tag + "saved choice is stored in c.plan", await pg.evaluate(n => { const p = APP.char.plan; return !!p && !!p.levels[n] && p.levels[n].a2 === "con"; }, next), JSON.stringify(await pg.evaluate(() => APP.char.plan)));
  const row = await pg.evaluate(n => (document.querySelector('.plc-main[data-lv="' + n + '"]') || {}).textContent || "", next);
  check(tag + "card shows the choice", /Constitution/i.test(row), row.replace(/\s+/g, " ").slice(0, 120));
  check(tag + "a card chip shows planned state", await pg.evaluate(() => !!document.querySelector(".plc.part, .plc.done")));
  // cancel path restores the real character
  await pg.evaluate(n => document.querySelector('.plc-main[data-lv="' + n + '"]').click(), next); await pg.waitForTimeout(400);
  await syn("lvlCancel"); await pg.waitForTimeout(300);
  const c2 = await pg.evaluate(() => ({ screen: APP.screen, tab: APP.sheetTab, lvl: APP.char.level, swapped: !!APP._planReal }));
  check(tag + "Back from plan mode restores the real character", c2.screen === "sheet" && c2.tab === "planner" && c2.lvl === lvl0.lv && !c2.swapped, JSON.stringify(c2));
  check(tag + "cancel keeps the saved plan", await pg.evaluate(n => !!(APP.char.plan && APP.char.plan.levels[n]), next));
  // the stored copy of the real character was never replaced by the projection
  check(tag + "stored character is still level " + lvl0.lv, await pg.evaluate(id => { const r = JSON.parse(localStorage.getItem("dnd-roster-v1") || "{}"); const c = r[id] || Object.values(r)[0]; return !c || c.level === APP.char.level; }, lvl0.id));
  // real level-up still works and prefills from the plan
  if (after.plan) {
    await syn("openLevelMenu"); await pg.waitForTimeout(200);
    await pg.evaluate(() => { try { window.CR.ACTIONS.openLevelUp(); } catch (e) {} }); await pg.waitForTimeout(400);
    const lu = await pg.evaluate(() => ({ modal: APP.modal && APP.modal.type, lvl: APP.char.level, swapped: !!APP._planReal }));
    check(tag + "level-up after planning opens the planned window", lu.modal === "planned" && lu.lvl === lvl0.lv && !lu.swapped, JSON.stringify(lu));
    await syn("closeModal");
  }
  // clear level with confirm
  await syn("sheetTab", { tab: "planner" }); await pg.waitForTimeout(300);
  const hasClear = await pg.evaluate(() => !!document.querySelector('[data-a="plannerClear"]'));
  if (hasClear) {
    await pg.evaluate(() => document.querySelector('[data-a="plannerClear"]').click()); await pg.waitForTimeout(300);
    check(tag + "Clear level asks first", await pg.evaluate(() => APP.modal && APP.modal.type === "confirmAsk"));
    await pg.evaluate(() => window.CR.ACTIONS.confirmAsk ? 0 : 0);
    await pg.evaluate(() => { const b = document.querySelector('.modal [data-a="confirmAskYes"], .modal .btn.pri, .modal .btn.danger'); if (b) b.click(); }); await pg.waitForTimeout(400);
  }
  // ---- builds (phase 5)
  await syn("closeModal"); await pg.evaluate(() => { if (APP.screen === "levelup") window.CR.ACTIONS.lvlCancel(); }); await syn("sheetTab", { tab: "planner" }); await pg.waitForTimeout(300);
  await syn("plTab", { v: "builds" }); await pg.waitForTimeout(300);
  check(tag + "Builds tab is empty at first", await pg.evaluate(() => document.querySelectorAll('[data-a="buildOpen"]').length === 0));
  await syn("buildSaveOpen"); await pg.waitForTimeout(250);
  await pg.evaluate(() => { document.getElementById("f-bname").value = "Test build"; }); await syn("buildSave"); await pg.waitForTimeout(300);
  check(tag + "Save plan as build adds a card", await pg.evaluate(() => document.querySelectorAll('[data-a="buildOpen"]').length === 1 && !!localStorage.getItem("dnd-builds-v1")));
  const code = await pg.evaluate(() => { const id = APP.builds[0].id; window.CR.ACTIONS.buildExportOpen({ dataset: { id } }); return null; }); await pg.waitForTimeout(250);
  const exported = await pg.evaluate(() => (document.getElementById("b-code") || {}).value || "");
  check(tag + "export gives a CRB1 code", /^CRB1\./.test(exported));
  await syn("closeModal");
  // clear the plan, import the code, apply it
  await pg.evaluate(() => { delete APP.char.plan; window.CR.render(); });
  await syn("buildImportOpen"); await pg.waitForTimeout(250);
  await pg.evaluate(t => { document.getElementById("b-imp").value = t; }, exported); await syn("buildImportGo"); await pg.waitForTimeout(300);
  check(tag + "import adds an Imported build", await pg.evaluate(() => APP.builds.length === 2 && APP.builds[1].src === "imported"));
  await pg.evaluate(() => { window.CR.ACTIONS.buildOpen({ dataset: { id: APP.builds[1].id } }); }); await pg.waitForTimeout(300);
  check(tag + "build window lists the level and enables Apply", await pg.evaluate(() => /Level 8/.test(document.querySelector(".modal").textContent) && !document.querySelector('[data-a="buildApply"]').disabled));
  await syn("buildApply", { id: await pg.evaluate(() => APP.builds[1].id) }); await pg.waitForTimeout(300);
  check(tag + "Apply writes the plan to the character", await pg.evaluate(() => !!APP.char.plan && !!APP.char.plan.levels[8]));
  await syn("buildImportOpen"); await pg.waitForTimeout(200);
  await pg.evaluate(() => { document.getElementById("b-imp").value = "nonsense"; }); await syn("buildImportGo"); await pg.waitForTimeout(200);
  check(tag + "bad import shows an error and adds nothing", await pg.evaluate(() => APP.builds.length === 2 && !!document.querySelector(".lrwarn")));
  await syn("closeModal");
  // ---- presets, new build, edit levels (phase 6)
  await pg.evaluate(() => { localStorage.removeItem("dnd-builds-v1"); APP.builds = null; APP.library.builds = [{ id: "p-druid-alert", name: "Alert Druid", blurb: "Test preset", src: "preset", for: { class: "Druid" }, levels: { 8: { feat: "Alert" } } }, { id: "p-wiz", name: "Wizard Path", for: { class: "Wizard" }, levels: { 8: { feat: "Alert" } } }]; APP.plTab = "builds"; APP.bldTab = "mine"; window.CR.render(); });
  await syn("bldTab", { v: "browse" }); await pg.waitForTimeout(250);
  const br = await pg.evaluate(() => [...document.querySelectorAll('[data-a="buildOpen"]')].map(e => e.textContent.replace(/\s+/g, " ").trim()));
  check(tag + "Browse lists both presets, own class first", br.length === 2 && /Alert Druid/.test(br[0]) && /Preset/.test(br[0]), JSON.stringify(br));
  await pg.evaluate(() => window.CR.ACTIONS.buildOpen({ dataset: { id: "p-druid-alert" } })); await pg.waitForTimeout(250);
  check(tag + "preset window offers Save copy, not Rename or Delete", await pg.evaluate(() => !!document.querySelector('[data-a="buildKeep"]') && !document.querySelector('[data-a="buildDelAsk"]') && !document.querySelector('[data-a="buildRenameOpen"]')));
  await syn("buildKeep", { id: "p-druid-alert" }); await pg.waitForTimeout(250);
  check(tag + "Save copy adds a Mine build", await pg.evaluate(() => APP.builds.length === 1 && APP.builds[0].src === "mine" && APP.builds[0].id !== "p-druid-alert"));
  await pg.evaluate(() => window.CR.ACTIONS.buildOpen({ dataset: { id: "p-wiz" } })); await pg.waitForTimeout(250);
  check(tag + "a preset for another class cannot be applied", await pg.evaluate(() => document.querySelector('[data-a="buildApply"]').disabled));
  await syn("closeModal");
  await syn("bldTab", { v: "mine" }); await syn("buildNew"); await pg.waitForTimeout(300);
  check(tag + "New build opens the editor", await pg.evaluate(() => !!APP.plSrc && !!document.querySelector('[data-a="buildEditDone"]') && document.querySelectorAll(".plc").length === 20 - APP.char.level));
  await pg.evaluate(n => document.querySelector('.plc-main[data-lv="' + n + '"]').click(), next); await pg.waitForTimeout(400);
  await pg.evaluate(() => { const d = APP.lvl; d.asiMode = "asi"; d.asiSplit = "2"; d.a2 = "con"; d.feat = "Ability Score Improvement"; });
  for (let i = 0; i < 12; i++) { const st = await pg.evaluate(() => ({ save: !!document.querySelector('[data-a="planSave"]'), next: !!document.querySelector('[data-a="lvlNext"]:not([disabled])') })); if (st.save || !st.next) break; await syn("lvlNext"); await pg.waitForTimeout(120); }
  await syn("planSave"); await pg.waitForTimeout(400);
  const edb = await pg.evaluate(n => { const b = APP.builds.find(x => x.id === APP.plSrc); return { inBuild: !!b && !!b.levels[n] && b.levels[n].a2 === "con", charPlan: JSON.stringify(APP.char.plan || null), tab: APP.sheetTab }; }, next);
  check(tag + "Save plan in the editor writes the build, not the character", edb.inBuild && edb.tab === "planner", JSON.stringify(edb));
  await pg.screenshot({ path: "/tmp/planner-edit-" + w + ".png" });
  await syn("buildEditDone"); await pg.waitForTimeout(250);
  await syn("bldTab", { v: "browse" }); await pg.waitForTimeout(200); await pg.screenshot({ path: "/tmp/planner-browse-" + w + ".png" });
  check(tag + "Done returns to the builds list", await pg.evaluate(() => !APP.plSrc && APP.plTab === "builds" && !!localStorage.getItem("dnd-builds-v1")));
  await pg.evaluate(() => { localStorage.removeItem("dnd-builds-v1"); APP.builds = null; });
  await syn("closeModal"); await pg.evaluate(() => { if (APP.screen === "levelup") window.CR.ACTIONS.lvlCancel(); }); await syn("sheetTab", { tab: "planner" }); await pg.waitForTimeout(400);
  await pg.screenshot({ path: "/tmp/planner-" + w + ".png" });
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
console.log(fails ? "\n" + fails + " failed" : "\nplanner: all checks passed");
process.exit(fails ? 1 : 0);
