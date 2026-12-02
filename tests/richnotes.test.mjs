#!/usr/bin/env node
// Rich notes: sanitizer, toolbar commands, checklist toggle, save/reopen, legacy markdown notes, level points. CR_LIBRARY=<unlocked library.json> node tests/richnotes.test.mjs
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript(s => { Object.defineProperty(navigator, "webdriver", { get: () => false }); try { if (!localStorage.getItem("dnd-roster-v1")) localStorage.setItem("dnd-roster-v1", JSON.stringify({ gandork: JSON.parse(s) })); } catch (e) {} }, seed);
const pg = await ctx.newPage(); pg.on("pageerror", e => { console.log("page error:", String(e).slice(0, 200)); bad++; });
await pg.goto(URL_ + "index.html"); await pg.waitForTimeout(1500);
await pg.evaluate(() => { APP.prefs.hints = false; });
const syn = (a, d = {}) => pg.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
const r = await pg.evaluate(async () => {
  const R = await import("/js/richdoc.js"), o = {};
  o.xss = R.sanitize('<p onclick="x()">a<script>1</script><img src=x onerror=1><a href="javascript:1">l</a></p>');
  o.md = R.toMarkdown(R.sanitize("<h1>T</h1><p><strong>b</strong> and <em>i</em></p><ul class='cl'><li data-c='1'>done</li></ul>"));
  o.len = R.plainLen("<p>abc</p><p>de</p>");
  return o;
});
ok(!/script|onclick|onerror|javascript/.test(r.xss), "sanitize strips scripts and handlers");
ok(r.md.includes("# T") && r.md.includes("**b**") && r.md.includes("- [x] done"), "markdown projection");
ok(r.len === 6, "plain length " + r.len);
await pg.evaluate(() => { APP.modal = null; document.querySelector("#modal-root").innerHTML = ""; });
await syn("goNotes"); await pg.waitForTimeout(800);
await syn("nbNew"); await pg.waitForTimeout(300);
ok(await pg.evaluate(() => !!document.querySelector("#nb-doc[contenteditable]") && !!document.querySelector(".nb-rtb")), "editor page and toolbar render");
await pg.fill('[data-nb="title"]', "Rich one");
await pg.click("#nb-doc"); await pg.keyboard.type("Hello world");
await pg.keyboard.press("Control+A");
await pg.click('.nb-rtb [data-c="bold"]');
ok(await pg.evaluate(() => /<(strong|b)\b|font-weight/.test(document.getElementById("nb-doc").innerHTML)), "bold applies");
await pg.keyboard.press("End"); await pg.keyboard.press("Enter"); await pg.keyboard.type("task one");
await pg.click('.nb-rtb [data-c="check"]');
ok(await pg.evaluate(() => !!document.querySelector("#nb-doc ul.cl > li")), "checklist created");
await pg.selectOption('.nb-rtb select[data-c="style"]', "h2").catch(() => {});
ok(await pg.evaluate(() => /Characters|characters/.test(document.getElementById("nb-foot").textContent)), "footer counts live");
await syn("nbSaveNote"); await pg.waitForTimeout(2200);
const saved = await pg.evaluate(() => { const n = APP.nb.data.notes.find(x => x.title === "Rich one") || {}; return { dbg: APP.nb.data.notes.length + "/" + !!APP.nb.edit + "/" + (APP.modal && APP.modal.type), html: n.html, body: n.body, n: n.n }; });
ok(saved.html && !/<script/.test(saved.html), "html saved " + saved.dbg);
ok(/Hello world/.test(saved.body) && saved.n >= 15, "body projection and point count (" + saved.n + ")");
ok(await pg.evaluate(() => !!document.querySelector("#nb-md ul.cl")), "read view shows checklist");
await pg.click("#nb-md ul.cl > li", { position: { x: 8, y: 8 } });
await pg.waitForTimeout(200);
ok(await pg.evaluate(() => APP.nb.data.notes.find(x => x.title === "Rich one").html.includes('data-c="1"')), "checklist toggles in read view and saves");
// legacy markdown note
await pg.evaluate(() => { const n = APP.nb.data.notes.find(x => x.title === "Rich one"); APP.nb.data.notes.push({ ...n, id: "legacy1", title: "Old", body: "# Head\n\n**bold** text\n\n- [ ] one\n- [x] two", html: "", n: 0 }); APP.nb.sel = "legacy1"; window.CR.render(); });
await pg.waitForTimeout(300);
await syn("nbEditStart"); await pg.waitForTimeout(300);
const leg = await pg.evaluate(() => document.getElementById("nb-doc").innerHTML);
ok(/<h1>Head<\/h1>/.test(leg) && /<strong>bold<\/strong>/.test(leg) && /ul class="cl"/.test(leg), "legacy markdown opens as rich text");
await syn("nbDiscard"); await pg.waitForTimeout(200);
ok(await pg.evaluate(() => !APP.nb.edit || !!APP.modal), "untouched edit closes or asks");
await pg.screenshot({ path: "/tmp/richnotes.png" });
await ctx.close(); await browser.close(); server.close(); rmSync(tmp, { recursive: true, force: true });
if (bad) process.exitCode = 1;
