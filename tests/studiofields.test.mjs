// The Studio field helpers and the name a creature calls itself. Plain made-up text, no book text.
import assert from "node:assert/strict";
import * as f from "../js/studiofields.js";

const self = f.selfNoun("Ancient Bog Lurker", ["The lurker breathes mud. The lurker sinks."]);
assert.equal(self.noun, "lurker");
assert.equal(f.retarget("The lurker waits and the lurker's eyes glow.", self, "Cinder Wyrm"), "The cinder wyrm waits and the cinder wyrm's eyes glow.");
assert.equal(f.retarget("The lurker waits.", self, "Elder Lurker"), "The lurker waits.", "a name that holds the word keeps it");
assert.equal(f.retarget("The lurker waits.", self, "Cinder Wyrm copy"), "The cinder wyrm waits.");
const who = f.selfNoun("Vessa Thorn", ["Vessa can see in the dark. Allies of Vessa's choice gain heart."]);
assert.deepEqual(who, { noun: "Vessa", proper: true });
assert.equal(f.retarget("Vessa can see. Allies of Vessa's choice gain heart.", who, "Mud Hag"), "The mud hag can see. Allies of the mud hag's choice gain heart.");
assert.equal(f.selfNoun("Fire Elemental", ["The elemental burns. The fire spreads."]).noun, "elemental");
assert.equal(f.selfNoun("Nameless", ["You can breathe underwater."]), null);

assert.equal(f.writeSpeed("30 ft., Fly 60 ft. (hover)", "Fly", 65), "30 ft., Fly 65 ft. (hover)");
assert.equal(f.writeSpeed("30 ft., Climb 20 ft.", "Swim", 10), "30 ft., Swim 10 ft., Climb 20 ft.");
assert.equal(f.writeSpeed("30 ft., Swim 10 ft.", "Swim", 0), "30 ft.");
assert.equal(f.speedOf("30 ft., Swim 10 ft.", "Walk"), 30);
assert.equal(f.writeSense("Passive Perception 12", "Darkvision", 60), "Darkvision 60 ft., Passive Perception 12");
assert.equal(f.writeSense("Darkvision 60 ft., Passive Perception 12", "Darkvision", 0), "Passive Perception 12");
assert.equal(f.toggleLang("Common; telepathy 60 ft.", "Elvish"), "Common, Elvish; telepathy 60 ft.");
assert.equal(f.toggleLang("None", "Common"), "Common");
assert.equal(f.writeTele("Common", 120), "Common; telepathy 120 ft.");
assert.ok(!f.languageList([]).includes("Telepathy"));

const mon = () => ({ abil: [10, 14, 12, 10, 13, 8], pb: 3, senses: "Darkvision 60 ft., Passive Perception 11", size: "Large", hp: 30 });
const m = mon();
f.setSkill(m, "Perception", 2); assert.equal(m.skills.Perception, 7); assert.match(m.senses, /Passive Perception 17$/); assert.equal(f.skillLevel(m, "Perception"), 2);
f.setSkill(m, "Perception", 0); assert.match(m.senses, /Passive Perception 11$/);
f.toggleSave(m, "dex"); assert.equal(m.saves.dex, 5); f.toggleSave(m, "dex"); assert.equal(m.saves.dex, undefined);
assert.equal(f.initMode(m), "dex"); f.setInitMode(m, "pb"); assert.equal(m.init, 5); assert.equal(f.initMode(m), "pb");
f.setHitDice(m, 4); assert.equal(m.hpRoll, "4d10 + 4"); assert.equal(m.hp, 26); assert.deepEqual(f.hitDiceOf(m), { n: 4, die: 10 });
assert.equal(f.writeReach("Melee Attack Roll: +5, reach 5 ft. Hit: 6 damage.", 10), "Melee Attack Roll: +5, reach 10 ft. Hit: 6 damage.");
assert.equal(f.writeReach("Ranged Attack Roll: +5, range 80/320 ft.", 100), "Ranged Attack Roll: +5, range 100/320 ft.");
console.log("studiofields ok");
