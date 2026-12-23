// The window for an extradimensional container (Bag of Holding, Portable Hole, Handy Haversack, Efficient Quiver).
// Each kind has its own look (class st-<kind>); the markup is the same. ASCII only.
import { esc } from "../ui.js";
import { kindOf, usage, stashOf, checkPut, compFor } from "../containers.js";
import { unitWeight, qtyOf, fmtLb } from "../weights.js";
import { slotOf } from "../gear.js";

// Small drawn emblem per kind (decoration; aria-hidden).
const ART = {
  holding: `<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M30 28q30-18 60 0l8 40q-38 14-76 0z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M34 30q26 12 52 0" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="60" cy="46" r="8" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor"><circle cx="24" cy="14" r="1.6"/><circle cx="98" cy="10" r="1.2"/><circle cx="108" cy="30" r="1.6"/><circle cx="12" cy="40" r="1.2"/><circle cx="60" cy="8" r="1.4"/></g></svg>`,
  hole: `<svg viewBox="0 0 120 80" aria-hidden="true"><ellipse cx="60" cy="40" rx="48" ry="22" fill="none" stroke="currentColor" stroke-width="2.2"/><ellipse cx="60" cy="42" rx="34" ry="14" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".7"/><ellipse cx="60" cy="44" rx="20" ry="7" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"/></svg>`,
  haversack: `<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M34 22h52v50H34z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M34 22q26-14 52 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M34 46h-10v22h10M86 46h10v22H86" fill="none" stroke="currentColor" stroke-width="2"/><path d="M50 40h20v10H50z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
  quiver: `<svg viewBox="0 0 120 80" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2"><path d="M30 70V30l8-6 8 6v40z"/><path d="M52 70V20l8-6 8 6v50z"/><path d="M74 70V10l8-6 8 6v60z"/></g></svg>`
};

const unitLabel = (cp, v) => cp.unit === "n" ? `${Math.round(v)}${cp.cap == null ? "" : ` / ${cp.cap}`}` : `${fmtLb(v)}${cp.cap == null ? "" : ` / ${cp.cap} lb`}`;

function gauge(cp) {
  const pct = cp.cap == null ? Math.min(100, cp.used > 0 ? 8 : 0) : Math.min(100, Math.round(cp.used / cp.cap * 100));
  return `<div class="st-gauge ${cp.over ? "over" : pct >= 85 ? "near" : ""}" role="img" aria-label="${esc(cp.label)} ${esc(unitLabel(cp, cp.used))}"><i style="width:${pct}%"></i></div>`;
}

export function stashBody(app, c, it) {
  const u = usage(it); if (!u) return "";
  const list = stashOf(it);
  const comps = u.comps.map(cp => {
    const rows = list.filter(s => s.comp === cp.id).map(s => {
      const q = qtyOf(s.item), w = unitWeight(s.item);
      return `<div class="st-row"><span class="st-nm"><b>${esc(s.item.name)}</b>${q > 1 ? ` <i>\u00d7${q}</i>` : ""}</span><span class="w">${w == null ? "\u2013" : fmtLb(w * q)}</span>
        <span class="btnrow">${q > 1 ? `<button class="btn sm" data-a="stashTake" data-id="${esc(it.id)}" data-sid="${esc(s.id)}" data-n="1">Take 1</button>` : ""}<button class="btn sm" data-a="stashTake" data-id="${esc(it.id)}" data-sid="${esc(s.id)}" data-n="all">Take out</button></span></div>`;
    }).join("");
    return `<section class="st-comp"><div class="st-ch"><b>${esc(cp.label)}</b>${cp.hint ? `<small>${esc(cp.hint)}</small>` : ""}<span>${esc(unitLabel(cp, cp.used))}</span></div>${gauge(cp)}${rows || `<p class="st-empty">Empty</p>`}</section>`;
  }).join("");
  return `<div class="stash st-${u.kind.id}"><div class="st-hero"><span class="st-art">${ART[u.kind.id] || ""}</span>
      <div><b>${esc(u.kind.label)}</b><span>${u.count} item${u.count === 1 ? "" : "s"} \u00b7 ${fmtLb(u.lb)}${u.unknown ? " +" : ""} inside</span><span>Carried weight: ${fmtLb(unitWeight(it) ?? 0)}</span></div></div>
    ${comps}
    ${u.kind.destroys ? `<p class="st-warn">${esc(u.kind.destroys)}</p>` : ""}
    <div class="btnrow st-act">${list.length ? `<button class="btn sm" data-a="stashTakeAll" data-id="${esc(it.id)}">Take all out</button>` : ""}<button class="btn sm pri" data-a="stashAdd" data-id="${esc(it.id)}">Put in</button></div></div>`;
}

// Bag items that can be put in, with what happens if the container can't take them.
export function stashAddBody(app, c, it) {
  const k = kindOf(it);
  const opts = c.inventory.filter(x => x.id !== it.id && !slotOf(c, x.id) && qtyOf(x) > 0);
  const row = x => {
    const q = qtyOf(x), r = checkPut(it, x, q), one = checkPut(it, x, 1);
    if (!compFor(k, x)) return "";
    const flag = r.risk === "nest" ? `<span class="tag red">Destroys both</span>` : r.risk === "overload" ? `<span class="tag red">Overloads</span>` : !r.ok ? `<span class="tag">${esc(r.why || "Won't fit")}</span>` : "";
    const comp = k.comps.find(z => z.id === compFor(k, x)), free = usage(it).comps.find(z => z.id === comp.id).free;
    const fit = comp.unit === "n" && free != null ? Math.min(q, free) : q;
    const go = (n, label) => `<button class="btn sm" data-a="stashPut" data-id="${esc(it.id)}" data-item="${esc(x.id)}" data-n="${n}">${label}</button>`;
    const btns = [q > 1 && fit > 1 && fit < q ? go(fit, `Put ${fit}`) : "", q > 1 && one.ok ? go(1, "Put 1") : "", r.ok ? go("all", q > 1 ? "Put all" : "Put in") : fit >= 1 && q === 1 ? "" : ""].join("");
    return `<div class="st-pick"><span class="grow"><b>${esc(x.name)}</b><span>${q > 1 ? "\u00d7" + q : "1"}</span> ${flag}</span><span class="btnrow">${btns}</span></div>`;
  };
  const rows = opts.map(row).filter(Boolean).join("");
  return `<div class="stash st-${k.id}"><p class="lab">From your bag</p>${rows || `<p class="st-empty">Nothing in the bag fits.</p>`}</div>`;
}
