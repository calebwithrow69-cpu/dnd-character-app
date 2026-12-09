#!/usr/bin/env node
import * as elx from "../js/elixirs.js";
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log("  ok  " + n); } catch (e) { fail++; console.log("  FAIL " + n + ": " + e.message); } };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + " != " + JSON.stringify(b)); };
const mk = (level, sub = "Alchemist") => ({ class: "Artificer", subclass: sub, level, abilities: { int: 18 }, spellcasting: { slotsUsed: [] } });
t("max by level", () => eq([2, 3, 4, 5].map((_, i) => elx.maxAt([3, 5, 9, 15][i])).concat(elx.maxAt(2)), [2, 3, 4, 5, 0]));
t("only Alchemist from 3", () => eq([elx.has(mk(3)), elx.has(mk(2)), elx.has(mk(5, "Armorer"))], [true, false, false]));
t("tiers scale", () => { eq(elx.detail(mk(3), "Healing").dice, "2d8"); eq(elx.detail(mk(9), "Healing").dice, "3d8"); eq(elx.detail(mk(15), "Healing").dice, "4d8");
  eq([3, 9, 15].map(l => elx.detail(mk(l), "Swiftness").bonus), [10, 15, 20]); eq(elx.detail(mk(9), "Resilience").dur, "1 hour"); eq(elx.detail(mk(15), "Flight").text, "Fly Speed 30 ft for 10 minutes"); });
t("long rest makes the maximum and replaces old ones", () => { const c = mk(5); c.elixirs = [{ id: "x", effect: "Flight" }]; const r = elx.longRest(c, () => 0.1); eq(r.length, 3); eq(r.every(e => e.effect === "Healing"), true); eq(c.elixirs.some(e => e.id === "x"), false); });
t("roll 6 picks any effect, never nothing", () => { const vals = [0.99, 0.5]; let i = 0; const e = elx.rollEffect(() => vals[i++ % 2]); eq(elx.EFFECTS.includes(e), true); });
t("chosen elixir and take", () => { const c = mk(3); const e = elx.addChosen(c, "Swiftness"); eq(c.elixirs.length, 1); eq(elx.addChosen(c, "Nope"), null); eq(elx.take(c, e.id).effect, "Swiftness"); eq(c.elixirs.length, 0); });
t("slot finder", () => { const c = mk(5); c.spellcasting.slotsUsed = [2, 0]; eq(elx.slotFor(c, [{ level: 1, max: 2 }, { level: 2, max: 2 }]), 2); eq(elx.slotFor(c, [{ level: 1, max: 2 }]), 0); });
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
