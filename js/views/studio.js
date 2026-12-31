// DM mode Studio tab: make and change monsters. Full window, laptop and desktop only; phones and tablets get a note.
// Edit: the stat block is the editor. New and Merge are side panels (js/views/studiomake.js). A saved monster is changed in a
// working copy until Save. A book monster is changed in a copy; the book entry stays. Actions and the pointer tools are in
// js/studioacts.js. The screen is views/studiolaptop.js. ASCII only.
import { studioState, picked } from "./studioparts.js";
import { laptopStudio } from "./studiolaptop.js";

// A mouse or trackpad as the main pointer, so an iPad does not pass, and room for two panels beside the stat block.
export const WIDE = "(min-width:1000px) and (hover:hover) and (pointer:fine)";
export const isWide = () => typeof matchMedia === "function" && matchMedia(WIDE).matches;
const note = () => {
  const small = typeof matchMedia === "function" && matchMedia("(pointer:fine)").matches;
  return `<section class="card sw-nope"><h2>${small ? "Window too narrow" : "Studio needs a laptop"}</h2><p>${small ? "Make the window wider." : "Phones and tablets are not supported."}</p></section>`;
};
export function renderStudio(app, s) {
  if (!isWide()) return note();
  const g = studioState(s);
  return laptopStudio(app, s, g, g.mode === "edit" ? picked(s) : null);
}
