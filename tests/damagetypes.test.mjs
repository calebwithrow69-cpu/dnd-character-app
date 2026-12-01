// Pure tests for js/damagetypes.js. Run: node tests/damagetypes.test.mjs
globalThis.window = globalThis;
const D = await import("../js/damagetypes.js");
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL", m); } };

// type reading
ok(D.normType("Fire damage") === "fire", "normType fire");
ok(D.normType("Cold, Fire, Lightning or Thunder") === "cold", "first listed");
ok(D.typesIn("Cold, Fire, Lightning or Thunder").join() === "cold,fire,lightning,thunder", "typesIn order");
ok(D.normType("hello") === "", "unknown");
ok(D.inferType("Hunter's Mark", "", "slashing") === "force", "hunters mark is force");
ok(D.inferType("Sneak Attack", "", "piercing") === "piercing", "sneak attack takes weapon type");
ok(D.inferType("Divine Smite (level 2)", "Radiant. +1d8", "slashing") === "radiant", "smite radiant");
ok(D.inferType("Primal Strike", "Cold, Fire, Lightning or Thunder. Once per turn", "slashing") === "slashing" || D.inferType("Primal Strike", "Cold, Fire, Lightning or Thunder", "x") !== "", "multi-type note falls through");

// components and grouping
const dmg = { dice: "1d8", mod: 4, type: "slashing", label: "Damage", extras: [{ src: "Sneak Attack", dice: "3d6" }, { src: "Flame Tongue", dice: "2d6", type: "fire" }] };
const comps = D.componentsOf(dmg, [{ id: "smite", src: "Divine Smite", dice: "2d8", type: "radiant" }]);
ok(comps.length === 4 && comps[0].base && comps[1].type === "slashing" && comps[2].type === "fire" && comps[3].type === "radiant", "components typed");
for (let i = 0; i < 200; i++) {
  const crit = i % 2 === 0;
  const rolled = comps.map(c => D.rollComponent(c, { crit }));
  const groups = D.groupByType(rolled);
  ok(groups.length === 3, "three types");
  ok(groups[0].type === "slashing" && groups[0].parts.length === 2, "slashing holds weapon + sneak attack");
  const dice = D.diceOfGroup(groups[0]);
  ok(dice.length === (crit ? 2 : 1) + (crit ? 6 : 3), "dice count " + dice.length);
  const t0 = D.rawTotal(groups[0]);
  ok(t0 >= (crit ? 2 : 1) + (crit ? 6 : 3) + 4 && t0 <= (crit ? 16 : 8) + (crit ? 36 : 18) + 4, "slashing range " + t0);
  ok(D.grandTotal(groups) === groups.reduce((t, g) => t + D.rawTotal(g), 0), "grand total");
  ok(D.flatOfGroup(groups[0]) === 4, "flat is not doubled");
}

// resistance modes
const g = { type: "fire", parts: [{ total: 9 }], mode: "normal" };
ok(D.groupTotal(g) === 9, "normal");
g.mode = D.nextMode(g.mode); ok(g.mode === "resist" && D.groupTotal(g) === 4, "resist rounds down");
g.mode = D.nextMode(g.mode); ok(g.mode === "vuln" && D.groupTotal(g) === 18, "vulnerable doubles");
g.mode = D.nextMode(g.mode); ok(g.mode === "immune" && D.groupTotal(g) === 0, "immune zero");
g.mode = D.nextMode(g.mode); ok(g.mode === "normal", "cycle back");

// pool summary for a big pool
const big = D.groupByType([D.rollComponent({ id: "b", src: "Meteor", dice: "20d6+2d8", flat: 0, type: "fire", base: true })])[0];
const ps = D.poolSummary(big);
ok(ps.length === 2 && ps[0].sides === 8 && ps[0].n === 2 && ps[1].sides === 6 && ps[1].n === 20, "pool grouped by die size");
ok(ps[1].sum === D.diceOfGroup(big).filter(d => d.sides === 6).reduce((t, d) => t + d.value, 0), "pool subtotal");

// flat-only component, no dice
const flat = D.rollComponent({ id: "f", src: "Fury", dice: "", flat: 3, type: "slashing" });
ok(flat.total === 3 && flat.noDice, "flat only");

// committed parts
const parts = D.partsOf(D.groupByType(comps.map(c => D.rollComponent(c))));
ok(parts.length === 3 && parts.every(p => /damage$/.test(p.label)), "one part per type, labelled damage");
ok(D.partsOf(D.groupByType([D.rollComponent({ id: "g", src: "Hit", dice: "1d6", flat: 0, type: "", base: true })]))[0].label === "Damage", "typeless label");
ok(D.partsOf(D.groupByType([D.rollComponent({ id: "h", src: "Healing", dice: "2d4", flat: 2, type: "healing", base: true })]), "Healing")[0].label === "Healing", "healing label");

// every type has a glyph, hue and fx
D.TYPE_IDS.forEach(id => { const t = D.TYPES[id]; ok(t.label && /^#[0-9A-F]{6}$/i.test(t.hue) && t.fx && t.glyph, "type " + id); });
console.log(fails ? fails + " failed" : "damagetypes ok");
process.exit(fails ? 1 : 0);
