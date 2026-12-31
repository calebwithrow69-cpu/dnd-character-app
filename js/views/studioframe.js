// The one frame of every full-screen Studio screen: top bar, tool rail, left panel, workspace, right panel, bottom bar.
// A screen fills the slots; an empty slot is hidden. The classes and data-keep values are what studioacts.js redraws by.
// ASCII only.
import { esc, ICONS } from "../ui.js";

export function shell({ stage = false, exit, title = "", state = "", acts = "", rail = "", shelf = {}, bench = {}, insp = {}, foot = "" }) {
  const slot = (tag, cls, label, x, attrs = "", always = false) => `<${tag} class="${cls}${x.cls ? " " + x.cls : ""}" data-keep="${esc(x.keep || "")}"${attrs} aria-label="${label}"${x.html || always ? "" : " hidden"}>${x.html || ""}</${tag}>`;
  return `<div class="st sw sw-lap${stage ? " sw-stage" : ""}"><div class="sw-bar" role="toolbar" aria-label="Studio"><button class="btn sm ghost" data-a="${exit[0]}">${ICONS.back}${exit[1]}</button><h1 class="sw-title">${esc(title)}</h1>${state}${acts}</div>
    <div class="sw-body"><nav class="sw-rail" aria-label="Tools"${rail ? "" : " hidden"}>${rail}</nav>
    ${slot("aside", "sw-shelf", "Tool", shelf)}
    ${slot("section", "sw-bench", bench.label || "Stat block", bench, bench.drop ? ' data-drop="monster"' : "", true)}
    ${slot("aside", "sw-insp", insp.label || "Selected part", insp)}</div>
    ${foot}</div>`;
}
// The bottom bar when there are no monster numbers to show: [[label, count]].
export const counts = list => `<section class="sw-track sw-foot" aria-label="Totals">${list.map(([l, n]) => `<span>${l} <b>${Number(n).toLocaleString("en-US")}</b></span>`).join("")}</section>`;
