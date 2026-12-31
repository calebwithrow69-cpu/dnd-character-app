// DM mode Studio tab. Make = new enemies from a species, a role and an armor mix. Edit = the stat block is the editor: drag
// numbers, drop weapons, armor and traits on it. Merge = one monster from two (js/reshape.js). A book monster is changed in
// a copy; the book entry stays. A saved monster stores each change at once. Actions and the pointer tools are in
// js/studioacts.js. The layouts are studiolaptop.js and studiophone.js. ASCII only.
import { studioState, picked } from "./studioparts.js";
import { laptopStudio } from "./studiolaptop.js";
import { phoneStudio } from "./studiophone.js";

export const WIDE = "(min-width:1100px)";
export const isWide = () => typeof matchMedia === "function" && matchMedia(WIDE).matches;
export function renderStudio(app, s) {
  const g = studioState(s), m = g.mode === "edit" ? picked(s) : null;
  return (isWide() ? laptopStudio : phoneStudio)(app, s, g, m);
}
