// The DM Table's data: a save from before it loads whole, campaign setup rules, dungeon turns and long rest. ASCII only.
import assert from "node:assert/strict";
import * as dm from "../js/dmmode.js";
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };
const store = (o = {}) => ({ getItem: k => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } });
const card = (name, hp = 30) => dm.sanitizeCard({ name, cls: "Fighter", level: 3, hp, cur: hp, ac: 15 });
const table = (...names) => { const d = dm.load(store()); names.forEach(x => { const c = card(x); d.party[c.id] = c; }); return d; };

t("a save from before the Table keeps everything and gets default rules", () => {
  const c = card("Aria", 28); c.cur = 11; c.conds = ["Prone"]; c.xp = 900;
  const cb = dm.newCombat(); cb.rows.push(dm.makeRow({ name: "Orc", hp: 15 })); cb.round = 3; cb.started = true;
  const old = { party: { [c.id]: c }, combat: cb, opts: { xpMode: "fast", pcInit: true }, creatures: [], fights: [] };
  const s = store({ [dm.KEY]: JSON.stringify(old) }), d = dm.load(s);
  assert.equal(d.party[c.id].cur, 11); assert.deepEqual(d.party[c.id].conds, ["Prone"]); assert.equal(d.party[c.id].xp, 900);
  assert.equal(d.combat.round, 3); assert.equal(d.combat.rows.length, 1); assert.equal(d.opts.xpMode, "fast"); assert.equal(d.opts.pcInit, true);
  assert.deepEqual(d.rules, dm.cleanRules()); assert.deepEqual(d.away, []); assert.equal(d.walk.at, ""); assert.equal(dm.milestone(d), false);
});
t("campaign setup survives a save, line breaks included", () => {
  const s = store(), d = table("Aria");
  d.rules = dm.cleanRules({ lvl: "milestone", explore: "roll", mHp: "max", crit: "max", mInit: "group", dmTurn: true, dmName: "Cave", notes: "One.\nTwo." });
  d.away = [Object.keys(d.party)[0]]; dm.save(d, s);
  const e = dm.load(s);
  assert.deepEqual(e.rules, d.rules); assert.equal(e.rules.notes, "One.\nTwo."); assert.deepEqual(e.away, d.away);
  assert.equal(dm.cleanRules({ lvl: "nope", mHp: 7 }).lvl, "xp"); assert.equal(dm.cleanRules({ mHp: 7 }).mHp, "avg");
});
t("dungeon turns go round the table, DM seat and absences included", () => {
  const d = table("Aria", "Bram", "Cael"), ids = dm.walkList(d);
  assert.equal(ids.length, 3);
  dm.walkNext(d); assert.equal(d.walk.at, ids[0]); assert.equal(d.walk.n, 1);
  dm.walkNext(d); dm.walkNext(d); dm.walkNext(d); assert.equal(d.walk.at, ids[0]); assert.equal(d.walk.n, 2);
  d.rules.dmTurn = true; assert.equal(dm.walkList(d).at(-1), dm.DM_SEAT);
  d.away.push(ids[1]); assert.ok(!dm.walkList(d).includes(ids[1]));
  d.away = []; dm.walkMove(d, ids[0], 1); assert.equal(dm.walkList(d)[1], ids[0]);
});
t("long rest restores the living who are here", () => {
  const d = table("Aria", "Bram"), [a, b] = Object.values(d.party);
  a.cur = 3; a.temp = 5; a.exh = 2; b.cur = 4; d.away.push(b.id);
  dm.longRest(d);
  assert.equal(a.cur, a.hp); assert.equal(a.temp, 0); assert.equal(a.exh, 1); assert.equal(b.cur, 4);
});
t("a player outside a fight is edited through a row and written back", () => {
  const d = table("Aria"), c = Object.values(d.party)[0], r = dm.cardRow(d, c);
  assert.equal(r.id, c.id); dm.damage(r, 7); r.conds.push({ n: "Poisoned" }); dm.writeCard(d, r);
  assert.equal(c.cur, c.hp - 7); assert.deepEqual(c.conds, ["Poisoned"]);
});
console.log("dmtable: " + n + " checks passed");
