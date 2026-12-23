// Feature picks on the Features tab: a Choices panel and the pick window (see js/featpicks.js).
import { esc } from "../ui.js";
import { picksOf, pending, optionOf } from "../featpicks.js";

const FREE = o => o && o.free;

// One panel above the feature list: every pick group with its state and a Choose button.
export function picksPanel(app, c) {
  const groups = picksOf(app.library, c);
  if (!groups.length) return "";
  const rows = groups.map(g => {
    const state = g.need > 0 && !g.optional ? "need" : "ok";
    return `<div class="rowline fpk ${state}"><span class="nm"><b>${esc(g.label || g.key)}</b><span class="sub2">${esc(g.feature)} \u00b7 ${g.have.length}/${g.n}${g.have.length ? " \u00b7 " + esc(g.have.map(v => String(v).replace(/^.*: /, "")).join(", ")) : ""}</span></span>
      <button class="btn sm ${state === "need" ? "pri" : ""}" data-a="fpOpen" data-key="${esc(g.key)}">${state === "need" ? "Choose" : "Change"}</button></div>`;
  }).join("");
  return `<div class="panel"><div class="panel-head"><h2>Choices</h2></div><div class="panel-body flush">${rows}</div></div>`;
}

// The pick window. m.key = group key, m.sel = working list (copied from the character on open).
export function renderPickModal(app, c, m) {
  const g = picksOf(app.library, c).find(x => x.key === m.key);
  if (!g) return { title: "Choices", body: `<p class="muted">Nothing to choose.</p>`, foot: `<button class="btn pri" data-a="closeModal">Close</button>` };
  const sel = m.sel || [], full = sel.length >= g.n;
  const q = String(m.q || "").toLowerCase();
  const opts = g.options.filter(o => !q || (o.v + " " + (o.text || "")).toLowerCase().includes(q));
  const on = o => FREE(o) ? sel.filter(s => s.startsWith(o.v + ": ")) : sel.includes(o.v) ? [o.v] : [];
  const card = o => {
    const mine = on(o), picked = mine.length > 0;
    const body = `<span class="grow"><b>${esc(o.v)}</b>${o.text ? `<span>${esc(o.text.length > 700 ? o.text.slice(0, 697) + "..." : o.text)}</span>` : ""}</span>`;
    if (FREE(o)) {
      return `<div class="optcard fpo ${picked ? "on" : ""}">${body}
        ${mine.map(s => `<button class="chipbtn" data-a="fpDrop" data-v="${esc(s)}" aria-label="Remove ${esc(s)}">${esc(s.slice(o.v.length + 2))} \u00d7</button>`).join("")}
        ${full ? "" : `<span class="fpadd"><input class="fpfree" data-fpfree="${esc(o.v)}" maxlength="40" placeholder="${esc(o.free)}" aria-label="${esc(o.free)}"><button class="btn sm" data-a="fpAddFree" data-v="${esc(o.v)}">Add</button></span>`}</div>`;
    }
    return `<button class="optcard fpo" data-a="fpToggle" data-v="${esc(o.v)}" aria-pressed="${picked}" ${!picked && full && g.n > 1 ? "disabled" : ""}>${body}</button>`;
  };
  const head = `<p class="sub2">${esc(g.feature)} \u00b7 ${sel.length}/${g.n}${g.change ? " \u00b7 " + esc(g.change) : ""}</p>
    ${g.options.length > 12 ? `<div class="field"><input id="fp-q" data-fpq="1" value="${esc(m.q || "")}" placeholder="Search" aria-label="Search options"></div>` : ""}`;
  return { title: g.label || g.key, body: `<div class="stack">${head}<div class="fplist">${opts.map(card).join("") || `<p class="muted">No match.</p>`}</div></div>`,
    foot: `<button class="btn ghost" data-a="closeModal">Cancel</button>${g.optional ? `<button class="btn" data-a="fpClear">Clear</button>` : ""}<button class="btn pri" data-a="fpSave">Save${g.n > 1 ? ` ${sel.length}/${g.n}` : ""}</button>` };
}

export { pending, optionOf };
