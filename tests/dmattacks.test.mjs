import { parseAction, rollable } from "../js/dmattacks.js";
let n = 0; const ok = (c, m) => { n++; if (!c) { console.log("FAIL", m); process.exitCode = 1; } };
const s = parseAction({ n: "Scimitar", d: "Melee Attack Roll: +4, reach 5 ft. Hit: 5 (1d6 + 2) Slashing damage, plus 2 (1d4) Slashing damage if the attack roll had Advantage." });
ok(s.atk === 4 && s.dmg.length === 2 && s.dmg[0].dice === "1d6+2" && s.dmg[0].type === "slashing" && !s.dmg[0].cond && s.dmg[1].cond, "scimitar");
const f = parseAction({ n: "Fire Breath", d: "Dexterity Saving Throw: DC 12, each creature in a 15-foot Cone. Failure: 14 (4d6) Fire damage. Success: Half damage." });
ok(f.atk == null && f.save.ab === "dex" && f.save.dc === 12 && f.half && f.dmg[0].dice === "4d6", "breath");
ok(!rollable(parseAction({ n: "Multiattack", d: "The goblin makes two attacks." })), "multiattack text only");
ok(rollable(s) && rollable(f), "rollable");
console.log(`dmattacks: ${n} checks passed`);
