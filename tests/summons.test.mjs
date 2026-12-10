// Summons data layer (pure).
import * as sm from "../js/summons.js";
let f = 0; const ok = (n, c) => { if (!c) { f++; console.log("FAIL", n); } else console.log("ok  ", n); };
ok("spell list", sm.isSummonSpell("Find Familiar") && sm.isSummonSpell("Bigby's Hand") && !sm.isSummonSpell("Bless"));
const rows = sm.build({ name: "Skeleton", hp: 13, ac: 14, count: 3, spell: "Animate Dead" });
ok("numbered", rows.length === 3 && rows[2].name === "Skeleton 3");
const c = { summons: [], concentration: "Summon Beast" };
sm.add(c, sm.build({ name: "Spirit", hp: 20, ac: 12, bound: true, spell: "Summon Beast" }));
ok("bound while concentrating", sm.lapsed(c).length === 0);
c.concentration = null; ok("lapsed after loss", sm.lapsed(c).length === 1);
const r = c.summons[0]; sm.hit(r, 5); ok("damage", r.cur === 15); sm.mend(r, 99); ok("heal caps", r.cur === 20);
ok("cap", (() => { const d = { summons: [] }; sm.add(d, sm.build({ name: "x", hp: 1, ac: 1, count: 10 })); sm.add(d, sm.build({ name: "y", hp: 1, ac: 1, count: 10 })); return d.summons.length === sm.MAX_SUMMONS; })());
process.exit(f ? 1 : 0);
