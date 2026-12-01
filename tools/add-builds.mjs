#!/usr/bin/env node
// Fold exported builds into the UNLOCKED rules file as presets (library.builds), then lock and commit only the .enc.json.
//   node tools/add-builds.mjs [--library data/library.json] [--force] [--remove "Name"] <export.json> [...]
// Input: a build file ({kind:"build"}), {kind:"builds", list:[...]}, or an array of builds. Same id (p-<name>) replaces.
// Every build is checked against a fresh level-1 character of its class; builds with steps the rules refuse are rejected (--force keeps the valid steps).
import { readFileSync, writeFileSync } from "node:fs";
import { clean, slug } from "../js/builds.js";
import { keepValid } from "../js/buildplan.js";

const args = process.argv.slice(2); let libPath = "data/library.json", force = false; const files = [], remove = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--library") libPath = args[++i]; else if (args[i] === "--force") force = true; else if (args[i] === "--remove") remove.push(args[++i]); else files.push(args[i]);
}
if (!files.length && !remove.length) { console.error("Usage: node tools/add-builds.mjs [--library path] [--force] [--remove Name] <export.json> ..."); process.exit(1); }
const lib = JSON.parse(readFileSync(libPath, "utf8"));
const MAX = 60;
let list = Array.isArray(lib.builds) ? lib.builds.slice() : [];
const fresh = cls => ({ name: "T", id: "t", class: cls, level: 1, species: "Human", abilities: { str: 15, dex: 14, con: 14, int: 12, wis: 10, cha: 8 }, inventory: [], equipment: {}, spells: [], skills: [], languages: [], feats: [], choices: {}, masteries: [], subclass: "", levelLog: [], hp: { cur: 10, max: 10, temp: 0, base: 10 } });
const env = { library: lib, campaign: { enabled: {} }, now: "x" };
let bad = 0;
for (const n of remove) { const id = "p-" + slug(n), before = list.length; list = list.filter(b => b.id !== id); console.log(list.length < before ? `removed ${n}` : `not found: ${n}`); }
for (const f of files) {
  const data = JSON.parse(readFileSync(f, "utf8"));
  const items = Array.isArray(data) ? data : data && data.kind === "builds" ? data.list : [data];
  for (const x of items) {
    if (!x || x.kind !== "build" && !x.levels) { console.error(`${f}: not a build`); bad++; continue; }
    const b = clean({ ...x, id: "p-" + slug(x.name), src: "preset" });
    if (!lib.classes.some(c => c.name === b.for.class)) { console.error(`${b.name}: class "${b.for.class}" is not in the rules`); bad++; continue; }
    const kv = keepValid({ levels: b.levels }, fresh(b.for.class), env);
    if (kv.dropped.length) {
      console.error(`${b.name}: ${kv.dropped.length} step(s) the rules refuse:`); kv.dropped.forEach(d => console.error(`  level ${d.level} ${d.step}: ${d.why}`));
      if (!force) { bad++; continue; }
    }
    const out = clean({ ...b, levels: force ? kv.plan.levels : b.levels, id: b.id, src: "preset" });
    delete out.created; delete out.updated;
    const i = list.findIndex(y => y.id === out.id); if (i >= 0) list[i] = out; else list.push(out);
    console.log(`${i >= 0 ? "updated" : "added"} ${out.name} (${out.for.class}, levels ${out.for.from}-${out.for.to})`);
  }
}
if (list.length > MAX) { console.error(`${list.length} presets; max ${MAX}`); process.exit(1); }
if (bad) { console.error(`${bad} build(s) rejected; nothing written`); process.exit(1); }
lib.builds = list; writeFileSync(libPath, JSON.stringify(lib));
console.log(`library.builds: ${list.length}. Now lock (tools/crypt.mjs lock) and commit only data/library.enc.json.`);
