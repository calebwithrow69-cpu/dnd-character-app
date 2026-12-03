// commitLevel: pure level-up commit. Pure Node, needs CR_LIBRARY (unlocked library.json).
import { readFileSync } from "fs";
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const lib = JSON.parse(readFileSync(process.env.CR_LIBRARY || "data/library.json", "utf8"));
const { commitLevel, asiResult } = await import("../js/levelcommit.js");
const { levelUpPlan } = await import("../js/progression.js");
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log("  ok  " + n); } catch (e) { fail++; console.log("  FAIL " + n + " - " + e.message); } };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || "") + " got " + JSON.stringify(a) + " want " + JSON.stringify(b)); };
const mk = () => ({ level: 4, class: "Fighter", xp: 2700, abilities: { str: 15, dex: 12, con: 14, int: 8, wis: 10, cha: 8 }, feats: [], hp: { base: 40, cur: 40, max: 40, temp: 0, adjust: 0 },
  hitDice: { total: 4, spent: 0, die: 10 }, subclass: "", choices: {}, profs: { armor: [], weapons: [] }, languages: "Common", skillProf: [], skillExpertise: [], masteries: [], levelLog: [], species: "Human",
  spellcasting: { spells: [] }, resources: [], custom: [], conditions: [] });
const draft = n => ({ next: n, fromCreation: false, hpMode: "avg", rolled: null, asiMode: "asi", asiSplit: "2", a2: "str", a1a: "", a1b: "", feat: "", expertise: [], mastery: [], options: [], cantrips: [], spells: [], subclass: "", style: "", order: "", language: "" });
const env = (c, d) => ({ library: lib, campaign: {}, steps: [{ id: "asi" }], now: "2026-01-01", featDef: () => null });

t("asiResult caps at 20 and respects mode", () => {
  const c = mk(); c.abilities.str = 19; eq(asiResult(c, draft(5)).str, 20);
  eq(asiResult(c, { ...draft(5), asiMode: "feat" }).str, 19);
  eq(asiResult(c, { ...draft(5), asiSplit: "1", a1a: "dex", a1b: "dex" }).dex, 13);
});
t("ASI level: ability, level, HP, log entry with undo", () => {
  const c = mk(), d = draft(5);
  const log = commitLevel(c, d, env(c, d));
  eq(c.level, 5); eq(c.abilities.str, 17); eq(c.hitDice.total, 5); eq(c.levelLog.length, 1);
  eq(c.levelLog[0].level, 5); eq(c.levelLog[0].at, "2026-01-01"); eq(log.includes("Strength 15→17"), true);
  eq(c.hp.base, 40 + 6);
});
t("feat choice goes through featDef and is logged", () => {
  const c = mk(), d = { ...draft(5), feat: "Alert" };
  const log = commitLevel(c, d, { ...env(c, d), featDef: () => null });
  eq(c.feats, ["Alert"]); eq(log.includes("Feat: Alert"), true); eq(c.abilities.str, 15);
});
t("creation draft does not change level or XP", () => {
  const c = mk(), d = { ...draft(4), fromCreation: true };
  commitLevel(c, d, { ...env(c, d), steps: [] });
  eq(c.level, 4); eq(c.xp, 2700);
});
t("subclass, language and style steps apply only when planned in steps", () => {
  const c = mk(), d = { ...draft(3), subclass: "Champion", language: "Elvish", style: "Archery" };
  commitLevel(c, d, { ...env(c, d), steps: [{ id: "subclass" }, { id: "language" }] });
  eq(c.subclass, "Champion"); eq(c.languages, "Common, Elvish"); eq(c.feats, []);
});
t("real class plans run through commitLevel for every class, levels 2-20", () => {
  let n = 0;
  for (const cls of lib.classes) for (let L = 2; L <= 20; L++) {
    const c = mk(); c.class = cls.name; c.level = L - 1; c.hitDice.total = L - 1;
    const d = draft(L); const p = levelUpPlan(lib, c, L, d, {});
    commitLevel(c, d, { library: lib, campaign: {}, steps: p.steps || [], now: "x", featDef: () => null });
    if (c.level !== L) throw new Error(cls.name + " " + L); n++;
  }
  if (n < 100) throw new Error("only " + n);
});
t("Paladin level 3: a chosen smite spell is kept for every subclass", () => {
  const base = { ...mk(), level: 2, class: "Paladin", species: "Human", hitDice: { total: 2, spent: 0, die: 10 }, spellcasting: { spells: [{ name: "Bless", prepared: true, always: false }] } };
  lib.subclasses.filter(s => s.cls === "Paladin").forEach(sb => {
    const c = JSON.parse(JSON.stringify(base)), d = { ...draft(3), subclass: sb.name, spells: ["Wrathful Smite"] };
    commitLevel(c, d, { ...env(c, d), steps: levelUpPlan(lib, c, 3, d).steps });
    const w = c.spellcasting.spells.find(x => x.name === "Wrathful Smite");
    if (!w || !w.prepared) throw new Error("missing for " + sb.name);
  });
});
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
