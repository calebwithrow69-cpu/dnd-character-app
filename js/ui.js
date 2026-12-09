// Shared rendering helpers.
import { highlightAreas } from "./spellinfo.js";

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

// ---- Glossary: rules terms that get highlighted in any rules text.
// Filled by the app from the book glossary + data/terms.json.
let GLOSSARY = new Map();      // lowercased name -> {name, text}
let TERM_RE = null;
// Words too common to link on their own. "action" and friends still link inside defined phrases (Magic action, Hit Points).
const SKIP_TERMS = new Set(["adventure", "campaign", "ally", "attitude", "alignment", "action", "magic", "help", "ready", "speed", "save", "push", "slow", "vex", "nick", "sap", "graze", "cleave", "topple", "dash", "hide", "dodge", "darkness"]);
// Plain-word terms that are only linked when written capitalized ("Speed", "Hit Points"), as the 2024 rules do.
const CAP_ONLY = new Set(["speed", "hit points"]);
let TERM_RE_I = null, TERM_RE_C = null, SPELL_RE = null;
const reEsc = n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function setGlossary(entries) {
  GLOSSARY = new Map();
  for (const e of entries) {
    if (!e || !e.name || !e.text) continue;
    for (const n of [e.name, ...(e.aliases || [])]) if (!GLOSSARY.has(n.toLowerCase())) GLOSSARY.set(n.toLowerCase(), { name: e.name, text: e.text });
  }
  const keys = [...GLOSSARY.keys()].sort((a, b) => b.length - a.length);
  const loose = keys.filter(k => SKIP_TERMS.has(k) === false && (k.length >= 5 || k.includes(" "))).map(reEsc);
  const strict = keys.filter(k => CAP_ONLY.has(k) || (SKIP_TERMS.has(k) === false && k.length < 5 && k.includes(" ") === false))
    .map(k => reEsc(k.replace(/\b\w/g, c => c.toUpperCase())));
  TERM_RE_I = loose.length ? new RegExp(`\\b(${loose.join("|")})(s|es)?\\b`, "gi") : null;
  TERM_RE_C = strict.length ? new RegExp(`\\b(${strict.join("|")})(s|es)?\\b`, "g") : null;
  TERM_RE = TERM_RE_I;
}
export function glossaryEntry(name) { return GLOSSARY.get(String(name || "").toLowerCase()) || null; }

// Run `fn` over the text between tags/buttons only, so links never nest or land inside markup.
const outside = (html, fn) => html.split(/(<button[\s\S]*?<\/button>|<[^>]+>)/).map((seg, i) => i % 2 ? seg : fn(seg)).join("");
function linkTerms(escaped, seen) {
  if (!TERM_RE_I && !TERM_RE_C && !SPELL_RE) return escaped;
  const term = (m, base) => {
    const e = GLOSSARY.get(base.toLowerCase());
    if (!e || seen.has(e.name)) return m;
    seen.add(e.name);
    return `<button type="button" class="term" data-term="${esc(e.name)}">${m}</button>`;
  };
  let out = escaped;
  // Spell names first, so "Burning Hands" is the spell and not the Burning condition.
  if (SPELL_RE) out = outside(out, t => t.replace(SPELL_RE, m => {
    const n = SPELLS.get(m.toLowerCase().replace(/&#39;|&#x27;/g, "'")); if (!n || seen.has("spell:" + n)) return m;
    seen.add("spell:" + n);
    return `<button type="button" class="spelllink" data-a="showDetail" data-kind="spell" data-name="${esc(n)}">${m}</button>`;
  }));
  if (TERM_RE_I) out = outside(out, t => t.replace(TERM_RE_I, term));
  if (TERM_RE_C) out = outside(out, t => t.replace(TERM_RE_C, term));
  return out;
}

// Spell names the rules text can link to (set by the app once the rules open).
let SPELLS = new Map();
const SPELL_AMBIGUOUS = new Set(["light", "shield", "command", "message", "sleep", "fear", "haste", "slow", "resistance", "blur", "guidance", "bane", "bless", "heroism", "reach"]);
export function setSpellNames(names) {
  SPELLS = new Map((names || []).map(n => [String(n).toLowerCase(), n]));
  // Spells are Title Case in the rules; match that case exactly, and leave one-word names that are also plain words.
  const pats = [...SPELLS.values()].filter(n => n.length > 3 && !(SPELL_AMBIGUOUS.has(n.toLowerCase()) && !n.includes(" "))).sort((a, b) => b.length - a.length).map(n => reEsc(esc(n)));
  SPELL_RE = pats.length ? new RegExp(`\\b(?:${pats.join("|")})\\b`, "g") : null;
}

// Rules text: paragraphs on blank lines, bold lead-ins ("Darkvision. You…"
// or "Speed: 30 feet"), and the first mention of each glossary term turned
// into a tap/hover definition.

const CELL = /\t+| {2,}/, isRow = l => CELL.test(l.trim());
// A "table" in the book text is a title line, then rows whose cells are split
// by tabs/runs of spaces (or "3rd level: a, b" lines under a "... Spells" title).
function splitTables(p) {
  const ls = p.split("\n"), out = []; let buf = [];
  const flush = () => { if (buf.length) out.push({ t: "text", s: buf.join("\n") }); buf = []; };
  for (let i = 0; i < ls.length; i++) {
    const title = ls[i], n1 = ls[i + 1], n2 = ls[i + 2];
    if (!isRow(title) && n1 !== undefined && isRow(n1) && n2 !== undefined && isRow(n2)) {
      let j = i + 1; const rows = [];
      while (j < ls.length && isRow(ls[j])) rows.push(ls[j++].trim().split(CELL).map(x => x.trim()));
      flush(); out.push({ t: "table", title: title.trim(), head: rows[0], rows: rows.slice(1) }); i = j - 1; continue;
    }
    if (/ Spells$/.test(title) && n1 && /^\d+(st|nd|rd|th) level: /i.test(n1)) {
      let j = i + 1; const rows = [];
      while (j < ls.length && /^\d+(st|nd|rd|th) level: /i.test(ls[j])) { const m = /^(\d+(?:st|nd|rd|th)) level: (.*)$/i.exec(ls[j++]); rows.push([m[1], m[2]]); }
      flush(); out.push({ t: "table", title: title.trim(), head: ["Level", "Spells"], rows }); i = j - 1; continue;
    }
    buf.push(title);
  }
  flush(); return out;
}
function cellHtml(txt, first) {
  if (first) return esc(txt);
  return txt.split(/,\s*/).map(part => {
    const k = part.trim().toLowerCase(), n = SPELLS.get(k) || SPELLS.get(k.replace(/^\w+'s /, ""));
    return n ? `<button type="button" class="spelllink" data-a="showDetail" data-kind="spell" data-name="${esc(n)}">${esc(part.trim())}</button>` : esc(part);
  }).join(", ");
}
function tableHtml(t) {
  const w = Math.max(t.head.length, ...t.rows.map(r => r.length));
  const row = (r, tag) => `<tr>${Array.from({ length: w }, (_, i) => `<${tag}${i === 0 ? ' class="c1"' : ""}>${tag === "th" ? esc(r[i] || "") : cellHtml(r[i] || "", i === 0)}</${tag}>`).join("")}</tr>`;
  return `<div class="rtabwrap"><table class="rtab"><caption>${esc(t.title)}</caption><thead>${row(t.head, "th")}</thead><tbody>${t.rows.map(r => row(r, "td")).join("")}</tbody></table></div>`;
}

// Rules text: paragraphs on blank lines, bold lead-ins ("Darkvision. You…"
// or "Speed: 30 feet"), tables drawn as tables, and the first mention of each
// glossary term turned into a tap/hover definition.
export function formatText(text, { terms = true, areas = false } = {}) {
  const t = String(text || "").trim();
  if (!t) return `<p class="muted">No description in the rules data.</p>`;
  const seen = new Set();
  return t.split(/\n{2,}/).map(para => splitTables(para).map((seg, si) => {
    if (seg.t === "table") return tableHtml(seg);
    let lead = "", body = seg.s;
    // Title Case lead-ins only ("Hop Up.", "Creature Type:"), never an ordinary sentence.
    const m = si === 0 ? /^([A-Z][\w'’()-]*(?: (?:[A-Z0-9][\w'’()-]*|of|the|and|or|to|in|a|an|with|for|on|at)){0,6})([.:])\s+(?=\S)/.exec(seg.s) : null;
    if (m) { lead = m[1] + m[2]; body = seg.s.slice(m[0].length); }
    const fmt = x => { let e = esc(x).replace(/\n/g, "<br>"); if (areas) e = highlightAreas(e); return terms ? linkTerms(e, seen) : e; };
    return `<p>${lead ? `<b class="lead">${esc(lead)}</b> ` : ""}${fmt(body)}</p>`;
  }).join("")).join("");
}

// ---- Condition icons (simple line glyphs, drawn for this app)
const CI = {
  Blinded: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/><path d="M4 4l16 16"/>',
  Charmed: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  Deafened: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/>',
  Frightened: '<path d="M12 3a7 7 0 00-7 7v10l2.3-1.6L9.7 20 12 18.4 14.3 20l2.4-1.6L19 20V10a7 7 0 00-7-7z"/><circle cx="9.5" cy="10" r="1" class="fill"/><circle cx="14.5" cy="10" r="1" class="fill"/>',
  Grappled: '<path d="M7 11V6a1.5 1.5 0 013 0v4M10 10V5a1.5 1.5 0 013 0v5M13 10V6a1.5 1.5 0 013 0v6M16 12V9a1.5 1.5 0 013 0v4a7 7 0 01-7 7h-1a6 6 0 01-5-3l-2-3.5a1.5 1.5 0 012.6-1.5L7 13"/>',
  Incapacitated: '<path d="M12 12a2 2 0 012 2 4 4 0 01-4 4 6 6 0 01-6-6 8 8 0 018-8 10 10 0 0110 10"/>',
  Invisible: '<circle cx="12" cy="6" r="3" stroke-dasharray="2.5 2"/><path d="M5 21v-3a7 7 0 0114 0v3" stroke-dasharray="2.5 2"/>',
  Paralyzed: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  Petrified: '<path d="M7 4h10l4 6-4 10H7L3 10z"/><path d="M3 10h18M9 4l3 6 3-6M12 10v10"/>',
  Poisoned: '<path d="M12 3s6 6.6 6 11a6 6 0 01-12 0c0-4.4 6-11 6-11z"/><path d="M10 14h.01M14 14h.01M10 17.5h4"/>',
  Prone: '<circle cx="5" cy="15" r="2"/><path d="M8 16h10l3-3M8 16l4 4"/><path d="M3 21h18"/>',
  Restrained: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>',
  Stunned: '<path d="M12 3l1.6 3.4L17 7l-2.5 2.4.6 3.6L12 11.4 8.9 13l.6-3.6L7 7l3.4-.6z"/><path d="M5 18h14M8 21h8"/>',
  Unconscious: '<path d="M4 6h6l-6 7h6M13 12h5l-5 6h5"/>',
  Exhaustion: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 10v4M5 10v4"/>'
};
export function conditionIcon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" class="cicon">${CI[name] || '<circle cx="12" cy="12" r="8"/>'}</svg>`;
}

// One row in a picker: the choose button plus an (i) that expands what it does.
const PICK_ICON = [[/spell|cantrip/i, "bolt", "blue"], [/mastery|weapon/i, "sword", "amber"], [/feat|style/i, "book", "feat"], [/condition/i, "flag", "red"], [/option|pick/i, "star", "amber"]];
// One short preview of rules text for a row; CSS clamps it to two lines. Display only, never reworded.
export function snipOf(text) {
  return String(text || "").replace(/[*_#|>]/g, "").replace(/\s+/g, " ").trim().slice(0, 260);
}
export function infoRow({ key, action, data = {}, title, sub = "", pressed = false, disabled = false, open = false, detail = "", badge = "", lead = "", snip = "" }) {
  if (!lead) { const m = PICK_ICON.find(x => x[0].test(action) || x[0].test(key || "")) || [0, "star", "faint"]; lead = `<span class="k-ic" style="--rc:var(--${m[2]})">${ICONS[m[1]] || ""}</span>`; }
  const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ");
  return `<div class="inforow ${open ? "open" : ""}">
    <div class="inforow-top">
      <button class="optcard" data-a="${action}" ${attrs} aria-pressed="${pressed}" ${disabled ? "disabled" : ""}>
        ${lead}<span class="grow"><b>${esc(title)}</b>${sub ? `<span>${sub}</span>` : ""}${snip && !open ? `<span class="sp-snip">${esc(snip)}</span>` : ""}</span>${badge}
      </button>
      <button class="infobtn" data-a="toggleInfo" data-key="${esc(key)}" aria-expanded="${open}" aria-label="What ${esc(title)} does">${open ? ICONS.close : ICONS.info}</button>
    </div>
    ${open ? `<div class="about">${detail}</div>` : ""}
  </div>`;
}

// ---- Shared list kit (the Play Mode look): group header + row with icon tile, name, caption, detail line, status, actions.
// tone: amber | green | blue | feat | red | faint (colours the icon tile and the left edge).
export function kGroup(title, count = "", { tone = "faint", sticky = false } = {}) {
  return `<h3 class="k-gh ${sticky ? "stick" : ""}" style="--rc:var(--${tone})"><span>${esc(title)}</span>${count !== "" ? `<span class="ct">${esc(String(count))}</span>` : ""}</h3>`;
}
export function kRow({ icon = "", glyph = "", tone = "faint", title, titleHtml = "", cap = "", capHtml = "", sub = "", subHtml = "", status = "", mainAttrs = "", actions = "", extra = "", off = false, cls = "", why = "", snip = "" }) {
  const ic = icon || glyph ? `<span class="k-ic">${icon || esc(glyph)}</span>` : "";
  const main = `<span class="k-nm"><h4>${titleHtml || esc(title)}</h4>${cap || capHtml ? `<span class="k-cap">${capHtml || esc(cap)}</span>` : ""}${snip ? `<span class="sp-snip">${esc(snip)}</span>` : ""}</span>`
    + `<span class="k-sm">${subHtml || esc(sub)}</span>${status ? `<span class="k-st">${status}</span>` : ""}`;
  return `<div class="k-row ${off ? "off" : ""} ${cls}" style="--rc:var(--${tone})">
    ${mainAttrs ? `<button class="k-main ${ic ? "" : "noic"}" ${mainAttrs}>${ic}${main}</button>` : `<div class="k-main ${ic ? "" : "noic"}">${ic}${main}</div>`}
    ${actions ? `<span class="k-go">${actions}</span>` : ""}${extra ? `<div class="k-extra">${extra}</div>` : ""}${why ? `<span class="k-why">${esc(why)}</span>` : ""}</div>`;
}

let toastTimer = null;
export function toast(msg, opts = {}) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.innerHTML = "";
  el.append(document.createTextNode(msg));
  if (opts.action) {
    const b = document.createElement("button");
    b.className = "toast-act"; b.textContent = opts.action;
    b.onclick = () => { el.classList.remove("show"); opts.onAction && opts.onAction(); };
    el.append(b);
  }
  el.classList.toggle("has-act", !!opts.action);
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), opts.action ? 5500 : 2600);
}

// d = optional soft fill drawn under the outline (class du), so a shape has a body at small sizes.
const svg = (p, d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d ? `<path class="du" d="${d}"/>` : ""}${p}</svg>`;
export const ICONS = {
  swap: svg('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
  ration: svg('<path d="M3.5 15.5c0-4 3.8-7 8.5-7s8.5 3 8.5 7v2.5h-17z"/><path d="M8.5 12.5l1.2 2.2M12.5 11.5l1.2 2.2M16 12.8l.9 1.8"/>'),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="1.5" class="fill"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z" class="fill"/>'),
  back: svg('<path d="M15 18l-6-6 6-6"/>'),
  dice: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.3" class="fill"/><circle cx="16" cy="16" r="1.3" class="fill"/><circle cx="12" cy="12" r="1.3" class="fill"/>'),
  stats: svg('<path d="M5 20V10M12 20V4M19 20v-7"/>'),
  char: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-3.8 3.7-6 7.5-6s6.7 2.2 7.5 6"/>', 'M12 4a4 4 0 100 8 4 4 0 000-8z'),
  spell: svg('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>'),
  gear: svg('<path d="M6 7h12l-1 13H7L6 7zM9 7V5a3 3 0 016 0v2"/>'),
  book: svg('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z"/><path d="M4 19a2 2 0 012-2h13"/>', 'M6 3h13v16H6a2 2 0 00-2 2V5a2 2 0 012-2z'),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16v4z"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  cap: svg('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.6V16c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.4M22 9v6"/>', 'M2 9l10-5 10 5-10 5z'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 015.2.9c0 1.8-2.6 2.3-2.6 4M12 17.2h.01"/>', 'M12 3a9 9 0 100 18 9 9 0 000-18z'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
  sword: svg('<path d="M20 4L11.1 15.1 8.9 12.9z"/><path d="M7.2 11.2l5.6 5.6M9.9 14.1L6 18M5.8 18.2l-1.4 1.4"/>', 'M20 4L11.1 15.1 8.9 12.9z'),
  home: svg('<path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M5.5 10v10h13V10M10 20v-5h4v5"/>', 'M5.5 10L12 4.5l6.5 5.5v10h-13z'),
  loadout: svg('<path d="M9 7V5.5a3 3 0 0 1 6 0V7"/><rect x="5" y="7" width="14" height="14" rx="3.5"/><path d="M5 13h14M10 13v3h4v-3"/>'),
  more: svg('<circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/>'),
  bolt: svg('<path d="M13 2L4 14h6l-1 8 9-12h-6z" class="fill"/>'),
  flask: svg('<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/>'),
  shield: svg('<path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z"/>', 'M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z'),
  ring: svg('<circle cx="12" cy="14" r="6"/><path d="M9 7l3-4 3 4"/>'),
  skull: svg('<path d="M12 3.5c-4.4 0-7.5 3-7.5 7 0 2.4 1.1 4 2.5 5v3.5h2.5V17h5v2h2.5v-3.5c1.4-1 2.5-2.6 2.5-5 0-4-3.1-7-7.5-7z"/><circle cx="9" cy="11.5" r="1.4"/><circle cx="15" cy="11.5" r="1.4"/>'),
  tool: svg('<path d="M14.5 6.5a4 4 0 00-5.2 5.2L4 17l3 3 5.3-5.3a4 4 0 005.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z"/>'),
  speech: svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  scroll: svg('<path d="M6 4h10a2 2 0 012 2v12a2 2 0 002 2H8a2 2 0 01-2-2V4zM6 4a2 2 0 00-2 2v2h4"/>'),
  download: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
  notes: svg('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', 'M6 3h9l4 4v14H6z'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  sort: svg('<path d="M8 5v14M4.5 15.5L8 19l3.5-3.5M16 19V5M12.5 8.5L16 5l3.5 3.5"/>'),
  list: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
  cart: svg('<path d="M3 4h2.5l2 11h10l2-8H7"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/>'),
  heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>', 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeoff: svg('<path d="M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.7A17 17 0 0 0 2 12s4 7 10 7a9.5 9.5 0 0 0 4-.9"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  coin: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>'),
  plan: svg('<path d="M4 19c4 0 3-7 8-7s4-7 8-7"/><circle cx="4" cy="19" r="1.6"/><circle cx="20" cy="5" r="1.6"/>'),
  rec: svg('<circle cx="12" cy="9" r="5.5"/><path d="M9.3 14l-1.6 7 4.3-2.5 4.3 2.5-1.6-7M9.6 9l1.7 1.7 3.2-3.2"/>'),
  star: svg('<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/>', 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6L3.3 9.3l6.1-.7z'),
  bow: svg('<path d="M6 3c8 2 12 7 12 9s-4 7-12 9M6 3v18M6 12h14M16 8l4 4-4 4"/>'),
  flag: svg('<path d="M6 21V4M6 5h11l-2 4 2 4H6"/>', 'M6 5h11l-2 4 2 4H6z'),
  power: svg('<path d="M12 3v8M6.3 6.7a8 8 0 1011.4 0"/>'),
  grip: svg('<circle cx="9" cy="6" r="1.4" class="fill"/><circle cx="15" cy="6" r="1.4" class="fill"/><circle cx="9" cy="12" r="1.4" class="fill"/><circle cx="15" cy="12" r="1.4" class="fill"/><circle cx="9" cy="18" r="1.4" class="fill"/><circle cx="15" cy="18" r="1.4" class="fill"/>')
};

// Top bar. `actions` = [{a, icon, label}] buttons on the right.
export function topbar(title, sub, { back, backLabel, actions = [] } = {}) {
  return `<header class="topbar"><div class="wrap row">
    ${back ? (backLabel ? `<button class="btn sm" data-a="${back}">${ICONS.back}<span>${esc(backLabel)}</span></button>` : `<button class="iconbtn" data-a="${back}" aria-label="Back">${ICONS.back}</button>`) : ""}
    <div class="grow"><h1>${esc(title)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>
    ${actions.map(x => `<button class="iconbtn" data-a="${x.a}"${x.id ? ` data-id="${esc(x.id)}"` : ""} aria-label="${esc(x.label)}">${ICONS[x.icon]}</button>`).join("")}
    <button class="iconbtn" data-a="helpOpen" aria-label="Help">${ICONS.cap}</button>
    ${actions.some(x => x.a === "openSettings") ? "" : `<button class="iconbtn" data-a="openSettings" aria-label="Settings">${ICONS.settings}</button>`}
  </div></header>`;
}

export function empty(title, body) {
  return `<div class="empty"><h3>${esc(title)}</h3><p>${esc(body)}</p></div>`;
}

export function modalShell(title, body, footer = "", cls = "") {
  return `<div class="modal-back" data-a="closeModalBackdrop">
    <div class="modal ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h2>${esc(title)}</h2>
        <button class="iconbtn" data-a="closeModal" aria-label="Close">${ICONS.close}</button></div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ""}
    </div></div>`;
}

// Bottom sheet rows (the one list look for every "More" and per-item action sheet): sheetRow = one action, sheetFold = a folded group.
export function sheetRow(label, a, o = {}) {
  const { sub = "", icon = "", attrs = "", cls = "" } = o;
  return `<button class="bsr press${cls ? " " + cls : ""}" data-a="${a}" ${attrs}>${icon ? `<span class="bsr-ic">${icon}</span>` : ""}<span class="bsr-t"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span><i class="bsr-go" aria-hidden="true"></i></button>`;
}
export function sheetFold(title, rows) { return `<details class="bsf"><summary>${esc(title)}</summary>${rows}</details>`; }
export function sheetShell(title, body) { return modalShell(title, `<div class="bs">${body}</div>`, "", "bsm"); }

// Today's date on this device, YYYY-MM-DD, for file names.
export function dateStamp(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

export function searchBox(query, value, placeholder) {
  return `<div class="search">${ICONS.search}<input class="f" type="search" data-query="${query}" value="${esc(value || "")}" placeholder="${esc(placeholder)}" autocomplete="off"></div>`;
}

export function platform() {
  const ua = navigator.userAgent || "";
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const inApp = /FBAN|FBAV|Instagram|Messenger|Line\/|Snapchat|wv\)/.test(ua);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
  return { ios, android, inApp, standalone, desktop: !ios && !android };
}

// Icons for effect chips that are not conditions (conditions use conditionIcon).
const FXI = {
  active: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  conc: '<circle cx="12" cy="12" r="3"/><path d="M12 4a8 8 0 018 8M12 20a8 8 0 01-8-8"/>',
  spell: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z"/>',
  custom: '<path d="M5 12h14M12 5v14"/>'
};
export const fxIcon = k => `<svg viewBox="0 0 24 24" aria-hidden="true" class="cicon">${FXI[k] || FXI.custom}</svg>`;

// Bookmark-style toggle for the hotbar: outline when off, filled with a pop when on.
const BM_ICON = '<svg class="bmi" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10a1 1 0 011 1V21l-6-4.2L6 21V4.5a1 1 0 011-1z"/></svg>';
export function hotbarToggle(c, kind, ref, name, withLabel) {
  const key = kind + ":" + ref, on = (c.hotbar || []).some(h => h.kind + ":" + (h.id || h.name) === key);
  const data = (kind === "spell" || kind === "ability") ? `data-name="${esc(ref)}"` : `data-id="${esc(ref)}"`;
  return `<button class="${withLabel ? "btn sm" : "iconbtn"} bm ${on ? "on" : ""}" data-a="toggleHotbar" data-kind="${kind}" ${data} data-pop="bm:${esc(key)}" aria-pressed="${on}" aria-label="${on ? "Remove " : "Add "}${esc(name)}${on ? " from" : " to"} hotbar" title="${on ? "On your hotbar (tap to remove)" : "Add to hotbar"}">${BM_ICON}${withLabel ? `<span>${on ? "On hotbar" : "Add"}</span>` : ""}</button>`;
}



// The one Recommended badge: same icon and look on feats, subclasses, species and backgrounds.
export const recBadge = (text = "Recommended", full = "") => `<span class="recbadge"${full ? ` aria-label="${esc(full)}"` : ""}>${ICONS.rec}<b>${esc(text)}</b></span>`;

// Tab banner: the one "extra system lives here" strip at the top of Gear, Spells and Sheet.
// Same markup as the Shop banner; only the action, icon and title change.
export function tabBanner(action, icon, title) {
  return `<button class="shopban amb press" data-a="${action}"><span class="sb-ic">${icon}</span><span class="sb-t"><b>${title}</b><i>Tap to open<span class="sb-go" aria-hidden="true">\u203a</span></i></span></button>`; // copy-ok: owner's wording
}
