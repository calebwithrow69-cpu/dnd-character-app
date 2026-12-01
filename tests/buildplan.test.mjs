// Build Planner core: sanitizer, states, projection, validation. Pure Node, needs CR_LIBRARY.
import { readFileSync } from "fs";
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const lib = JSON.parse(readFileSync(process.env.CR_LIBRARY || "data/library.json", "utf8"));
const campaign = JSON.parse(readFileSync("data/campaign.json", "utf8"));
const bp = await import("../js/buildplan.js");
const { enabledFeats, subclassesFor, allWeapons } = await import("../js/data.js");
const { levelUpPlan, expertiseOptions, masteryOk, spellsFor, optionPrereq } = await import("../js/progression.js");
let pass = 0, fail = 0;
const t = (n, f) => { try { f(); pass++; console.log("  ok  " + n); } catch (e) { fail++; console.log("  FAIL " + n + " - " + e.message); } };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || "") + " got " + JSON.stringify(a) + " want " + JSON.stringify(b)); };
const env = { library: lib, campaign: { enabled: {} }, now: "x" };
const mk = cls => ({ level: 1, class: cls, xp: 0, abilities: { str: 15, dex: 14, con: 14, int: 12, wis: 12, cha: 10 }, feats: [], hp: { base: 10, cur: 12, max: 12, temp: 0, adjust: 0 },
  hitDice: { total: 1, spent: 0, die: 10 }, subclass: "", choices: {}, profs: { armor: [], weapons: [] }, languages: "Common", skillProf: ["athletics", "stealth", "arcana"], skillExpertise: [], masteries: [], levelLog: [], species: "Human",
  spellcasting: { spells: [] }, resources: [], custom: [], conditions: [] });

t("cleanPlan keeps only known fields, levels 2-20, trims text", () => {
  const p = bp.cleanPlan({ levels: { 1: { feat: "Alert" }, 5: { feat: " Alert ", junk: 1, a2: "zzz", asiSplit: "9", spells: ["A", "A", "B"] }, 21: { feat: "x" }, 6: {}, x: { feat: "y" } }, from: "b1" });
  eq(p, { levels: { 5: { feat: "Alert", spells: ["A", "B"] } }, from: "b1" });
  eq(bp.cleanPlan(null), { levels: {} }); eq(bp.cleanPlan("x"), { levels: {} });
  eq(bp.planEmpty(bp.cleanPlan({ levels: { 3: { x: 1 } } })), true);
});
t("states and trim", () => {
  const c = mk("Fighter"); c.level = 5;
  eq(bp.stateOf(c, 5), "confirmed"); eq(bp.stateOf(c, 6), "proposed");
  eq(bp.trim(c, { levels: { 4: { feat: "A" }, 6: { feat: "B" } } }), { levels: { 6: { feat: "B" } } });
});
t("setLevel and clearStep", () => {
  let p = bp.setLevel({ levels: {} }, 4, { feat: "Alert", asiMode: "feat" });
  eq(p.levels[4], { feat: "Alert", asiMode: "feat" });
  p = bp.clearStep(p, 4, "asi"); eq(p, { levels: {} });
});
t("projection advances level and applies planned ASI", () => {
  const c = mk("Fighter");
  const r = bp.projectTo(c, { levels: { 4: { feat: "Ability Score Improvement", asiMode: "asi", asiSplit: "2", a2: "str" } } }, 4, env);
  eq(r.errors, []); eq(r.char.level, 4); eq(r.char.abilities.str, 17); eq(c.level, 1, "original untouched"); eq(c.abilities.str, 15);
});
t("invalid choices are caught", () => {
  const c = mk("Fighter"); c.level = 3; c.abilities.str = 20;
  const bad = { levels: { 4: { feat: "Ability Score Improvement", asiMode: "asi", asiSplit: "2", a2: "str" } } };
  eq(bp.checkLevel(bad, c, 4, env).steps.find(s => s.id === "asi").status, "invalid");
  const nf = { levels: { 4: { feat: "No Such Feat" } } };
  eq(bp.checkLevel(nf, c, 4, env).steps.find(s => s.id === "asi").status, "invalid");
  const k = bp.keepValid(nf, c, env); eq(bp.planEmpty(k.plan), true); eq(k.dropped.length, 1);
});
t("feat prerequisites follow the projected abilities", () => {
  const f = enabledFeats(lib, env.campaign).find(x => /^General/i.test(x.type || "") && /Strength 13\+|Strength 15\+/i.test(x.type || ""));
  if (!f) return;
  const c = mk("Fighter"); c.abilities.str = 8;
  const p = { levels: { 4: { feat: f.name } } };
  eq(bp.checkLevel(p, c, 4, env).steps.find(s => s.id === "asi").status, "invalid", "low Str");
});
t("spells are required up to the level's count and capped at it", () => {
  const c = mk("Wizard"); c.level = 2;
  const info = levelUpPlan(lib, c, 3, bp.draftFor(3, {}), {}); const st = info.steps.find(s => s.id === "spells");
  if (!st || !st.n) return;
  const pool = spellsFor(lib, env.campaign, c, { cantrips: false, maxLevel: st.maxLevel }).map(x => x.name);
  const get = names => bp.checkLevel({ levels: { 3: { spells: names } } }, c, 3, env).steps.find(s => s.id === "spells");
  eq(get([]).status, "open"); if (st.n > 1) eq(get(pool.slice(0, st.n - 1)).status, "partial"); eq(get(pool.slice(0, st.n)).status, "ok"); eq(get(pool.slice(0, st.n + 1)).status, "invalid");
});
t("levelPrefill keeps valid choices, drops invalid, finds the first open step", () => {
  const c = mk("Fighter"); c.level = 3; c.subclass = "Champion";
  const pf = bp.levelPrefill({ levels: { 4: { feat: "No Such Feat" } } }, c, 4, env);
  eq(pf.dropped.length, 1); eq(pf.draft.feat, ""); eq(pf.firstOpen, "asi"); eq(pf.complete, false);
  const ok = bp.levelPrefill({ levels: { 4: { feat: "Ability Score Improvement", asiMode: "asi", asiSplit: "2", a2: "str" } } }, c, 4, env);
  eq(ok.draft.a2, "str"); eq(ok.ids.includes("asi"), true);
  eq(bp.levelPrefill({ levels: {} }, c, 4, env), null);
});
t("an unplanned level checks as not planned and complete is false", () => {
  const r = bp.checkLevel({ levels: {} }, mk("Fighter"), 4, env);
  eq(r.planned, false); eq(r.complete, false);
});

// Plan every class from 1 to 20 by taking the first allowed option at each step, then validate.
const first = (s, ch, d) => {
  const L = lib, C = env.campaign;
  switch (s.id) {
    case "subclass": return { subclass: subclassesFor(L, ch.class)[0].name };
    case "asi": case "subgap": {
      if (s.id === "subgap") return { gapMode: "dm" };
      const ab = ["str", "dex", "con", "int", "wis", "cha"].find(a => ch.abilities[a] <= 18);
      return { feat: "Ability Score Improvement", asiMode: "asi", asiSplit: "2", a2: ab };
    }
    case "style": return { style: enabledFeats(L, C).find(f => /^Fighting Style Feat/i.test(f.type || "") && !ch.feats.includes(f.name)).name };
    case "order": return { order: s.options[0].name };
    case "language": return { language: "Elvish" };
    case "expertise": return { expertise: expertiseOptions(ch).slice(0, s.n).map(x => x.id) };
    case "mastery": return { mastery: allWeapons(L, C).filter(w => masteryOk(ch.class, w) && !(ch.masteries || []).includes(w.name)).slice(0, s.n).map(w => w.name) };
    case "options": return { options: s.group.options.filter(o => { const p = optionPrereq(o); return p.level <= d.next && !p.needs.length; }).slice(0, s.n).map(o => o.name) };
    case "cantrips": return { cantrips: spellsFor(L, C, ch, { cantrips: true, maxLevel: 0 }).slice(0, s.n == null ? 2 : s.n).map(x => x.name) };
    case "spells": return { spells: s.n ? spellsFor(L, C, ch, { cantrips: false, maxLevel: s.maxLevel || 1 }).slice(0, s.n).map(x => x.name) : [] };
  }
  return {};
};
t("every class: a full 2-20 plan validates with no invalid step", () => {
  let levels = 0, done = 0;
  for (const cls of lib.classes) {
    let plan = { levels: {} }; const c = mk(cls.name);
    for (let L = 2; L <= 20; L++) {
      const r0 = bp.checkLevel(plan, c, L, env);
      const base = bp.projectTo(c, plan, L - 1, env).char;
      const info = levelUpPlan(lib, base, L, bp.draftFor(L, plan.levels[L]), {});
      let ent = {};
      for (let pass = 0; pass < 2; pass++) { // a chosen subclass can add a step (subgap)
        const inf = levelUpPlan(lib, base, L, bp.draftFor(L, ent), {});
        for (const s of inf.steps) { if (!(s.id in bp.STEP_FIELDS) || (s.id in ent) ) continue; Object.assign(ent, first(s, base, bp.draftFor(L, ent))); }
      }
      plan = bp.setLevel(plan, L, ent);
      const r = bp.checkLevel(plan, c, L, env);
      if (r.errors.length) throw new Error(cls.name + " " + L + " error " + r.errors[0].why);
      if (r.invalid) throw new Error(cls.name + " " + L + " invalid " + JSON.stringify(r.steps.filter(s => s.status === "invalid")));
      if (r.steps.length) levels++; if (r.complete) done++; else if (r.steps.length && process.env.DBG0) console.log(0); else if (process.env.DBG) console.log("   not complete", cls.name, L, JSON.stringify(r.steps.filter(x => x.status !== "ok")), r.depends);
    }
    const b = bp.checkBuild(plan, c, env);
    if (b.invalid) throw new Error(cls.name + " build invalid");
  }
  if (levels < 100) throw new Error("only " + levels);
  if (done < levels) throw new Error("only " + done + " of " + levels + " levels read as complete");
});
t("store normalize keeps a clean plan and drops an empty one", async () => {
  const { normalize } = await import("../js/store.js");
  const c = normalize({ ...mk("Fighter"), name: "T", id: "t", plan: { levels: { 5: { feat: "Alert", junk: 1 }, 99: { feat: "x" } } } });
  eq(c.plan, { levels: { 5: { feat: "Alert" } } });
  eq("plan" in normalize({ ...mk("Fighter"), name: "T", id: "t", plan: { levels: {} } }), false);
});
t("checkLevels (one pass) matches checkLevel per level", () => {
  for (const cls of ["Fighter", "Wizard", "Cleric"]) {
    const c = mk(cls); let plan = { levels: {} };
    plan = bp.setLevel(plan, 4, { feat: "Alert" }); plan = bp.setLevel(plan, 6, { feat: "Alert" });
    const all = bp.checkLevels(plan, c, env);
    eq(all.length, 20 - c.level);
    for (const r of all) {
      const one = bp.checkLevel(plan, c, r.level, env);
      eq(JSON.stringify({ ...r, errors: 0 }), JSON.stringify({ ...one, errors: 0 }));
    }
  }
});
t("subclass step shows only at the first open subclass level", () => {
  const c = mk("Fighter"); const all = bp.checkLevels({ levels: {} }, c, env);
  const withSub = all.filter(r => r.steps.some(s => s.id === "subclass")).map(r => r.level);
  eq(withSub, [Math.max(3, c.level + 1)]);
});
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
