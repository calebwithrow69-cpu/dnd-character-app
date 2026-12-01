// Build Planner page: one card per future level with a chip per choice.
import { esc, ICONS } from "../ui.js";
import { SKILLS, ABILITY_LABEL } from "../rules.js";
import { ASI_FEAT } from "../featfx.js";
import { checkLevels, planEmpty, plannedLevels } from "../buildplan.js";
import { renderBuildsTab, buildsOf } from "./builds.js";

const MAXV = 2;
const lab = x => (SKILLS.find(s => s.id === x) || {}).label || x;
const many = l => l.length > MAXV ? `${l.slice(0, MAXV).join(", ")} +${l.length - MAXV}` : l.join(", ");
export function valueOf(id, e) {
  if (!e) return "";
  switch (id) {
    case "subclass": return e.subclass || "";
    case "style": return e.style || "";
    case "order": return e.order || "";
    case "language": return e.language || "";
    case "asi": return e.feat === ASI_FEAT ? (e.asiSplit === "1" ? [e.a1a, e.a1b].filter(Boolean).map(a => "+1 " + ABILITY_LABEL[a]).join(", ") : e.a2 ? "+2 " + ABILITY_LABEL[e.a2] : "") : e.feat || "";
    case "subgap": return e.gapMode === "dm" ? "Ask the DM" : e.feat || "";
    case "expertise": return many((e.expertise || []).map(lab));
    default: return many(e[id] || []);
  }
}
export function plannerEnv(app) { return { library: app.library, campaign: app.campaign, now: "" }; }
// The plan the page shows: the character's, or the build being edited.
export function planSource(app, c) {
  if (app.plSrc) { const b = buildsOf(app).find(x => x.id === app.plSrc); if (b) return { build: b, plan: { levels: b.levels } }; app.plSrc = null; }
  return { plan: c.plan || { levels: {} } };
}
export function plannerRows(app, c) {
  try { return checkLevels(planSource(app, c).plan, c, plannerEnv(app)); } catch (e) { return []; }
}
const STATE = { ok: "Planned", partial: "Partly", open: "Open", invalid: "Not allowed" };
export function chipsHtml(steps, entry) {
  return steps.map(s => {
    const v = valueOf(s.id, entry);
    const txt = s.status === "invalid" ? `${s.label}: ${s.why}` : v ? `${s.label}: ${v}` : s.label;
    return `<span class="plchip ${s.status}${s.optional ? " opt" : ""}" title="${esc(STATE[s.status])}"><i aria-hidden="true"></i>${esc(txt)}</span>`;
  }).join("");
}
function card(r, plan) {
  const entry = (plan.levels || {})[r.level];
  const chips = chipsHtml(r.steps, entry) + (r.depends ? `<span class="plchip open"><i aria-hidden="true"></i>Needs subclass</span>` : "");
  const state = !r.steps.length ? "No choices" : r.complete ? "Complete" : r.planned ? "Planned" : "Not planned";
  return `<div class="plc ${r.complete ? "done" : r.planned ? "part" : ""} ${r.invalid ? "bad" : ""}">
    <button class="plc-main" data-a="plannerEdit" data-lv="${r.level}" aria-label="Level ${r.level}, ${esc(state)}">
      <span class="plc-h"><b>Level ${r.level}</b><em>${esc(state)}</em></span>
      <span class="plc-chips">${chips || `<span class="sub2">Nothing to choose</span>`}</span>
    </button>
    ${r.planned ? `<button class="btn ghost sm" data-a="plannerClear" data-lv="${r.level}">Clear level</button>` : ""}
  </div>`;
}
export function renderPlannerPage(app) {
  const c = app.char, src = planSource(app, c), plan = src.plan;
  if (c.level >= 20) return `<div class="panel"><div class="panel-head"><h2>Build Planner</h2></div><div class="panel-body"><p class="sub2">Level 20</p></div></div>`;
  const tabs = `<div class="seg pl-tabs" role="group" aria-label="Planner views">${[["plan", "Plan"], ["builds", "Builds"]].map(([k, l]) => `<button data-a="plTab" data-v="${k}" aria-pressed="${(app.plTab || "plan") === k}">${l}</button>`).join("")}</div>`;
  if (!src.build && app.plTab === "builds") return `<div class="plpage">${tabs}${renderBuildsTab(app, c)}</div>`;
  const rows = plannerRows(app, c);
  const planned = plannedLevels(plan).filter(l => l > c.level).length, done = rows.filter(r => r.complete).length, bad = rows.reduce((n, r) => n + r.invalid, 0);
  return `<div class="plpage">
    ${src.build ? "" : tabs}
    <div class="panel"><div class="panel-head"><h2>${ICONS.plan || ""} ${src.build ? esc(src.build.name) : "Build Planner"}</h2>
      ${src.build ? `<button class="btn sm pri" data-a="buildEditDone">Done</button>` : ""}
      ${planEmpty(plan) ? "" : `<button class="btn sm ghost" data-a="plannerClearAll">Clear plan</button>`}</div>
      <div class="panel-body"><div class="plsum"><span><b>${planned}</b> planned</span><span><b>${done}</b> complete</span>${bad ? `<span class="bad"><b>${bad}</b> not allowed</span>` : ""}</div></div></div>
    ${rows.map(r => card(r, plan)).join("")}
  </div>`;
}
