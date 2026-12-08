import assert from "node:assert/strict";
import * as U from "../js/unlocks.js";
import { BADGES } from "../js/milestones.js";
import { cleanSettings, SECTION_KEYS } from "../js/prefsdata.js";
const t = (n, f) => { f(); console.log("ok  ", n); };
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };

t("22 levels match the badges and every level has an unlock", () => {
  assert.equal(BADGES.length, 22);
  for (let lv = 1; lv <= 22; lv++) assert.ok(U.gainedAt(lv).length >= 1, "level " + lv + " is empty");
});
t("no unlock above level 22, ids unique per kind", () => {
  const seen = new Set();
  for (const u of U.UNLOCKS) { assert.ok(u.lv >= 1 && u.lv <= 22); const k = u.kind + ":" + u.id; assert.ok(!seen.has(k), k); seen.add(k); }
});
t("front loaded: at least half the unlocks sit in levels 1-8, none above 2 per kind per level", () => {
  assert.ok(U.UNLOCKS.filter(u => u.lv <= 8).length >= U.UNLOCKS.length / 2);
  for (const [k] of U.KINDS) for (let lv = 1; lv <= 22; lv++) assert.ok(U.UNLOCKS.filter(u => u.kind === k && u.lv === lv).length <= 2);
});
t("every unlock id is accepted by the settings file reader", () => {
  const key = { accent: "accent", font: "font", skin: "skin", bg: "bg", other: "frame" };
  for (const u of U.UNLOCKS) { const out = cleanSettings({ kind: "settings", prefs: { [key[u.kind]]: u.id } }); assert.equal(out[key[u.kind]], u.id, u.id); }
  assert.deepEqual(SECTION_KEYS.custom, ["accent", "font", "skin", "bg", "frame", "stcompact"]);
});
t("locked values fall back, open and free ones stay", () => {
  assert.equal(U.safe("accent", "jade", 3, "blue"), "blue");
  assert.equal(U.safe("accent", "jade", 6, "blue"), "jade");
  assert.equal(U.safe("accent", "teal", 0, "blue"), "teal");
  assert.equal(U.safe("accent", "silver", 0, "blue"), "silver");
  assert.equal(U.safe("font", "plain", 0, "tome"), "plain");
  assert.equal(U.safe("skin", "obsidian", 14, "none"), "none");
  assert.equal(U.safe("skin", "nonsense", 22, "none"), "none");
});
t("nextUnlock and ownedCount", () => {
  assert.equal(U.nextUnlock(0).lv, 1);
  assert.equal(U.nextUnlock(21).lv, 22);
  assert.equal(U.nextUnlock(22), null);
  assert.equal(U.ownedCount(22), U.UNLOCKS.length);
});
t("stored level only goes up and is clamped", () => {
  const s = mem();
  assert.equal(U.noteLevel(s), 0);
  assert.equal(U.noteLevelSet(s, 5), true);
  assert.equal(U.noteLevelSet(s, 3), false);
  assert.equal(U.noteLevel(s), 5);
  U.noteLevelSet(s, 99); assert.equal(U.noteLevel(s), 22);
  s.setItem(U.KEY, "garbage"); assert.equal(U.noteLevel(s), 0);
});
t("accessibility options stay free", () => {
  for (const [kind, id] of [["font", "plain"], ["font", "tome"]]) assert.ok(U.isFree(kind, id));
});
