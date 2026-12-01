#!/usr/bin/env node
// tools/add-builds.mjs on a temp copy of the unlocked library. CR_LIBRARY=<unlocked library.json> node tests/addbuilds.test.mjs
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import * as B from "../js/builds.js";
const src = process.env.CR_LIBRARY || "data/library.json";
const tmp = mkdtempSync(join(tmpdir(), "cr-ab-")), lib = join(tmp, "library.json");
const base = JSON.parse(readFileSync(src, "utf8")); delete base.builds; writeFileSync(lib, JSON.stringify(base));
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log("  ok  " + n); } catch (e) { fail++; console.log("  FAIL " + n + ": " + e.message); } };
const run = (...a) => spawnSync("node", ["tools/add-builds.mjs", "--library", lib, ...a], { encoding: "utf8" });
const read = () => JSON.parse(readFileSync(lib, "utf8")).builds || [];
const ok = join(tmp, "ok.json"), bad = join(tmp, "bad.json"), cls = join(tmp, "cls.json");
writeFileSync(ok, JSON.stringify(B.file(B.clean({ name: "Alert Fighter", for: { class: "Fighter" }, levels: { 4: { feat: "Alert" }, 6: { feat: "Lucky" } } }))));
writeFileSync(bad, JSON.stringify(B.file(B.clean({ name: "Bad Feat", for: { class: "Fighter" }, levels: { 4: { feat: "No Such Feat" } } }))));
writeFileSync(cls, JSON.stringify(B.file(B.clean({ name: "Ghost", for: { class: "Nonesuch" }, levels: { 4: { feat: "Alert" } } }))));
t("adds a valid build as a preset", () => {
  const r = run(ok); if (r.status !== 0) throw new Error(r.stderr);
  const l = read(); if (l.length !== 1 || l[0].id !== "p-alert-fighter" || l[0].src !== "preset") throw new Error(JSON.stringify(l));
  if (B.presets({ builds: l }).length !== 1) throw new Error("presets() lost it");
});
t("same name replaces, not duplicates", () => { run(ok); if (read().length !== 1) throw new Error("dup"); });
t("a build the rules refuse is rejected and nothing is written", () => {
  const before = JSON.stringify(read()), r = run(bad); if (r.status === 0) throw new Error("accepted"); if (JSON.stringify(read()) !== before) throw new Error("wrote");
});
t("--force keeps only the valid steps", () => {
  const r = run("--force", bad); if (r.status !== 0) throw new Error(r.stderr); const b = read().find(x => x.id === "p-bad-feat"); if (!b || b.levels[4]) throw new Error(JSON.stringify(b));
});
t("unknown class is rejected", () => { if (run(cls).status === 0) throw new Error("accepted"); });
t("--remove deletes by name", () => { run("--remove", "Bad Feat"); if (read().some(x => x.id === "p-bad-feat")) throw new Error("still there"); });
rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
