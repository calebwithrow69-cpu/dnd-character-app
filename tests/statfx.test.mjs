// Stat change markers: only temporary effects count, net per stat, cancelling effects vanish.
import { setEffectsSource } from "../js/effects.js";
import { statFx, fxDir, fxClass, fxLabel, fxMark, fxSigned } from "../js/statfx.js";
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; } catch (e) { fail++; console.log("FAIL " + n + " - " + e.message); } };
const eq = (a, b, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };

const feat = { name: "Fast", effects: [{ t: "speed", op: "add", v: 10 }] };
setEffectsSource(() => ({ feats: [feat], classes: [], subclasses: [], species: [], effectsV: 1 }));
const base = () => ({ level: 5, class: "Fighter", feats: ["Fast"], speed: 30, abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 8 }, custom: [], conditions: [], spellfx: [], hp: { max: 40, cur: 40 } });

t("a permanent feat bonus shows no marker", () => eq(statFx(base()), {}));
t("a drain lowers the ability score and reads as down", () => {
  const c = base(); c.custom = [{ id: "a", t: "abil.str", v: -4, label: "Strength Drain" }];
  const f = statFx(c); eq(f["abil.str"], { net: -4, parts: [{ src: "Strength Drain", v: -4 }] });
  eq([fxDir(f, "abil.str"), fxClass(f, "abil.str"), fxDir(f, "abil.dex")], ["down", "fxc-down", ""]);
});
t("conditions and exhaustion lower speed with their names", () => {
  const c = base(); c.exhaustion = 2; const f = statFx(c); eq(f.speed.net, -10); eq(f.speed.parts[0].src, "Exhaustion 2");
});
t("a speed-0 condition removes the base speed", () => { const c = base(); c.conditions = ["Grappled"]; eq(statFx(c).speed.net, -30); });
t("effects that cancel out show nothing", () => {
  const c = base(); c.custom = [{ id: "a", t: "ac", v: 2, label: "Shield of Faith" }, { id: "b", t: "ac", v: -2, label: "Curse" }]; eq(statFx(c).ac, undefined);
});
t("save.all and skill.all spread to every save and skill", () => {
  const c = base(); c.custom = [{ id: "a", t: "save.all", v: 1, label: "Bless" }, { id: "b", t: "skill.all", v: -1, label: "Bane" }];
  const f = statFx(c); eq(f["save.wis"].net, 1); eq(f["skill.stealth"].net, -1); eq(Object.keys(f).filter(k => k.startsWith("save.")).length, 6);
});
t("spell effects count as temporary", () => {
  const c = base(); c.spellfx = [{ id: "s", name: "Haste", effects: [{ t: "ac", v: 2 }, { t: "speed", v: 30 }] }];
  const f = statFx(c); eq([f.ac.net, f.speed.net, fxDir(f, "speed")], [2, 30, "up"]);
});
t("labels, units and the marker button", () => {
  eq([fxLabel("speed"), fxLabel("abil.str"), fxLabel("save.dex"), fxLabel("skill.stealth")], ["Speed", "Strength score", "Dexterity save", "Stealth"]);
  eq([fxSigned(-10, "speed"), fxSigned(2, "ac")], ["−10 ft", "+2"]);
  const c = base(); c.custom = [{ id: "a", t: "speed", v: -10, label: "Slow" }];
  const m = fxMark(statFx(c), "speed", 2); if (!/class="fxm down"/.test(m) || !/data-k="speed"/.test(m) || !/--i:2/.test(m) || !/Slow/.test(m)) throw new Error(m);
  eq(fxMark(statFx(base()), "speed"), "");
});
console.log(`statfx: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
