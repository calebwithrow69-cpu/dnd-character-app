// Rich notes: the HTML a note is edited as. Everything stored or shown goes through sanitize(), which keeps a small
// whitelist of tags and style properties and drops the rest. Needs a DOM (browser). ASCII only.
//   note.html  = sanitized document HTML (what the editor shows)
//   note.body  = markdown-style text projection (search, PDF, old app versions)
//   note.n     = plain character count (what level points count)
const OK = new Set(["P", "BR", "H1", "H2", "H3", "STRONG", "EM", "U", "S", "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "CODE", "HR", "A", "SPAN", "SUB", "SUP"]);
const RENAME = { B: "STRONG", I: "EM", STRIKE: "S", DEL: "S", DIV: "P", H4: "H3", H5: "H3", H6: "H3" };
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "LINK", "META", "NOSCRIPT", "TEMPLATE", "SVG", "MATH", "FORM", "INPUT", "BUTTON", "TEXTAREA", "SELECT"]);
const COLOR = /^(#[0-9a-f]{3,8}|rgba?\(\s*[\d.\s,%]+\)|[a-z]{3,20})$/i;
const ALIGN = new Set(["left", "center", "right", "justify"]);
export const MAX_HTML = 600000;

const parse = html => new DOMParser().parseFromString("<body>" + String(html || "").slice(0, MAX_HTML * 2) + "</body>", "text/html").body;

function styleOf(el) {
  const out = [];
  const c = el.style && el.style.color, b = el.style && (el.style.backgroundColor), a = el.style && el.style.textAlign;
  if (c && COLOR.test(c.trim())) out.push("color:" + c.trim());
  if (b && COLOR.test(b.trim())) out.push("background-color:" + b.trim());
  if (a && ALIGN.has(a.trim())) out.push("text-align:" + a.trim());
  return out.join(";");
}
function safeHref(h) { const t = String(h || "").trim(); return /^(https?:\/\/|mailto:)/i.test(t) ? t : ""; }

function walk(src, dst, doc) {
  for (const n of [...src.childNodes]) {
    if (n.nodeType === 3) { dst.appendChild(doc.createTextNode(n.nodeValue)); continue; }
    if (n.nodeType !== 1) continue;
    if (DROP.has(n.tagName)) continue;
    let tag = RENAME[n.tagName] || n.tagName;
    // <font color> from older paste sources becomes a styled span
    if (n.tagName === "FONT") { tag = "SPAN"; }
    if (!OK.has(tag)) { walk(n, dst, doc); continue; }
    const el = doc.createElement(tag.toLowerCase());
    if (tag === "A") { const h = safeHref(n.getAttribute("href")); if (!h) { walk(n, dst, doc); continue; } el.setAttribute("href", h); el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer"); }
    if (tag === "SPAN" || tag === "P" || /^H[1-3]$/.test(tag) || tag === "LI" || tag === "BLOCKQUOTE") {
      let st = styleOf(n);
      if (n.tagName === "FONT" && n.getAttribute("color") && COLOR.test(n.getAttribute("color").trim())) st = "color:" + n.getAttribute("color").trim() + (st ? ";" + st : "");
      if (st) el.setAttribute("style", st);
    }
    if (tag === "UL" && n.classList && n.classList.contains("cl")) el.setAttribute("class", "cl");
    if (tag === "LI" && n.parentNode && n.parentNode.classList && n.parentNode.classList.contains("cl")) el.setAttribute("data-c", n.getAttribute("data-c") === "1" ? "1" : "0");
    walk(n, el, doc);
    if (tag === "SPAN" && !el.getAttribute("style")) { while (el.firstChild) dst.appendChild(el.firstChild); continue; }
    dst.appendChild(el);
  }
}

export function sanitize(html) {
  const body = parse(html), out = document.implementation.createHTMLDocument("").body;
  walk(body, out, out.ownerDocument);
  // a note is blocks: wrap loose inline runs at the top level in paragraphs
  const doc = out.ownerDocument, BL = /^(P|H1|H2|H3|UL|OL|BLOCKQUOTE|PRE|HR)$/;
  let run = null;
  for (const n of [...out.childNodes]) {
    if (n.nodeType === 1 && BL.test(n.tagName)) { run = null; continue; }
    if (n.nodeType === 3 && !n.nodeValue.trim() && !run) { n.remove(); continue; }
    if (!run) { run = doc.createElement("p"); out.insertBefore(run, n); }
    run.appendChild(n);
  }
  const h = out.innerHTML;
  return h.length > MAX_HTML ? h.slice(0, MAX_HTML) : h;
}

// Markdown-style projection of sanitized HTML.
export function toMarkdown(html) {
  const root = parse(html), lines = [];
  const inl = el => [...el.childNodes].map(n => {
    if (n.nodeType === 3) return n.nodeValue;
    if (n.nodeType !== 1) return "";
    const t = n.tagName, x = inl(n);
    if (t === "BR") return "\n";
    if (!x.trim()) return x;
    if (t === "STRONG") return "**" + x + "**";
    if (t === "EM") return "*" + x + "*";
    if (t === "S") return "~~" + x + "~~";
    if (t === "CODE" && n.parentNode.tagName !== "PRE") return "`" + x + "`";
    if (t === "A") return "[" + x + "](" + n.getAttribute("href") + ")";
    return x;
  }).join("");
  const list = (ul, depth) => {
    let i = 0;
    for (const li of [...ul.children]) {
      if (li.tagName !== "LI") continue;
      i++;
      const own = document.createElement("div"); [...li.childNodes].forEach(c => { if (!/^(UL|OL)$/.test(c.tagName || "")) own.appendChild(c.cloneNode(true)); });
      const mark = ul.classList.contains("cl") ? (li.getAttribute("data-c") === "1" ? "- [x] " : "- [ ] ") : ul.tagName === "OL" ? i + ". " : "- ";
      lines.push("  ".repeat(depth) + mark + inl(own).replace(/\n/g, " ").trim());
      [...li.children].forEach(c => { if (/^(UL|OL)$/.test(c.tagName)) list(c, depth + 1); });
    }
  };
  for (const b of [...root.children]) {
    const t = b.tagName;
    if (/^H[1-3]$/.test(t)) lines.push("#".repeat(+t[1]) + " " + inl(b).trim());
    else if (t === "UL" || t === "OL") list(b, 0);
    else if (t === "BLOCKQUOTE") lines.push(inl(b).trim().split("\n").map(l => "> " + l).join("\n"));
    else if (t === "PRE") lines.push("```\n" + b.textContent.replace(/\n$/, "") + "\n```");
    else if (t === "HR") lines.push("---");
    else lines.push(inl(b).replace(/\n+$/, ""));
    if (!/^(UL|OL)$/.test(t)) lines.push("");
    else lines.push("");
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// Characters of readable text (what level points count). One character per paragraph break.
export function plainText(html) {
  const root = parse(html), out = [];
  const go = el => {
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) out.push(n.nodeValue);
      else if (n.nodeType === 1) {
        if (n.tagName === "BR") { out.push("\n"); continue; }
        go(n);
        if (/^(P|H1|H2|H3|LI|BLOCKQUOTE|PRE)$/.test(n.tagName)) out.push("\n");
      }
    }
  };
  go(root);
  return out.join("").replace(/\n+/g, "\n").trim();
}
export const plainLen = html => [...plainText(html)].length;

// An older markdown note, as editor HTML (headings # to h1..h3, task lines to checklist items).
const { renderMdFn } = { renderMdFn: null };
export function fromMarkdown(md, render) {
  const src = String(md || "").trim();
  if (!src) return "";
  const body = parse(render(src));
  body.querySelectorAll("h3,h4,h5").forEach(h => { const k = document.createElement("h" + (+h.tagName[1] - 2)); k.innerHTML = h.innerHTML; h.replaceWith(k); });
  body.querySelectorAll("ul").forEach(ul => {
    const tasks = ul.querySelectorAll(":scope > li.md-task");
    if (!tasks.length) return;
    ul.classList.add("cl");
    tasks.forEach(li => { const done = li.classList.contains("done"), sp = li.querySelector("span"); li.removeAttribute("class"); li.setAttribute("data-c", done ? "1" : "0"); li.innerHTML = sp ? sp.innerHTML : li.textContent; });
  });
  return sanitize(body.innerHTML);
}
void renderMdFn;
