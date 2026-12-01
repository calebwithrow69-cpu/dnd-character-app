// Dead characters through storage: save, list, backup, restore, trash, delete. In-memory localStorage.
import assert from "assert";
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => void mem.set(k, String(v)), removeItem: k => void mem.delete(k) };
const store = await import("../js/store.js");
const { trashAdd, trashTake, trashList } = await import("../js/trash.js");
const { die, revive, splitLife } = await import("../js/lifestate.js");
const base = (id, name, o = {}) => ({ id, name, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, class: "Druid", species: "Human", level: 3, hp: { cur: 5, max: 20, temp: 0 }, deathSaves: { success: 0, fail: 0 }, ...o });
const put = c => store.saveCharacter(store.normalize(c, null));
put(base("a", "Alive")); 
put(base("b", "Brammick", { hp: { cur: 0, max: 20, temp: 0 }, dead: { cause: "Ogre", at: "2026-11-02", words: "Mara" } }));
put(base("l", "Limbo", { hp: { cur: 0, max: 20, temp: 0 }, deathSaves: { success: 0, fail: 3 } }));
// listing: dead are kept, limbo is settled
let s = splitLife(store.listCharacters());
assert.deepEqual(s.living.map(c => c.name), ["Alive"]); assert.deepEqual(s.dead.map(c => c.name).sort(), ["Brammick", "Limbo"]);
assert.equal(store.getCharacter("l").dead.cause, "");
// normalize keeps the record and the history
const n = store.normalize(die(base("n", "Ned"), { cause: "Fall" }), null);
assert(n.dead && n.deathLog.length === 1 && n.deathLog[0].cause === "Fall");
const r = revive(n); const n2 = store.normalize(JSON.parse(JSON.stringify(r)), null);
assert(!n2.dead && n2.deathLog.length === 1 && n2.deathLog[0].revived && n2.hp.cur === 1);
// damaged or hostile data cannot break it
const bad = store.normalize(base("x", "Hostile", { dead: "yes", deathLog: [null, 5, { cause: 7, at: 3 }] }), null);
assert(bad.dead === null && bad.deathLog.length === 1 && bad.deathLog[0].cause === "7");
// backup round trip
const text = JSON.stringify(store.backupPayload());
mem.clear();
for (const c of store.parseImport(text)) put(c);
s = splitLife(store.listCharacters());
assert.equal(s.dead.length, 2); assert.equal(s.dead.find(c => c.name === "Brammick").dead.words, "Mara");
// single-character backup of a dead character
const one = store.parseImport(JSON.stringify(store.backupPayload(["b"])));
assert.equal(one.length, 1); assert.equal(one[0].dead.cause, "Ogre");
// delete to trash and restore keeps the death
const b = store.getCharacter("b"); trashAdd(b); store.deleteCharacter("b");
assert(!store.getCharacter("b")); assert.equal(trashList().length, 1);
const back = trashTake("b"); put(back); assert.equal(store.getCharacter("b").dead.cause, "Ogre");
console.log("graveyard ok");
