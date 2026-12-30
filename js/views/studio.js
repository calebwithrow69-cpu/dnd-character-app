// DM mode Studio tab: make enemies, then change their numbers, weapons and traits, and keep versions of each.
// A new enemy stays on screen until it is saved. A saved enemy is a custom monster, and each change is kept at once.
// The two layouts are separate: studiolaptop.js and studiophone.js. Shared pieces are in studioparts.js. ASCII only.
import { studioState, picked } from "./studioparts.js";
import { laptopStudio } from "./studiolaptop.js";
import { phoneStudio } from "./studiophone.js";

export const WIDE = "(min-width:1100px)";
export function renderStudio(app, s) {
  const g = studioState(s), m = picked(s), wide = typeof matchMedia === "function" && matchMedia(WIDE).matches;
  const html = (wide ? laptopStudio : phoneStudio)(app, s, g, m);
  g.prev = ""; g.enter = ""; g.newVer = ""; // each movement happens once
  return html;
}
