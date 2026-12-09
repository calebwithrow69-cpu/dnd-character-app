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
const FILLED = { alignment: "Neutral Good", appearance: "Moss-green cloak", backstory: "Raised by a lighthouse keeper", allies: "The Verdant Circle", phys: { age: "27", height: "5 ft 9 in", weight: "160 lb", eyes: "Green", hair: "Black", skin: "Tan" } };
// 0.1.166: phone budget 2900 -> 3100 on purpose (44px skill rows in one column, layout banner).
const BUDGET = { 390: { total: 3100, empty: 56 }, 820: { total: 2500, empty: 56 }, 1280: { total: 2000, empty: 56 } };

for (const [w, h] of [[390, 844], [820, 1100], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(s => { Object.defineProperty(navigator, "webdriver", { get: () => false }); try { if (!localStorage.getItem("dnd-roster-v1")) { localStorage.setItem("dnd-roster-v1", JSON.stringify({ gandork: JSON.parse(s) })); localStorage.setItem("dnd-storage-intro-v1", "1"); localStorage.setItem("dnd-hints-v1", "{}"); } } catch (e) {} }, seed);
  const pg = await ctx.newPage(); pg.on("pageerror", e => { fails++; console.log("page error:", String(e).slice(0, 120)); });
  await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { APP.prefs.hints = false; });
  const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  await pg.evaluate(() => (document.querySelector("#home-book") || document.querySelector("[data-a=homeContinue]")).click()); await pg.waitForTimeout(900);
  await syn("closeModal"); await syn("sheetTab", { tab: "stats" }); await syn("classicSub", { sub: "sheet" }); await pg.waitForTimeout(400);
  const tag = w + "px ";

  // 1. Empty write-in fields: one folded row each, no inputs in the page, none taller than the budget.
  await pg.evaluate(() => { const c = APP.char; c.alignment = ""; c.appearance = ""; c.backstory = ""; c.allies = ""; c.phys = {}; APP.slOpen = {}; APP.prefs.skillView = "list"; });
  await syn("skView", { v: "list" }); await syn("slPreset", { v: "printed" }); await pg.waitForTimeout(300);
  const empty = await pg.evaluate(() => ({ folds: [...document.querySelectorAll(".slfold")].map(e => Math.round(e.getBoundingClientRect().height)), inputs: document.querySelectorAll('.cl-flow [data-field], .cl-flow [data-phys]').length, overX: document.documentElement.scrollWidth > innerWidth, total: document.documentElement.scrollHeight }));
  check(tag + "three empty blocks fold to one row each", empty.folds.length === 3, JSON.stringify(empty.folds));
  check(tag + "a folded row is at most " + BUDGET[w].empty + " px", empty.folds.every(x => x <= BUDGET[w].empty));
  check(tag + "no sideways scroll", !empty.overX);
  check(tag + "page height at most " + BUDGET[w].total + " px", empty.total <= BUDGET[w].total, empty.total + " px");
  // The default layout shows every block: it may be long, but it must not scroll sideways and must carry the stat web and the layout banner.
  await pg.evaluate(() => { delete APP.prefs.sheetLayout; }); await syn("slReset"); await pg.waitForTimeout(300);
  const full = await pg.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth + 1, blocks: [...document.querySelectorAll(".cl-flow [data-block]")].map(e => e.dataset.block), banner: !!document.querySelector(".shopban[data-a=slOpen]") }));
  check(tag + "default layout: no sideways scroll", !full.x);
  check(tag + "default layout: stat web and skill roller up top, no duplicate abilities block", full.blocks.includes("statweb") && full.blocks.includes("skills") && !full.blocks.includes("abilities"), full.blocks.join(","));
  check(tag + "default layout shows every block", ["identity", "status", "statweb", "skills", "weapons", "spellcasting", "senses", "trackers", "equipped", "coins", "feats", "physical", "profs", "details", "allies"].every(b => full.blocks.includes(b) || b === "spellcasting"), full.blocks.join(","));
  check(tag + "layout editor banner at the top", full.banner);

  // Two columns on a laptop, one on a phone; the status card pins as AC and HP once it scrolls away, with no jump in page height.
  const cols = await pg.evaluate(() => { const l = [...document.querySelectorAll(".cl-col .slb")].map(e => Math.round(e.getBoundingClientRect().left)); return { n: new Set(l).size, wide: [...document.querySelectorAll(".cl-flow > .slb.wide")].length }; });
  check(tag + (w >= 900 ? "two columns" : "one column"), w >= 900 ? cols.n === 2 : cols.n === 1, JSON.stringify(cols));
  const h0 = await pg.evaluate(() => document.documentElement.scrollHeight);
  await pg.evaluate(() => window.scrollTo(0, 500)); await pg.waitForTimeout(250);
  const pin = await pg.evaluate(() => { const w = document.querySelector(".statwrap"), c = document.querySelector(".statcard"), b = document.querySelector(".sheetbar").getBoundingClientRect(); return { pinned: w.classList.contains("pinned"), h: Math.round(c.getBoundingClientRect().height), top: Math.round(c.getBoundingClientRect().top - b.bottom), doc: document.documentElement.scrollHeight, shown: [...c.querySelectorAll("button")].filter(x => x.offsetParent).map(x => x.dataset.a).sort().join() }; });
  check(tag + "status card pins as AC and HP", pin.pinned && pin.h <= 60 && pin.top >= 0 && pin.top <= 12 && pin.shown === "openAc,openHp", JSON.stringify(pin));
  check(tag + "pinning does not change page height", Math.abs(pin.doc - h0) <= 2, h0 + " -> " + pin.doc);
  await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(250);
  check(tag + "status card unpins at the top", await pg.evaluate(() => !document.querySelector(".statwrap").classList.contains("pinned")));

  // Laptop layout editor: cards for every block, drag moves a card and writes its column, arrows move the focused card.
  if (w >= 1100) {
    await syn("slOpen"); await pg.waitForTimeout(400);
    const ed = await pg.evaluate(() => ({ editor: !!document.querySelector(".modal.layed"), cards: document.querySelectorAll(".le-card").length, hid: document.querySelectorAll(".le-hid").length }));
    check(tag + "layout editor: one card per block", ed.editor && ed.cards + ed.hid === 17, JSON.stringify(ed));
    await pg.locator('.le-card[data-le-card="coins"]').dragTo(pg.locator('.le-card[data-le-card="senses"]'), { targetPosition: { x: 60, y: 4 } }); await pg.waitForTimeout(400);
    const dr = await pg.evaluate(() => { const b = APP.prefs.sheetLayout.blocks; return { before: b.findIndex(x => x.id === "coins") < b.findIndex(x => x.id === "senses"), col: (b.find(x => x.id === "coins") || {}).col === (b.find(x => x.id === "senses") || {}).col }; });
    check(tag + "layout editor: drag places a card before another, same column", dr.before && dr.col, JSON.stringify(dr));
    await pg.locator('.le-card[data-le-card="feats"]').focus(); const c0 = await pg.evaluate(() => APP.prefs.sheetLayout.blocks.find(x => x.id === "feats").col);
    await pg.keyboard.press(c0 === "l" ? "ArrowRight" : "ArrowLeft"); await pg.waitForTimeout(300);
    check(tag + "layout editor: arrow key changes column and keeps focus", await pg.evaluate(c => APP.prefs.sheetLayout.blocks.find(x => x.id === "feats").col !== c && document.activeElement.dataset.leCard === "feats", c0));
    await pg.locator('[data-a=leFull][data-id=senses]').click(); await pg.waitForTimeout(250);
    check(tag + "layout editor: Full toggle spans both columns", await pg.evaluate(() => APP.prefs.sheetLayout.blocks.find(x => x.id === "senses").full === true && !!document.querySelector('.le-page > .le-card[data-le-card="senses"]')));
    await syn("closeModal"); await syn("slReset"); await pg.waitForTimeout(300);
  }

  // 2. Opening each folded row shows the full form for that block.
  for (const id of ["physical", "details", "allies"]) await syn("slFold", { id });
  await pg.waitForTimeout(300);
  const open = await pg.evaluate(() => ({ phys: [...document.querySelectorAll("[data-phys]")].map(e => e.dataset.phys).sort(), fields: [...document.querySelectorAll("[data-field]")].map(e => e.dataset.field).sort() }));
  check(tag + "Physical traits form has six fields", open.phys.join() === "age,eyes,hair,height,skin,weight", open.phys.join());
  check(tag + "Details and Allies forms are complete", ["alignment", "allies", "appearance", "backstory"].every(f => open.fields.includes(f)), open.fields.join());

  // 3. A filled character shows every field. Force a layout with every block on, including the optional
  // abilities tiles block (not in the default since 0.2.4), so parts 3 and 4 still cover it.
  await pg.evaluate(f => { const c = APP.char; Object.assign(c, { alignment: f.alignment, appearance: f.appearance, backstory: f.backstory, allies: f.allies, phys: f.phys }); APP.slOpen = {};
    const ids = ["identity", "status", "abilities", "favorites", "physical", "allies", "statweb", "skills", "weapons", "spellcasting", "senses", "trackers", "equipped", "coins", "feats", "profs", "details"];
    APP.prefs.sheetLayout = { blocks: ids.map(id => ({ id, on: true })) }; }, FILLED);
  await syn("skView", { v: "list" }); await pg.waitForTimeout(300);
  const seen = await pg.evaluate(() => {
    const c = APP.char, page = document.querySelector(".cl-flow"), txt = page.innerText.toLowerCase(), val = [...page.querySelectorAll("input,textarea")].map(e => e.value.toLowerCase()).join("|");
    const has = s => txt.includes(String(s).toLowerCase()) || val.includes(String(s).toLowerCase());
    const miss = [];
    [c.class, c.subclass, c.species, c.background, c.size || "Medium", "Heroic Inspiration", "Hit dice", "Passive Perception", "Passive Investigation", "Passive Insight", "Senses", "Resistances", "Immunities", "Equipment training"].forEach(s => { if (s && !has(s)) miss.push(s); });
    ["Acrobatics", "Animal Handling", "Arcana", "Athletics", "Deception", "History", "Insight", "Intimidation", "Investigation", "Medicine", "Nature", "Perception", "Performance", "Persuasion", "Religion", "Sleight of Hand", "Stealth", "Survival"].forEach(s => { if (!has(s)) miss.push("skill " + s); });
    ["str", "dex", "con", "int", "wis", "cha"].forEach(a => { if (!page.querySelector(`[data-a=rollAbility][data-ab=${a}]`)) miss.push("ability " + a); if (!page.querySelector(`[data-a=rollSave][data-ab=${a}]`)) miss.push("save " + a); });
    ["alignment", "appearance", "backstory", "allies"].forEach(k => { if (!has(c[k])) miss.push(k); });
    Object.values(c.phys).forEach(v => { if (!has(v)) miss.push("phys " + v); });
    return { miss, skills: page.querySelectorAll(".skl .skr").length, tiles: page.querySelectorAll(".abt").length, folds: page.querySelectorAll(".slfold").length };
  });
  check(tag + "every field is on the page", seen.miss.length === 0, seen.miss.join(", "));
  check(tag + "18 skills and 6 ability tiles", seen.skills === 18 && seen.tiles === 6, seen.skills + " / " + seen.tiles);
  check(tag + "filled blocks are not folded", seen.folds === 0);

  // 4. Toggles keep everything: By ability shows six cards with the same 18 skills; Proficient only filters.
  await syn("skView", { v: "ability" }); await pg.waitForTimeout(300);
  const grouped = await pg.evaluate(() => ({ cards: document.querySelectorAll(".skc").length, rows: document.querySelectorAll(".skc .sk-rows .skr").length }));
  check(tag + "By ability view: 6 cards, 18 skills", grouped.cards === 6 && grouped.rows === 18, JSON.stringify(grouped));
  await syn("skView", { v: "list" }); await syn("stFilter", { k: "Proficient" }); await pg.waitForTimeout(300);
  const prof = await pg.evaluate(() => ({ n: document.querySelectorAll(".skl .skr").length, all: [...document.querySelectorAll(".skl .skr")].every(e => e.classList.contains("pr") || e.classList.contains("ex")) }));
  check(tag + "Proficient only lists only trained skills", prof.n > 0 && prof.n < 18 && prof.all, String(prof.n));
  await ctx.close();
}
await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
console.log(fails ? "\n" + fails + " failed" : "\nsheet page: all checks passed");
process.exit(fails ? 1 : 0);
