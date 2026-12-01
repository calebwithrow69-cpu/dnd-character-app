// Edit layout. Phone: preset, then a list with up/down and Shown/Hidden. Laptop: a scaled page preview with two columns, drag cards, Full/Half, hidden blocks on the side.
import { esc, ICONS } from "../ui.js";
import { layoutOf, PRESETS, BLOCKS, plan, fullOf, weightOf } from "../sheetlayout.js";

export const laptop = () => typeof matchMedia === "function" && matchMedia("(min-width:1100px) and (pointer:fine)").matches;
const GRIP = `<svg viewBox="0 0 12 18" width="10" height="16" fill="currentColor"><circle cx="3" cy="3" r="1.5"/><circle cx="9" cy="3" r="1.5"/><circle cx="3" cy="9" r="1.5"/><circle cx="9" cy="9" r="1.5"/><circle cx="3" cy="15" r="1.5"/><circle cx="9" cy="15" r="1.5"/></svg>`;

const presetRow = (lay, cls) => `<div class="field"><label>Preset</label><div class="sl-presets ${cls}">${PRESETS.map(p =>
  `<button class="optcard" data-a="slPreset" data-v="${p.id}" aria-pressed="${lay.preset === p.id && !lay.custom}"><span class="grow"><b>${esc(p.label)}</b><span>${esc(p.about)}</span></span></button>`).join("")}</div></div>`;

function phoneBody(lay, by) {
  return `<div class="stack">${presetRow(lay, "")}
    <div class="field"><label>Blocks${lay.custom ? " \u00b7 custom" : ""}</label><div class="sl-list">${lay.blocks.map((x, i) => {
      const b = by[x.id];
      return `<div class="sl-row ${x.on ? "" : "off"}"><span class="sl-nm"><b>${esc(b.label)}</b><span>${esc(b.about)}</span></span>
        <button class="iconbtn" data-a="slMove" data-id="${x.id}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="Move ${esc(b.label)} up">${ICONS.up || "\u25b2"}</button>
        <button class="iconbtn" data-a="slMove" data-id="${x.id}" data-dir="1" ${i === lay.blocks.length - 1 ? "disabled" : ""} aria-label="Move ${esc(b.label)} down">${ICONS.down || "\u25bc"}</button>
        <button class="chipbtn" data-a="slToggle" data-id="${x.id}" aria-pressed="${x.on}">${x.on ? "Shown" : "Hidden"}</button></div>`;
    }).join("")}</div></div></div>`;
}

function card(b, by, col) {
  const d = by[b.id], full = fullOf(b);
  return `<div class="le-card ${full ? "full" : ""}" draggable="true" tabindex="0" data-le-card="${b.id}" data-col="${col || ""}" style="--h:${weightOf(b.id)}" aria-label="${esc(d.label)}, ${full ? "full width" : col === "r" ? "right column" : "left column"}">
    <span class="le-grip" aria-hidden="true">${GRIP}</span><span class="le-nm"><b>${esc(d.label)}</b><span>${esc(d.about)}</span></span>
    <button class="chipbtn" data-a="leFull" data-id="${b.id}" aria-label="${esc(d.label)} width: ${full ? "Full" : "Half"}">${full ? "Full" : "Half"}</button>
    <button class="iconbtn" data-a="leHide" data-id="${b.id}" aria-label="Hide ${esc(d.label)}">${ICONS.close}</button></div>`;
}

function laptopBody(lay, by) {
  const rows = plan(lay.blocks), on = lay.blocks.filter(b => b.on), last = on.length ? on[on.length - 1].id : "";
  const band = r => {
    const bandLast = [...r.l, ...r.r].sort((a, b) => b.o - a.o)[0].id;
    return `<div class="le-band">${["l", "r"].map(c => `<div class="le-col" data-col="${c}">${r[c].map(b => card(b, by, c)).join("")}<div class="le-zone" data-le-zone data-col="${c}" data-ref="${r[c].length ? r[c][r[c].length - 1].id : bandLast}"></div></div>`).join("")}</div>`;
  };
  const off = lay.blocks.filter(b => !b.on);
  return `<div class="stack">${presetRow(lay, "wide")}
    <div class="le-wrap">
      <div class="le-page" aria-label="Page preview">${rows.map(r => r.full ? card(r.full, by, "") : band(r)).join("")}<div class="le-zone end" data-le-zone data-ref="${last}"></div></div>
      <aside class="le-pal" data-le-pal aria-label="Hidden blocks"><h3>Hidden</h3>${off.length ? off.map(b => `<div class="le-hid" draggable="true" data-le-card="${b.id}" data-col="">
        <span class="le-grip" aria-hidden="true">${GRIP}</span><span class="le-nm"><b>${esc(by[b.id].label)}</b></span><button class="chipbtn" data-a="leShow" data-id="${b.id}" aria-label="Show ${esc(by[b.id].label)}">Show</button></div>`).join("") : `<p class="muted small">None</p>`}</aside>
    </div></div>`;
}

export function layoutModal(app) {
  const lay = layoutOf(app.prefs), by = Object.fromEntries(BLOCKS.map(b => [b.id, b])), wide = laptop();
  return { title: "Sheet layout", body: wide ? laptopBody(lay, by) : phoneBody(lay, by), cls: wide ? "layed" : "",
    foot: `<button class="btn" data-a="slReset">Reset</button><button class="btn pri" data-a="closeModal">Done</button>` };
}
