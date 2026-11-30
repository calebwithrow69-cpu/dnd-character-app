// Loadout data: ownership, codes, sanitising, kit slot guess. Pure Node.
import { clean, gearOf, ownership, encodeLoadout, decodeLoadouts, autoSlots } from "../js/loadouts.js";
let n = 0; const ok = (c, m) => { n++; if (!c) { console.error("FAIL", m); process.exit(1); } };
const l = { name: "T", names: { main: "Longsword", armor: "Chain Mail" }, items: [{ name: "longsword", qty: 1 }, { name: "Arrows", qty: 20 }] };
ok(gearOf(l).length === 3, "same name in names and items counts once");
const c = { inventory: [{ name: "Longsword", qty: 1 }, { name: "Arrows", qty: 5 }] };
const o = ownership(c, l, nm => ({ "Chain Mail": 7500, Arrows: 5 })[nm] ?? null);
ok(o.ownedCount === 1 && o.total === 3 && o.lackCp === 7575, "ownership counts and cost");
ok(o.rows.find(r => r.name === "Arrows").lack === 15, "partial quantity");
ok(ownership(c, { name: "x", items: [{ name: "Unobtainium", qty: 1 }] }, () => null).buyable.length === 0, "unsold item is not buyable");
const back = decodeLoadouts(encodeLoadout({ ...l, name: "Tést" }));
ok(back[0].name === "Tést" && back[0].src === "imported" && back[0].items.length === 2, "code round trip, marked imported");
for (const bad of ["", "xx", "CRL1.@@@", '{"kind":"loadout"}']) { let threw = false; try { decodeLoadouts(bad); } catch (e) { threw = true; } ok(threw, "rejects " + bad); }
ok(!("../x" in clean({ names: { "../x": "a", main: "b" } }).names), "bad slot key dropped");
ok(clean({ items: Array.from({ length: 80 }, (_, i) => ({ name: "i" + i, qty: 500 })) }).items.length === 40, "item cap");
ok(clean({ items: [{ name: "a", qty: 500 }] }).items[0].qty === 99, "qty cap");
ok(clean({ from: "kit:../../x" }).from === undefined, "bad kit id dropped");
const s = autoSlots(["Chain Mail", "Shield", "Longsword"], (nm, sl) => ({ armor: nm === "Chain Mail", off: nm === "Shield", main: nm === "Longsword" })[sl]);
ok(s.armor === "Chain Mail" && s.off === "Shield" && s.main === "Longsword", "auto slots");
console.log(`loadouts: ${n} checks passed`);
