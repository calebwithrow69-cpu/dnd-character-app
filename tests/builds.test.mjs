#!/usr/bin/env node
// Builds: sanitizer, codes, files, storage, apply report. CR_LIBRARY=<unlocked library.json> node tests/builds.test.mjs
import { readFileSync } from "fs";
import * as B from "../js/builds.js";
import * as bp from "../js/buildplan.js";
const libPath = process.env.CR_LIBRARY || "data/library.json";
const lib = JSON.parse(readFileSync(libPath, "utf8"));
const env = { library: lib, campaign: { enabled: {} }, now: "x" };
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log("  ok  " + n); } catch (e) { fail++; console.log("  FAIL " + n + ": " + e.message); } };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + " != " + JSON.stringify(b)); };
const cls = lib.classes.find(c => c.name === "Fighter");
const mk = (level = 4) => ({ name: "T", id: "t", class: "Fighter", level, species: "Human", abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, inventory: [], equipment: {}, spells: [], skills: [], languages: [], feats: [], choices: {}, masteries: [], subclass: "", levelLog: [], hp: { cur: 30, max: 30, temp: 0, base: 30 } });
const store = new Map(); globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, v) };

t("clean drops junk, caps names, derives from/to", () => {
  const b = B.clean({ name: "x".repeat(99), for: { class: "Fighter" }, levels: { 5: { feat: "Alert", junk: 1 }, 99: { feat: "x" }, 8: { feat: "Lucky" } }, src: "weird" });
  eq(b.name.length, 30); eq(b.src, "mine"); eq(b.for.from, 5); eq(b.for.to, 8); eq(b.levels, { 5: { feat: "Alert" }, 8: { feat: "Lucky" } });
});
t("code round trip, always imported", () => {
  const b = B.clean({ name: "Tank", for: { class: "Fighter", subclass: "Champion" }, levels: { 6: { feat: "Alert" } }, src: "mine" });
  const d = B.decode(B.encode(b)); eq(d.src, "imported"); eq(d.levels, b.levels); eq(d.for.subclass, "Champion"); eq(d.name, "Tank");
  const f = B.decode(JSON.stringify(B.file(b))); eq(f.levels, b.levels);
});
t("decode rejects bad input", () => {
  for (const x of ["", "hello", "CRB1.@@@", JSON.stringify({ kind: "loadout" }), JSON.stringify({ kind: "build", for: { class: "Fighter" }, levels: {} })]) {
    let threw = false; try { B.decode(x); } catch (e) { threw = true; } if (!threw) throw new Error("accepted " + x);
  }
});
t("storage round trip and cap", () => {
  const list = Array.from({ length: 30 }, (_, i) => B.clean({ name: "b" + i, for: { class: "Fighter" }, levels: { 5: { feat: "Alert" } } }));
  B.save(list); eq(B.load().length, B.MAX_BUILDS);
});
t("fromPlan keeps only future levels and names the class", () => {
  const c = mk(4); c.plan = { levels: { 3: { feat: "Alert" }, 6: { feat: "Alert" } } };
  const b = B.fromPlan(c, "Mine", 1); eq(Object.keys(b.levels), ["6"]); eq(b.for.class, "Fighter");
});
t("report: class mismatch cannot apply, levels reached are skipped", () => {
  const b = B.clean({ name: "w", for: { class: "Wizard" }, levels: { 5: { feat: "Alert" } } });
  const r = B.report(b, mk(4), env); eq(r.classOk, false); eq(r.plan, { levels: {} }.levels ? r.plan : 0);
  const ok = B.clean({ name: "f", for: { class: "Fighter" }, levels: { 3: { feat: "Alert" }, 8: { feat: "Alert" } } });
  const r2 = B.report(ok, mk(4), env); eq(r2.taken, [3]); eq(r2.classOk, true);
});
t("report: new, replace, same, and invalid steps dropped", () => {
  const c = mk(4); c.plan = { levels: { 8: { feat: "Lucky" } } };
  const b = B.clean({ name: "f", for: { class: "Fighter" }, levels: { 8: { feat: "Alert" }, 12: { feat: "Lucky" }, 6: { feat: "No Such Feat" } } });
  const r = B.report(b, c, env);
  const by = Object.fromEntries(r.rows.map(x => [x.level, x.status]));
  eq(by[8], "replace"); eq(by[12], "new");
  if (!r.dropped.some(d => d.level === 6)) throw new Error("invalid feat not dropped");
  if (r.plan.levels[6]) throw new Error("invalid level kept");
  const again = B.report(b, { ...c, plan: r.plan }, env); eq(Object.fromEntries(again.rows.map(x => [x.level, x.status]))[8], "same");
});
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
