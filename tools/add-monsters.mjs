#!/usr/bin/env node
// Fold converted stat blocks into the UNLOCKED rules file (library.monsters), then lock and commit only the .enc.json.
//   node tools/add-monsters.mjs [--library data/library.json] [--dry] <monsters.json> [...]
// Input: an array of stat blocks in the library shape. A block whose id or name is already in the library is skipped (existing entries are never replaced).
import { readFileSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2); let libPath = "data/library.json", dry = false; const files = [];
for (let i = 0; i < args.length; i++) { if (args[i] === "--library") libPath = args[++i]; else if (args[i] === "--dry") dry = true; else files.push(args[i]); }
if (!files.length) { console.error("Usage: node tools/add-monsters.mjs [--library path] [--dry] <monsters.json> ..."); process.exit(1); }
const lib = JSON.parse(readFileSync(libPath, "utf8")); lib.monsters = lib.monsters || [];
const key = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "");
const ids = new Set(lib.monsters.map(m => m.id)), names = new Set(lib.monsters.map(m => key(m.name)));
let added = 0, skipped = 0;
for (const f of files) for (const m of JSON.parse(readFileSync(f, "utf8"))) {
  if (!m || !m.name || !Array.isArray(m.abil) || m.abil.length !== 6) { console.error("bad block", m && m.name); continue; }
  if (ids.has(m.id) || names.has(key(m.name))) { skipped++; continue; }
  lib.monsters.push(m); ids.add(m.id); names.add(key(m.name)); added++;
}
console.log(`added ${added}, skipped ${skipped} already present, total ${lib.monsters.length}`);
if (!dry) writeFileSync(libPath, JSON.stringify(lib));
