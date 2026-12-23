// Builds tab of the Build Planner and its windows: save, apply, export, import, rename, delete.
import { esc, ICONS } from "../ui.js";
import * as B from "../builds.js";
import { plannerEnv, chipsHtml } from "./planner.js";

export function buildsOf(app) { if (!app.builds) app.builds = B.load(); return app.builds; }
export function presetsOf(app) { return B.presets(app.library); }
export function findBuild(app, id) { return buildsOf(app).find(x => x.id === id) || presetsOf(app).find(x => x.id === id); }
const span = b => !b.for.from ? "No levels" : b.for.from === b.for.to ? `Level ${b.for.from}` : `Levels ${b.for.from}-${b.for.to}`;
const meta = b => [b.for.class, b.for.subclass, span(b)].filter(Boolean).join(" \u00b7 ");

function row(b, c) {
  return `<div class="plc ${b.for.class === c.class ? "" : "bad"}"><button class="plc-main" data-a="buildOpen" data-id="${esc(b.id)}">
      <span class="plc-h"><b>${esc(b.name)}</b><em>${b.src === "imported" ? "Imported" : b.src === "preset" ? "Preset" : "Mine"}</em></span>
      <span class="sub2">${esc(meta(b))}</span>${b.blurb ? `<span class="sub2">${esc(b.blurb)}</span>` : ""}</button></div>`;
}
export function renderBuildsTab(app, c) {
  const tab = app.bldTab === "browse" ? "browse" : "mine";
  const seg = `<div class="seg pl-tabs" role="group" aria-label="Build lists">${[["mine", "Mine"], ["browse", "Browse"]].map(([k, l]) => `<button data-a="bldTab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join("")}</div>`;
  if (tab === "browse") {
    const list = presetsOf(app).sort((x, y) => (y.for.class === c.class) - (x.for.class === c.class) || x.name.localeCompare(y.name));
    return `${seg}${list.map(b => row(b, c)).join("") || `<div class="shop-empty">${ICONS.plan}<span>No presets</span></div>`}`;
  }
  const list = buildsOf(app), hasPlan = !!c.plan && Object.keys(c.plan.levels || {}).some(l => +l > c.level);
  const acts = `<div class="ld-acts"><button class="btn sm pri" data-a="buildNew">${ICONS.plus}<span>New build</span></button><button class="btn sm" data-a="buildSaveOpen" ${hasPlan ? "" : "disabled"}>Save plan as build</button><button class="btn sm" data-a="buildImportOpen">Import</button></div>`;
  return `${seg}${acts}${list.map(b => row(b, c)).join("") || `<div class="shop-empty">${ICONS.plan}<span>No builds</span></div>`}`;
}

export function renderBuildView(app, c, m) {
  const b = findBuild(app, m.id);
  if (!b) return { title: "Build", body: "", foot: `<button class="btn" data-a="closeModal">Close</button>` };
  const r = B.report(b, c, plannerEnv(app));
  const issues = [!r.classOk ? `<p class="small lrwarn" role="alert">Built for ${esc(b.for.class)}. This character is a ${esc(c.class)}.</p>` : "", r.subclassNote ? `<p class="small lrwarn">${esc(r.subclassNote)}</p>` : "",
    r.taken.length ? `<p class="sub2">Already reached: ${r.taken.map(l => "Level " + l).join(", ")}</p>` : ""].join("");
  const ST = { new: "New", replace: "Replaces your plan", same: "Same" };
  const rows = r.rows.map(x => `<div class="plc ${x.status === "replace" ? "part" : ""}"><div class="plc-main"><span class="plc-h"><b>Level ${x.level}</b><em>${ST[x.status]}</em></span><span class="plc-chips">${chipsHtml(x.steps, x.entry)}</span></div></div>`).join("");
  const drop = r.dropped.length ? `<h4>Left out</h4>${r.dropped.map(d => `<div class="rowline"><span class="nm">Level ${d.level}</span><span class="sub2" style="text-align:right">${esc(d.step === "level" ? "" : d.step + ": ")}${esc(d.why)}</span></div>`).join("")}` : "";
  const mine = b.src !== "preset";
  const tools = `<div class="btnrow">${mine ? `<button class="btn sm ghost" data-a="buildEdit" data-id="${esc(b.id)}" ${r.classOk ? "" : "disabled"}>Edit levels</button>` : `<button class="btn sm ghost" data-a="buildKeep" data-id="${esc(b.id)}">Save copy</button>`}<button class="btn sm ghost" data-a="buildExportOpen" data-id="${esc(b.id)}">Export</button>${mine ? `<button class="btn sm ghost" data-a="buildRenameOpen" data-id="${esc(b.id)}">Rename</button><button class="btn sm ghost danger" data-a="buildDelAsk" data-id="${esc(b.id)}">Delete</button>` : ""}</div>`;
  return { title: b.name, body: `<p class="sub2">${esc(meta(b))}</p>${issues}${rows || `<p class="sub2">Nothing to apply</p>`}${drop}${tools}`,
    foot: `<button class="btn" data-a="closeModal">Close</button><button class="btn pri" data-a="buildApply" data-id="${esc(b.id)}" ${r.classOk && r.n ? "" : "disabled"}>Apply</button>` };
}
export function renderBuildSave(app, c) {
  return { title: "Save build", body: `<div class="field"><label for="f-bname">Name</label><input id="f-bname" class="f" maxlength="30" value="${esc(c.class + " build")}" autocomplete="off"></div>`,
    foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="buildSave">Save</button>` };
}
export function renderBuildRename(app, c, m) {
  const b = buildsOf(app).find(x => x.id === m.id);
  return { title: "Rename build", body: `<div class="field"><label for="f-bren">Name</label><input id="f-bren" class="f" maxlength="30" value="${esc(b ? b.name : "")}" autocomplete="off"></div>`,
    foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="buildRename" data-id="${esc(m.id)}">Save</button>` };
}
export function renderBuildExport(app, c, m) {
  const b = findBuild(app, m.id);
  return { title: `Export ${b ? b.name : ""}`, body: `<textarea id="b-code" class="f" rows="5" readonly style="width:100%;font-family:monospace;font-size:.75rem">${esc(b ? B.encode(b) : "")}</textarea>`,
    foot: `<button class="btn" data-a="buildExportSave" data-id="${esc(m.id)}">Save file</button><button class="btn pri" data-a="buildExportCopy">Copy code</button>` };
}
export function renderBuildImport(app, c, m) {
  return { title: "Import build", body: `<div class="field"><label for="b-imp">Code or file</label><textarea id="b-imp" class="f" rows="4" style="width:100%;font-family:monospace;font-size:.75rem" placeholder="CRB1.">${esc(m.text || "")}</textarea></div>
    <label class="btn block" style="text-align:center">Choose file<input type="file" accept=".json,application/json,text/plain" data-b-file hidden></label>
    ${m.error ? `<p class="small lrwarn" role="alert">${esc(m.error)}</p>` : ""}`,
    foot: `<button class="btn" data-a="closeModal">Cancel</button><button class="btn pri" data-a="buildImportGo">Import</button>` };
}
