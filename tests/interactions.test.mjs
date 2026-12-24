// What ability buttons do (js/interactions.js), timers that really end, and the numbers behind potions and extra attacks.
// The sample sentences are made up; only the phrasing patterns matter.
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const X = await import("../js/interactions.js"), D = await import("../js/duration.js"), E = await import("../js/effects.js"), C = await import("../js/combat.js"), P = await import("../js/play.js"), Dice = await import("../js/dice.js");
let ok = 0, bad = 0;
const t = (n, f) => { try { f(); ok++; } catch (e) { bad++; console.log("FAIL", n, e.message); } };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + " != " + JSON.stringify(b)); };

t("own toggle: only when the feature is the toggle its effects wait for", () => {
  eq(X.ownToggle({ name: "Reckless Test", effects: [{ t: "atk", op: "adv", when: { toggle: "Reckless" } }] }), "Reckless");
  eq(X.ownToggle({ name: "Brutal Test", effects: [{ t: "dmg", v: "1d10", when: { toggle: "Reckless" } }] }), "");
});
t("turn-long abilities last one round", () => { eq(X.turnRounds("It works until the start of your next turn."), 1); eq(X.turnRounds("It works until the end of your next turn."), 2); eq(X.turnRounds("It works for 1 minute."), 0); });
t("an extra action is recognised", () => { eq(X.grantsAction("On your turn you can take one additional action."), true); eq(X.grantsAction("You take the Attack action."), false); });
t("standard actions as a Bonus Action", () => {
  eq(X.bonusStd("On your turn, you can take the Dash, Disengage, or Hide action as a Bonus Action."), ["dash", "disengage", "hide"]);
  eq(X.bonusStd("You can take the Help action as a Bonus Action."), ["help"]);
  eq(X.bonusStd("You can take the Dodge action as a Bonus Action by spending 1 Focus Point."), []);
  eq(X.bonusStd("It takes the Dodge action unless you command it as a Bonus Action."), []);
});
t("attacks outside the Attack action", () => {
  eq(X.strikes("As a Bonus Action, you can make one attack using a sword or Unarmed Strike."), { n: 1, kind: "any" });
  eq(X.strikes("You can take a Reaction to make one melee attack against it."), { n: 1, kind: "melee" });
  eq(X.strikes("You can make one extra attack as a Bonus Action with a different weapon."), { n: 1, kind: "dual" });
  eq(X.strikes("You can use a Bonus Action to make a melee attack with the blunt end of the weapon. The weapon deals Cold damage and its damage die for this attack is a d4."), { n: 1, kind: "weapon", dice: "1d4", dtype: "Cold" });
  eq(X.strikes("When you hit with an attack, the target falls."), null);
});
t("shared counters", () => {
  eq(X.poolCost("As a Magic action, you expend one use of your Channel Divinity to glow."), { name: "Channel Divinity", n: 1 });
  eq(X.poolCost("You can spend 2 Sorcery Points to hurry."), { name: "Sorcery Points", n: 2 });
  eq(X.poolCost("You can't use it again until you rest unless you expend a use of your Rage."), null);
  eq(X.poolCost("You can expend a spell slot or a use of Wild Shape."), null);
  eq(X.poolWord("Focus Points", 1), "1 Focus Point"); eq(X.poolWord("Superiority Dice", 1), "1 Superiority Die"); eq(X.poolWord("Channel Divinity", 1), "1 use of Channel Divinity");
});
t("temporary HP on use", () => {
  eq(X.tempGain("You dash. When you do so, you gain a number of Temporary Hit Points equal to your Proficiency Bonus."), { dice: "", times: 1, per: "pb", abil: "" });
  eq(X.tempGain("You gain Temporary Hit Points equal to 1d10 plus your Warlock level."), { dice: "1d10", times: 1, per: "level", abil: "" });
  eq(X.tempGain("Each ally gains Temporary Hit Points equal to your level."), null);
});
const RAGE_F = [{ name: "Test Brew", from: "Sub", text: "When you enter your Rage, choose one of your brews.\n\nRed. You are quick.\n\nBlue. You are big.\n\nThe brew lasts until you pick another as an Action." }];
t("Rage choices", () => {
  const m = X.rageModes(RAGE_F); eq(m.length, 1); eq(m[0].options.map(o => o.name), ["Red", "Blue"]); eq(m[0].swap, true);
  eq(X.modeEntries(m, { "Test Brew": "Blue" }, "R")[0], { id: "m:Test Brew:Blue", name: "Blue", src: "Test Brew", with: "R", tile: "f:Sub:Test Brew" });
});
t("costs: a rider on another ability is free, an extra action is not an action", () => {
  eq(C.costOfText("As part of the Bonus Action you take to enter your Rage, you can move."), "Passive");
  eq(C.costOfText("When you use your Second Wind as a Bonus Action, you can move."), "Passive");
});

// ---- timers
const mk = () => ({ level: 6, abilities: {}, concentration: "Bless", active: [{ id: "f:R", name: "Rage", rounds: 2, left: 1 }, { id: "m:B:Blue", name: "Blue", with: "f:R" }], spellfx: [{ id: "d", name: "Dash", rounds: 1, left: 1, effects: [{ t: "speed", v: 30 }] }, { id: "b", name: "Bless", conc: true, rounds: 10, left: 1, effects: [] }] });
t("an effect that ran out stops counting, and takes what hangs on it along", () => {
  const c = mk(); eq(E.fxStat(c, "speed", 30).total, 60);
  eq(D.tick(c, 1).sort(), ["Bless", "Dash", "Rage"]); eq(E.fxStat(c, "speed", 30).total, 30); eq(D.live(c.active), []); eq(c.concentration, null);
  D.tick(c, -1); eq(E.fxStat(c, "speed", 30).total, 60); eq(D.live(c.active).length, 2); eq(c.concentration, "Bless");
  D.tick(c, 1); D.tick(c, 1); eq(c.active, []); eq(c.spellfx, []);
});
t("ending combat drops what ran out and keeps the rest", () => { const c = mk(); c.active[0].left = 2; D.tick(c, 1); D.clearTimers(c); eq(c.active.length, 2); eq(c.spellfx, []); eq(c.active[0].left, undefined); });
t("one bonus with the same name counts once", () => {
  E.setEffectsSource(() => ({ effectsV: 1, classes: [], subclasses: [], species: [], feats: [{ name: "Big", effects: [{ t: "speed", v: 5, name: "Big" }] }] }));
  const it = { id: "i", name: "Boots", qty: 1, effects: [{ t: "speed", v: 5, name: "Big" }, { t: "speed", v: 10 }] };
  const c = { level: 1, abilities: {}, feats: ["Big"], inventory: [it], equipment: { feet: "i" } };
  eq(E.collectEffects(c).filter(e => e.src === "Big").length, 1);
  eq(E.collectEffects({ ...c, feats: [] }).filter(e => e.src === "Big").length <= 1, true);
});

// ---- weapons and potions
const W = (id, name, props, x = {}) => ({ id, name, qty: 1, weapon: { dice: "1d6", kind: "Melee", props, cat: "Martial", ...x } });
const hero = (inv, eqp = {}, x = {}) => ({ level: 3, abilities: { str: 14, dex: 14 }, feats: [], inventory: inv, equipment: eqp, conditions: [], ...x });
const ids = l => l.map(w => w.id);
t("extra attack with a second Light weapon needs two", () => {
  const a = W("a", "Shortsword", "Light"), b = W("b", "Dagger", "Light"), g = W("g", "Greatsword", "Heavy, Two-Handed"), s = { kind: "dual", light: true };
  eq(ids(P.strikeOptions(hero([a, g], { main: "a" }), s)), []);
  eq(ids(P.strikeOptions(hero([a, b, g], { main: "a", off: "b" }), s)), ["b"]);
  eq(ids(P.strikeOptions(hero([a, b, g], { main: "g" }), s)), []);
  eq(ids(P.strikeOptions(hero([{ ...a, qty: 2 }], { main: "a" }), s)), ["a"]);
});
t("Opportunity Attack: the melee weapon in hand or an Unarmed Strike", () => {
  const a = W("a", "Shortsword", "Light"), bow = W("w", "Longbow", "Heavy, Two-Handed", { kind: "Ranged" });
  eq(ids(P.strikeOptions(hero([a, bow], { main: "a" }), { kind: "melee" })), ["a", "unarmed:base"]);
  eq(ids(P.strikeOptions(hero([bow], { main: "w" }), { kind: "melee" })), ["unarmed:base"]);
});
t("a drawn weapon takes the main hand, and only when it fits there", () => {
  const a = W("a", "Shortsword", "Light"), g = W("g", "Greatsword", "Heavy, Two-Handed"), sh = { id: "s", name: "Shield", qty: 1 }, bow = W("w", "Longbow", "Heavy, Two-Handed", { kind: "Ranged", ammo: { cur: 0, name: "Arrows" } });
  const c = hero([a, g, sh, bow], { main: "a" }, { wielded: "a" });
  eq(P.drawWeapon(c, "g").equipment, { main: "g" }); eq(P.drawWeapon(c, "g").wielded, "g"); eq(c.equipment, { main: "a" });
  eq(P.drawWeapon({ ...c, equipment: { main: "a", off: "s" } }, "g").equipment, { main: "a", off: "s" });
  eq(P.drawWeapon({ ...c, equipment: {} }, "g").equipment, {});
  eq(ids(P.attackChoices(c, "a")), ["a", "g"]);
  eq(ids(P.attackChoices(c, "w")), ["a", "g", "w"]);
});
t("healing potions", () => { eq(P.healingFormula("Potion of Healing"), "2d4+2"); eq(P.healingFormula("Potion of Ultimate Healing"), "10d4+20"); eq(Dice.maxOf("2d4+2"), 10); eq(Dice.maxOf("1d8+1d6-1"), 13); });
console.log(`interactions: ${ok} passed, ${bad} failed`); if (bad) process.exit(1);
