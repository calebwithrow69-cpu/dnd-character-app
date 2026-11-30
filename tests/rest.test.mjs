import { hitDiceBack, restPlan, restReminders, restAutoGains, rationsHave } from "../js/rest.js";
let ok = 0, bad = 0;
const t = (n, f) => { try { f(); ok++; } catch (e) { bad++; console.log("FAIL", n, e.message); } };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + " != " + JSON.stringify(b)); };
t("hit dice back is half, min 1, never more than spent", () => {
  eq(hitDiceBack({ hitDice: { total: 7, spent: 7 } }), 3); eq(hitDiceBack({ hitDice: { total: 7, spent: 2 } }), 2);
  eq(hitDiceBack({ hitDice: { total: 1, spent: 1 } }), 1); eq(hitDiceBack({ hitDice: { total: 2, spent: 0 } }), 0); eq(hitDiceBack({ level: 4, hitDice: { total: 4, spent: 4 } }), 2);
});
const c = () => ({ level: 7, hp: { cur: 40, max: 78, temp: 5 }, hitDice: { total: 7, spent: 5 }, spellcasting: { slotsUsed: [2, 1, 0] }, resources: [{ used: 1 }, { used: 0 }], exhaustion: 2, concentration: "Bless", active: [{ id: "a" }], deathSaves: { success: 0, fail: 0 }, inspiration: false });
t("plan lists real changes only", () => {
  const r = restPlan(c(), ["Heroic Inspiration"]).map(x => x.label);
  eq(r, ["Hit points", "Temporary HP", "Hit Dice", "Spell slots used", "Counters used", "Exhaustion", "Concentration", "Active abilities", "Heroic Inspiration"]);
});
t("plan of a rested character is empty", () => { eq(restPlan({ hp: { cur: 5, max: 5, temp: 0 }, hitDice: { total: 2, spent: 0 }, spellcasting: { slotsUsed: [0] }, resources: [], exhaustion: 0, deathSaves: { success: 0, fail: 0 } }), []); });
t("plan hit dice numbers", () => { const r = restPlan(c()).find(x => x.label === "Hit Dice"); eq([r.from, r.to], ["2/7", "5/7"]); });
const L = { classes: [{ name: "Wizard", features: [{ lv: 1, name: "Spellcasting", text: "Whenever you finish a Long Rest, you can change your list of prepared spells. Whenever you finish a Long Rest, you can replace one of your cantrips from this feature with another Wizard cantrip." }, { lv: 1, name: "Weapon Mastery", text: "Whenever you finish a Long Rest, you can change one." }, { lv: 18, name: "Spell Mastery", text: "Whenever you finish a Long Rest, you can study your spellbook." }] }], subclasses: [], species: [{ name: "Human", traits: "Resourceful. You gain Heroic Inspiration whenever you finish a Long Rest." }, { name: "Elf", traits: "Whenever you finish a Long Rest, you can replace that cantrip with a different cantrip." }], feats: [] };
t("reminders skip handled and high-level and auto text", () => { const r = restReminders(L, { class: "Wizard", level: 5, species: "Human", feats: [] }); eq(r.length, 1); eq(r[0].source, "Spellcasting"); });
t("elf reminder", () => { eq(restReminders(L, { class: "Wizard", level: 1, species: "Elf", feats: [] }).map(x => x.source), ["Spellcasting", "Elf"]); });
t("human gains inspiration", () => { eq(restAutoGains(L, { species: "Human", feats: [] }), ["Heroic Inspiration"]); eq(restAutoGains(L, { species: "Elf", feats: [] }), []); });
console.log(`rest: ${ok} passed, ${bad} failed`); if (bad) process.exit(1);
