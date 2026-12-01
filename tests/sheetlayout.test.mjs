import assert from "node:assert/strict";
import { layoutOf, presetBlocks, moveBlock, toggleBlock, BLOCKS, plan, freeze, moveTo, setFull, nudge, fullOf, hideBlock } from "../js/sheetlayout.js";
let n = 0; const t = (m, f) => { f(); n++; };
t("default is everything", () => { const l = layoutOf({}); assert.equal(l.preset, "full"); assert.equal(l.custom, false); assert.equal(l.blocks.length, BLOCKS.length); });
t("bad data falls back", () => { const l = layoutOf({ sheetLayout: { preset: "x", blocks: [{ id: "zzz", on: true }, { id: "status", on: false }] } }); assert.ok(l.blocks.some(b => b.on)); assert.equal(new Set(l.blocks.map(b => b.id)).size, BLOCKS.length); });
t("dupes removed, missing appended off", () => { const l = layoutOf({ sheetLayout: { preset: "printed", blocks: [{ id: "senses", on: true }, { id: "senses", on: false }] } }); assert.equal(l.blocks.filter(b => b.id === "senses").length, 1); assert.equal(l.blocks.length, BLOCKS.length); });
t("move and toggle", () => { const l = layoutOf({}); const m = moveBlock(l, "status", -1); assert.equal(m[0].id, "status"); assert.equal(moveBlock(l, "identity", -1)[0].id, "identity"); });
t("last block cannot be hidden", () => { let l = { blocks: [{ id: "identity", on: true }, { id: "status", on: false }] }; assert.equal(toggleBlock(l, "identity"), null); assert.ok(toggleBlock(l, "status")); });
t("custom flag", () => { const b = presetBlocks("combat"); assert.equal(layoutOf({ sheetLayout: { preset: "combat", blocks: b } }).custom, false); b.reverse(); assert.equal(layoutOf({ sheetLayout: { preset: "combat", blocks: b } }).custom, true); });
const mk = (spec) => spec.split(" ").map(x => { const [id0, f] = x.split(":"), id = id0.replace(/^-/, ""); return { id, on: !x.startsWith("-"), ...(f === "l" || f === "r" ? { col: f } : {}), ...(f === "F" ? { full: true } : f === "H" ? { full: false } : {}) }; });
const ids = r => r.full ? "F:" + r.full.id : "L[" + r.l.map(b => b.id) + "] R[" + r.r.map(b => b.id) + "]";
t("old layouts: wide blocks span, the rest balance, order kept", () => {
  const rows = plan(layoutOf({}).blocks);
  assert.equal(rows[0].full.id, "identity"); assert.equal(rows[1].full.id, "status");
  const seen = rows.flatMap(r => r.full ? [r.full.o] : [...r.l, ...r.r].map(b => b.o));
  assert.equal(new Set(seen).size, seen.length, "every shown block appears once");
  rows.filter(r => !r.full).forEach(r => { assert.deepEqual(r.l.map(b => b.o), [...r.l.map(b => b.o)].sort((a, b) => a - b)); });
});
t("explicit columns and full override", () => {
  const rows = plan(mk("status:F senses:r coins:l trackers:l feats:H identity:H"));
  assert.equal(ids(rows[0]), "F:status");
  assert.deepEqual(rows[1].l.map(b => b.id).slice(0, 2), ["coins", "trackers"]);
  assert.ok(rows[1].r.some(b => b.id === "senses"));
  assert.equal(fullOf({ id: "identity", full: false }), false); assert.equal(fullOf({ id: "identity" }), true);
});
t("hidden blocks are not planned; phone order is array order", () => {
  const rows = plan(mk("-status coins:r senses:l"));
  const order = rows.flatMap(r => r.full ? [r.full] : [...r.l, ...r.r]).sort((a, b) => a.o - b.o).map(b => b.id);
  assert.deepEqual(order, ["coins", "senses"]);
});
t("moveTo changes column and place, freezes the rest", () => {
  const b = layoutOf({ sheetLayout: { preset: "full", blocks: presetBlocks("full") } }).blocks;
  const before = plan(b), colOf = (rows, id) => rows.flatMap(r => r.full ? [] : [...r.l.map(x => [x.id, "l"]), ...r.r.map(x => [x.id, "r"])]).find(x => x[0] === id)[1];
  const m = moveTo(b, "coins", { before: "senses", col: colOf(before, "senses") === "l" ? "r" : "l" });
  assert.equal(m.length, b.length);
  assert.ok(m.findIndex(x => x.id === "coins") < m.findIndex(x => x.id === "senses"));
  assert.equal(m.find(x => x.id === "coins").col, colOf(before, "senses") === "l" ? "r" : "l");
  const after = plan(m);
  ["weapons", "trackers", "feats"].forEach(id => assert.equal(colOf(after, id), colOf(before, id), id + " stayed where it was"));
});
t("moveTo shows a hidden block and can pin it half", () => {
  const b = mk("status -coins senses:l");
  const m = moveTo(b, "coins", { after: "senses", col: "r", full: false });
  assert.equal(m.find(x => x.id === "coins").on, true); assert.equal(m.find(x => x.id === "coins").full, false);
  assert.equal(m.map(x => x.id).join(), "status,senses,coins");
});
t("setFull and hideBlock", () => {
  const b = mk("status senses:l coins:r");
  assert.equal(setFull(b, "senses", true).find(x => x.id === "senses").full, true);
  assert.equal(hideBlock(mk("status"), "status"), null);
  assert.equal(hideBlock(b, "coins").find(x => x.id === "coins").on, false);
});
t("nudge: columns by arrows, up and down skip the other column", () => {
  const b = mk("status:F senses:l coins:r trackers:l feats:r");
  assert.equal(nudge(b, "senses", "right").find(x => x.id === "senses").col, "r");
  assert.equal(nudge(b, "coins", "left").find(x => x.id === "coins").col, "l");
  assert.equal(nudge(b, "senses", "left").find(x => x.id === "senses").col, "l");
  assert.deepEqual(nudge(b, "trackers", "up").map(x => x.id).slice(0, 4), ["status", "trackers", "senses", "coins"]);
  assert.deepEqual(nudge(b, "senses", "down").map(x => x.id).slice(0, 4), ["status", "coins", "trackers", "senses"]);
  assert.deepEqual(nudge(b, "senses", "up").map(x => x.id).slice(0, 3), ["senses", "status", "coins"]);
  assert.equal(nudge(b, "status", "left").find(x => x.id === "status").col, undefined, "a full block ignores left and right");
});
t("saved col and full survive layoutOf; junk is dropped", () => {
  const l = layoutOf({ sheetLayout: { preset: "full", blocks: [{ id: "status", on: true, col: "r", full: false }, { id: "coins", on: true, col: "x", full: "yes" }] } });
  assert.equal(l.blocks[0].col, "r"); assert.equal(l.blocks[0].full, false);
  assert.equal(l.blocks[1].col, undefined); assert.equal(l.blocks[1].full, undefined); assert.equal(l.custom, true);
});
console.log("sheetlayout: " + n + " checks passed");
