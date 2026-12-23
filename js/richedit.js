// Rich note editor: toolbar commands on the contenteditable page (#nb-doc), selection memory, checklists,
// paste cleaning. The app wires `hooks` (what to do after an edit or a checklist tap). ASCII only.
import { sanitize } from "./richdoc.js";

export const hooks = { edited: () => { }, checked: () => { } };
export const COLORS = ["#000000", "#5F6368", "#B3261E", "#E8710A", "#F9AB00", "#188038", "#1A73E8", "#7B1FA2", "#E91E63", "#FFFFFF"];
export const HIGHLIGHTS = ["#FFF475", "#FBBC04", "#CCFF90", "#A7FFEB", "#CBF0F8", "#AECBFA", "#D7AEFB", "#FDCFE8", "#F28B82", "#E8EAED"];

let saved = null; // last selection range inside the page
const page = () => document.getElementById("nb-doc");
const inPage = n => { const p = page(); return !!(p && n && p.contains(n)); };

export function remember() {
  const sel = getSelection();
  if (sel && sel.rangeCount && inPage(sel.anchorNode)) saved = sel.getRangeAt(0).cloneRange();
}
export function restore() {
  const p = page(); if (!p) return false;
  const sel = getSelection();
  if (!(sel.rangeCount && inPage(sel.anchorNode))) {
    p.focus();
    if (saved && inPage(saved.startContainer)) { sel.removeAllRanges(); sel.addRange(saved); }
    else { const r = document.createRange(); r.selectNodeContents(p); r.collapse(false); sel.removeAllRanges(); sel.addRange(r); }
  }
  return true;
}
const done = () => { remember(); hooks.edited(page()); state(); };

function closest(tag) {
  const sel = getSelection(); let n = sel.anchorNode;
  while (n && n !== page()) { if (n.nodeType === 1 && n.matches(tag)) return n; n = n.parentNode; }
  return null;
}
function block() { return closest("p,h1,h2,h3,li,blockquote,pre"); }

export function run(cmd, val) {
  if (!restore()) return;
  try { document.execCommand("styleWithCSS", false, true); } catch (e) { /* default */ }
  switch (cmd) {
    case "h1": case "h2": case "h3": case "p": {
      const cur = closest("h1,h2,h3"); const want = cmd === "p" ? "p" : cmd;
      document.execCommand("formatBlock", false, cur && cur.tagName.toLowerCase() === want ? "p" : want); break;
    }
    case "quote": document.execCommand("formatBlock", false, closest("blockquote") ? "p" : "blockquote"); break;
    case "code": document.execCommand("formatBlock", false, closest("pre") ? "p" : "pre"); break;
    case "check": toggleChecklist(); break;
    case "clear": document.execCommand("removeFormat"); document.execCommand("formatBlock", false, "p"); break;
    case "color": document.execCommand("foreColor", false, val); break;
    case "highlight": document.execCommand("hiliteColor", false, val); break;
    case "link": document.execCommand("createLink", false, val); break;
    case "hr": document.execCommand("insertHorizontalRule"); break;
    default: document.execCommand(cmd, false, val);
  }
  done();
}

function toggleChecklist() {
  const ul = closest("ul");
  if (ul && ul.classList.contains("cl")) { ul.classList.remove("cl"); ul.querySelectorAll(":scope > li").forEach(li => li.removeAttribute("data-c")); return; }
  if (!ul) document.execCommand("insertUnorderedList");
  const now = closest("ul"); if (!now) return;
  now.classList.add("cl"); now.querySelectorAll(":scope > li").forEach(li => { if (!li.hasAttribute("data-c")) li.setAttribute("data-c", "0"); });
}

// Insert a link on the remembered selection; with nothing selected the address is the text.
export function linkUrl(url) {
  return /^(https?:\/\/|mailto:)/i.test(url.trim()) ? url.trim() : /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(url.trim()) ? "https://" + url.trim() : "";
}
// The selection as text positions: a window redraws the page, so a stored range would point at old nodes.
export function mark() {
  const p = page(); if (!p || !saved || !inPage(saved.startContainer)) return null;
  const upTo = (n, o) => { const r = document.createRange(); r.selectNodeContents(p); r.setEnd(n, o); return r.toString().length; };
  return [upTo(saved.startContainer, saved.startOffset), upTo(saved.endContainer, saved.endOffset)];
}
export function goTo(at) {
  const p = page(); if (!p || !at) return;
  const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), r = document.createRange(); let seen = 0, a = false, b = false;
  r.selectNodeContents(p); r.collapse(false);
  for (let t; (t = w.nextNode()) && !b;) {
    const end = seen + t.length;
    if (!a && (at[0] < end || (at[0] === at[1] && at[0] === end))) { r.setStart(t, at[0] - seen); a = true; }
    if (a && at[1] <= end) { r.setEnd(t, at[1] - seen); b = true; }
    seen = end;
  }
  p.focus(); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); saved = r.cloneRange();
}
export function link(url) {
  const u = linkUrl(url);
  if (!u) return false;
  if (!restore()) return false;
  const sel = getSelection();
  if (sel.isCollapsed) document.execCommand("insertHTML", false, `<a href="${u.replace(/"/g, "%22")}">${u.replace(/</g, "&lt;")}</a>`);
  else document.execCommand("createLink", false, u);
  done(); return true;
}

// What the toolbar shows as on, read from the caret.
export function state() {
  const p = page(); if (!p) return;
  const on = {};
  for (const c of ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList", "justifyLeft", "justifyCenter", "justifyRight", "justifyFull"]) { try { on[c] = document.queryCommandState(c); } catch (e) { on[c] = false; } }
  const ul = closest("ul"); on.check = !!(ul && ul.classList.contains("cl")); if (on.check) on.insertUnorderedList = false;
  on.quote = !!closest("blockquote"); on.code = !!closest("pre");
  const b = block(), h = closest("h1,h2,h3"); on.style = h ? h.tagName.toLowerCase() : "p";
  document.querySelectorAll(".nb-rtb [data-c]").forEach(el => el.setAttribute("aria-pressed", on[el.dataset.c] ? "true" : "false"));
  const sel = document.querySelector(".nb-rtb select[data-c='style']"); if (sel) sel.value = on.style;
  void b;
}

// Checkbox hit area: the left gutter of a checklist item, in the page or in a saved note.
function onClick(e) {
  const li = e.target && e.target.closest && e.target.closest("ul.cl > li");
  if (!li) return;
  const root = li.closest("#nb-doc, #nb-md"); if (!root) return;
  const r = li.getBoundingClientRect(); if (e.clientX - r.left > 30 || e.clientX < r.left - 4) return;
  e.preventDefault();
  li.setAttribute("data-c", li.getAttribute("data-c") === "1" ? "0" : "1");
  if (root.id === "nb-doc") done(); else hooks.checked(root);
}
function onPaste(e) {
  const p = page(); if (!p || !p.contains(e.target)) return;
  e.preventDefault();
  const cd = e.clipboardData; if (!cd) return;
  const html = cd.getData("text/html"), text = cd.getData("text/plain");
  try { document.execCommand("styleWithCSS", false, true); } catch (x) { /* default */ }
  if (html) document.execCommand("insertHTML", false, sanitize(html));
  else document.execCommand("insertText", false, text);
  done();
}
// A new checklist line starts unchecked even when the line it split from was checked.
function onInput(e) {
  const p = page(); if (!p || !p.contains(e.target)) return;
  if (e.inputType === "insertParagraph") { const li = closest("ul.cl > li"); if (li && !li.textContent.trim()) li.setAttribute("data-c", "0"); }
  remember(); hooks.edited(p);
}
let bound = false;
export function init() {
  if (bound) return; bound = true;
  document.addEventListener("selectionchange", () => { if (page()) { remember(); state(); } });
  document.addEventListener("click", onClick);
  document.addEventListener("paste", onPaste, true);
  document.addEventListener("input", onInput);
  // toolbar buttons must not steal the selection
  document.addEventListener("mousedown", e => { if (e.target.closest && e.target.closest(".nb-rtb button")) e.preventDefault(); });
}
