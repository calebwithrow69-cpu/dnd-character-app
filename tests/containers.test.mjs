// Containers: kinds, capacity, nesting, put/take, store sanitizing. Pure Node.
import assert from "node:assert/strict";
import { kindOf, isContainer, extradim, usage, checkPut, put, take, stashOf, compFor } from "../js/containers.js";
import { unitWeight, carried } from "../js/weights.js";
import * as store from "../js/store.js";
let n = 0; const t = (name, f) => { f(); n++; };
const id = (() => { let i = 0; return () => "x" + ++i; })();
const bag = () => ({ id: "b", name: "Bag of Holding", qty: 1 });
const rope = q => ({ id: "r" + q, name: "Rope", qty: q });

t("kinds by name", () => {
  assert.equal(kindOf({ name: "Bag of Holding" }).id, "holding");
  assert.equal(kindOf({ name: "portable hole" }).id, "hole");
  assert.equal(kindOf({ name: "Handy Haversack" }).id, "haversack");
  assert.equal(kindOf({ name: "Heward's Handy Haversack" }).id, "haversack");
  assert.equal(kindOf({ name: "Efficient Quiver" }).id, "quiver");
  assert.equal(kindOf({ name: "Backpack" }), null); assert.ok(!isContainer({ name: "Bag of Tricks" }));
  assert.ok(extradim({ name: "Bag of Holding" })); assert.ok(!extradim({ name: "Efficient Quiver" }));
});
t("container weight is its own", () => {
  assert.equal(unitWeight({ name: "Bag of Holding" }), 5); assert.equal(unitWeight({ name: "Portable Hole" }), 0);
  assert.equal(unitWeight({ name: "Handy Haversack" }), 5); assert.equal(unitWeight({ name: "Efficient Quiver" }), 2);
});
t("put and take", () => {
  const b = bag(); const r = checkPut(b, rope(3), 3); assert.ok(r.ok && !r.risk && r.comp === "main");
  assert.equal(put(b, rope(3), 2, "main", id), 2);
  assert.equal(stashOf(b).length, 1); assert.equal(stashOf(b)[0].item.qty, 2); assert.notEqual(stashOf(b)[0].item.id, "r3");
  put(b, rope(1), 1, "main", id); assert.equal(stashOf(b).length, 1); assert.equal(stashOf(b)[0].item.qty, 3);
  const u = usage(b); assert.equal(u.lb, 15); assert.equal(u.comps[0].used, 15); assert.equal(u.count, 3);
  const back = take(b, stashOf(b)[0].id, 1); assert.equal(back.qty, 1); assert.equal(stashOf(b)[0].item.qty, 2);
  const rest = take(b, stashOf(b)[0].id, "all"); assert.equal(rest.qty, 2); assert.equal(stashOf(b).length, 0);
});
t("contents never count toward carried weight", () => {
  const b = bag(); put(b, rope(10), 10, "main", id);
  const c = { inventory: [b], coins: {}, abilities: { str: 10 } }; assert.equal(carried(c).total, 5);
});
t("overload and nesting are risks", () => {
  const b = bag(); const big = { id: "a", name: "Anvil", qty: 1, weight: 600, wset: true };
  assert.equal(checkPut(b, big, 1).risk, "overload"); assert.ok(checkPut(b, big, 1).ok);
  assert.equal(checkPut(b, { id: "h", name: "Portable Hole", qty: 1 }, 1).risk, "nest");
  assert.ok(!checkPut(b, b, 1).ok);
  assert.equal(checkPut({ id: "q", name: "Efficient Quiver" }, { name: "Portable Hole" }, 1).ok, false);
});
t("quiver compartments", () => {
  const q = { id: "q", name: "Efficient Quiver", qty: 1 };
  assert.equal(compFor(kindOf(q), { name: "Arrows" }), "short"); assert.equal(compFor(kindOf(q), { name: "Javelin" }), "mid");
  assert.equal(compFor(kindOf(q), { name: "Longbow" }), "long"); assert.equal(compFor(kindOf(q), { name: "Lantern" }), null);
  put(q, { id: "a", name: "Arrow", qty: 60 }, 60, "short", id);
  const r = checkPut(q, { id: "a2", name: "Arrow", qty: 1 }, 1); assert.ok(!r.ok); assert.match(r.why, /full/);
  assert.ok(usage(q).comps[0].free === 0);
});
t("haversack has three pouches", () => { assert.equal(usage({ name: "Handy Haversack" }).comps.length, 3); });
t("store sanitizes stash", () => {
  const raw = { id: "c1", name: "T", inventory: [{ id: "b", name: "Bag of Holding", qty: 1, stash: [{ id: "s1", comp: "main", item: { id: "r", name: "Rope", qty: "3" } }, { bad: 1 }, null, { item: "x" }] }, { id: "z", name: "Sack", qty: 1, stash: "oops" }] };
  const c = store.normalize ? store.normalize(raw, {}) : raw;
  const b = c.inventory.find(i => i.id === "b"); assert.equal(b.stash.length, 1); assert.equal(b.stash[0].item.qty, 3);
  assert.ok(!("stash" in c.inventory.find(i => i.id === "z")));
});
console.log(`containers: ${n} groups ok`);
