import assert from "node:assert/strict";
import { prepRule, ruleText, changes, prepStatus } from "../js/prepsrule.js";
assert.equal(prepRule("Fighter"), null);
assert.equal(ruleText("Cleric"), "Change any prepared spell after a Long Rest");
assert.equal(ruleText("Paladin"), "Replace one prepared spell after a Long Rest");
assert.equal(ruleText("Warlock"), "Replace one prepared spell when you gain a level");
assert.deepEqual(changes(["A", "B"], ["A", "B"]), { added: [], removed: [], swaps: 0 });
assert.equal(changes(["A", "B"], ["A", "C"]).swaps, 1);
assert.equal(changes(["A", "B"], ["C", "D"]).swaps, 2);
assert.equal(changes(["A"], ["A", "B", "C"]).swaps, 2); // two added, none removed
assert.equal(prepStatus("Paladin", ["A", "B"], ["A", "C"]).over, false);
assert.equal(prepStatus("Paladin", ["A", "B"], ["C", "D"]).over, true);
assert.equal(prepStatus("Cleric", ["A", "B"], ["C", "D", "E"]).over, false);
assert.equal(prepStatus("Barbarian", [], []), null);
console.log("prepsrule: ok");
