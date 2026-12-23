// Favorites in Play and the 12 px text floor. Pure Node: node tests/favorites.test.mjs
import assert from "assert";
import fs from "fs";
import { favRef, favIndex, hitOf } from "../js/play.js";

const sword = { id: "w:a1", weaponId: "a1", type: "attack", name: "Longsword", sub: "+7 to hit \u00b7 1d8+4 slashing" };
const wisp = { id: "s:Starry Wisp", type: "spell", level: 0, name: "Starry Wisp", sub: "+8 ranged spell attack \u00b7 2d8 radiant" };
const bolt = { id: "s:Guiding Bolt", type: "spell", level: 1, name: "Guiding Bolt", sub: "+8 ranged spell attack \u00b7 4d6 radiant" };
const potion = { id: "i:p1", type: "item", name: "Potion of Healing" };
const rage = { id: "f:Rage", type: "feature", name: "Rage" };
const c = { hotbar: [{ kind: "spell", name: "Starry Wisp" }, { kind: "attack", id: "a1" }, { kind: "ability", name: "Rage" }, { kind: "item", id: "p1" }] };

assert.deepEqual([wisp, sword, rage, potion].map(e => favIndex(c, e)), [0, 1, 2, 3], "every kind resolves, in the player's order");
assert.equal(favIndex(c, bolt), -1);
assert.equal(favIndex({}, sword), -1, "no hotbar");
assert.equal(favRef({ id: "std:dash", type: "std", name: "Dash" }), null, "standard actions cannot be favorites");
assert.equal(favRef({ id: "x:swap", type: "attack", name: "Swap weapon" }), null);
assert.deepEqual([sword, wisp, bolt, potion].map(hitOf), [7, 8, null, null], "only repeatable attacks rank by bonus");
assert.equal(hitOf({ type: "attack", sub: "\u22121 to hit" }), -1);

const css = fs.readFileSync(new URL("../css/styles.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const small = [...css.matchAll(/font(?:-size)?:\s*(?:italic )?(?:\d{3} |bold )?(0?\.\d+)rem/g)].filter(m => +m[1] < 0.75);
assert.equal(small.length, 0, "text under .75rem: " + small.slice(0, 5).map(m => m[0]).join(", "));
console.log("favorites: ok");
