// DM mode Studio tab: make and change monsters. Laptop and desktop only; phones and tablets get a note. The landing list sits
// in the DM frame; Create and Edit go full screen (views/studionew.js for the steps, views/studiolaptop.js for the editor).
// Edit: the stat block is the editor. Make and Merge are side panels (views/studiomake.js). A saved monster is changed in a
// working copy until Save. A book monster is changed in a copy; the book entry stays. Actions and the pointer tools are in
// js/studioacts.js. ASCII only.
import { studioState, picked, viewOf } from "./studioparts.js";
import { laptopStudio } from "./studiolaptop.js";
import * as nw from "./studionew.js";

// A mouse or trackpad as the main pointer, so an iPad does not pass, and room for two panels beside the stat block.
export const WIDE = "(min-width:1000px) and (hover:hover) and (pointer:fine)";
export const isWide = () => typeof matchMedia === "function" && matchMedia(WIDE).matches;
export const fullScreen = s => isWide() && !!viewOf(s);
const note = () => {
  const small = typeof matchMedia === "function" && matchMedia("(pointer:fine)").matches;
  return `<section class="card sw-nope"><h2>${small ? "Window too narrow" : "Studio needs a laptop"}</h2><p>${small ? "Make the window wider." : "Phones and tablets are not supported."}</p></section>`;
};
export function renderStudio(app, s) {
  if (!isWide()) return note();
  const g = studioState(s), view = viewOf(s);
  if (view === "kind" || view === "cat") return nw.create(app, s); // "cat" is a draft kept by 0.5.3
  if (view === "load") return nw.load(app, s);
  if (view === "edit") return laptopStudio(app, s, g, picked(s));
  return nw.landing(s);
}
