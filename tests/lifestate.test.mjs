import assert from "assert";
import { die, sign, undoDeath, revive, settle, hitWhileDown, splitLife, ripName, causeOf, canDo, isDead } from "../js/lifestate.js";
const mk = (o = {}) => ({ name: "Brammick", hp: { cur: 0, max: 30, temp: 0 }, deathSaves: { success: 1, fail: 2 }, active: [{ n: 1 }], concentration: "Bless", ...o });
// die: real transition
let c = die(mk(), { cause: "Ogre club", words: "Tell Mara", now: Date.UTC(2026, 10, 5) });
assert(isDead(c) && c.dead.at === "2026-11-05" && c.dead.cause === "Ogre club");
assert.equal(c.deathSaves.fail, 3); assert.equal(c.hp.cur, 0); assert.deepEqual(c.active, []); assert.equal(c.concentration, null);
assert.equal(c.deathLog.length, 1);
die(c, { cause: "other" }); assert.equal(c.deathLog.length, 1); assert.equal(c.dead.cause, "Ogre club"); // idempotent
// certificate edit follows into the log
sign(c, "Ogre", "Goodbye"); assert.equal(c.deathLog[0].cause, "Ogre"); assert.equal(c.dead.words, "Goodbye");
// not dead
let n = die(mk()); undoDeath(n); assert(!isDead(n) && n.deathSaves.fail === 2 && n.deathLog.length === 0);
// revive keeps history
revive(c, { now: Date.UTC(2026, 10, 9) });
assert(!isDead(c) && c.hp.cur === 1 && c.deathSaves.fail === 0 && c.deathLog[0].revived === "2026-11-09");
// die again after revive: two entries
die(c, { cause: "Dragon", now: Date.UTC(2026, 10, 20) }); assert.equal(c.deathLog.length, 2); assert.equal(c.deathLog[1].revived, "");
// log capped
let m = mk(); for (let i = 0; i < 30; i++) { die(m, { cause: "x" + i }); revive(m); } assert(m.deathLog.length <= 20);
// settle repairs limbo (3 fails, no certificate)
let l = settle(mk({ deathSaves: { success: 0, fail: 3 } })); assert(isDead(l) && l.deathLog.length === 1);
let ok = settle(mk({ deathSaves: { success: 0, fail: 2 } })); assert(!isDead(ok));
// hit while down
let h = mk({ deathSaves: { success: 3, fail: 0 } }); assert.equal(hitWhileDown(h, 4), false); assert.deepEqual(h.deathSaves, { success: 0, fail: 1 }); // stable is no longer stable
assert.equal(hitWhileDown(h, 4, { crit: true }), true);
let big = mk({ deathSaves: { success: 2, fail: 0 } }); assert.equal(hitWhileDown(big, 30), true);
// lists and labels
const s = splitLife([mk({ name: "A" }), die(mk({ name: "B" }), { now: Date.UTC(2026, 0, 1) }), die(mk({ name: "C" }), { now: Date.UTC(2026, 5, 1) })]);
assert.deepEqual(s.living.map(x => x.name), ["A"]); assert.deepEqual(s.dead.map(x => x.name), ["C", "B"]); assert(s.hasDead);
assert.equal(ripName({ name: "Brammick" }), "RIP Brammick"); assert.equal(causeOf(die(mk())), "Cause unknown");
// rules table
assert(canDo(mk(), "edit") && !canDo(die(mk()), "edit") && canDo(die(mk()), "pdf") && canDo(die(mk()), "delete") && canDo(die(mk()), "revive") && !canDo(mk(), "revive"));
console.log("lifestate ok");
