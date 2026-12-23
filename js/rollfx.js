// Particle effects for the roll overlays (roll stage and roll card): one canvas, one particle list.
// Natural 20 and natural 1 effects, plus one short burst for each damage type. No state outside this file.
// ASCII only in this file: use \u escapes for symbols.
let cv = null, parts = [], raf = 0;
const R = (a, b) => a + Math.random() * (b - a);

export function setCanvas(c) { cv = c; }
export function fit() { if (!cv) return; const r = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * r; cv.height = innerHeight * r; cv.getContext("2d").setTransform(r, 0, 0, r, 0, 0); }
export function clear() { parts = []; if (cv) cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); }
export function active() { return parts.length > 0; }

function loop() {
  if (!cv) { raf = 0; return; }
  const g = cv.getContext("2d");
  g.clearRect(0, 0, innerWidth, innerHeight); g.globalCompositeOperation = "lighter";
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 60 && p.y > -80);
  parts.forEach(p => {
    p.life--; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy; p.r += p.spin; p.s += p.grow || 0;
    g.save(); g.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.6)); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.strokeStyle = p.c;
    const k = p.kind;
    if (k === "spark" || k === "ember") { g.beginPath(); g.arc(0, 0, Math.max(0.1, p.s), 0, 6.3); g.fill(); }
    else if (k === "conf") { g.globalCompositeOperation = "source-over"; g.fillRect(-p.s, -p.s * 0.5, p.s * 2, p.s); }
    else if (k === "ring") { g.lineWidth = 2; g.beginPath(); g.arc(0, 0, Math.max(0.1, p.s), 0, 6.3); g.stroke(); }
    else if (k === "streak") { g.rotate(-p.r); g.lineWidth = Math.max(1, p.w || 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(-p.vx * 3, -p.vy * 3); g.stroke(); }
    else if (k === "bubble") { g.globalCompositeOperation = "source-over"; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, Math.max(0.1, p.s), 0, 6.3); g.stroke(); }
    else if (k === "wisp") { g.globalCompositeOperation = "source-over"; g.beginPath(); g.arc(0, 0, Math.max(0.1, p.s), 0, 6.3); g.fill(); }
    else if (k === "flake") { g.globalCompositeOperation = "source-over"; g.beginPath(); g.moveTo(0, -p.s); g.lineTo(p.s * 0.6, 0); g.lineTo(0, p.s); g.lineTo(-p.s * 0.6, 0); g.closePath(); g.fill(); }
    else { g.globalCompositeOperation = "source-over"; g.beginPath(); g.moveTo(0, -p.s); g.lineTo(p.s * 0.7, p.s * 0.8); g.lineTo(-p.s * 0.8, p.s * 0.5); g.closePath(); g.fill(); g.strokeStyle = "rgba(255,90,70,.6)"; g.lineWidth = 1; g.stroke(); }
    g.restore();
  });
  raf = parts.length ? requestAnimationFrame(loop) : 0;
  if (!raf) g.clearRect(0, 0, innerWidth, innerHeight);
}
export function spawn(list) { parts.push(...list); if (!raf) raf = requestAnimationFrame(loop); }
const P = (o) => Object.assign({ kind: "spark", x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0.97, s: 2, r: 0, spin: 0, life: 40, max: 40, c: "#fff" }, o);

export function burst20(pt) {
  const { x, y } = pt, L = [], gold = ["#FFD768", "#FFF1B8", "#FFBB33", "#FF9A00", "#fff"], cols = ["#FFD768", "#FFB020", "#FF7A59", "#8EE3C8", "#FFF1B8", "#B79CFF"];
  const n = innerWidth < 700 ? 110 : 190, k = innerWidth < 700 ? 90 : 150;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 15; L.push(P({ kind: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 0.14, drag: 0.975, s: 1.5 + Math.random() * 3.5, life: 70 + Math.random() * 90, max: 160, c: gold[i % 5] })); }
  for (let i = 0; i < k; i++) L.push(P({ kind: "conf", x: Math.random() * innerWidth, y: -20 - Math.random() * 300, vx: (Math.random() - 0.5) * 3, vy: 1 + Math.random() * 3, g: 0.05, drag: 0.995, s: 3 + Math.random() * 5, r: Math.random() * 6, spin: (Math.random() - 0.5) * 0.3, life: 220 + Math.random() * 120, max: 340, c: cols[i % cols.length] }));
  spawn(L);
}
export function burst1(pt) {
  const { x, y } = pt, L = [];
  for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 11; L.push(P({ kind: "shard", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, g: 0.45, drag: 0.985, s: 5 + Math.random() * 13, r: Math.random() * 6, spin: (Math.random() - 0.5) * 0.4, life: 100 + Math.random() * 60, max: 160, c: ["#3a0b0b", "#6a1410", "#1a0505", "#8a1c14"][i % 4] })); }
  for (let i = 0; i < 60; i++) L.push(P({ kind: "ember", x: Math.random() * innerWidth, y: innerHeight + Math.random() * 60, vx: (Math.random() - 0.5) * 1.2, vy: -1 - Math.random() * 2.6, g: -0.004, drag: 0.999, s: 1 + Math.random() * 2.6, life: 150 + Math.random() * 120, max: 270, c: ["#ff5a2a", "#ff2a1a", "#ffa030"][i % 3] }));
  spawn(L);
}
export function cracks(svg, c) {
  const w = innerWidth, h = innerHeight; svg.setAttribute("viewBox", "0 0 " + w + " " + h); let d = "";
  const mk = (x, y, a, len, depth) => {
    let p = "M" + x.toFixed(0) + " " + y.toFixed(0), cx = x, cy = y;
    for (let s = 0; s < len; s++) { a += (Math.random() - 0.5) * 0.9; const l = 24 + Math.random() * 46; cx += Math.cos(a) * l; cy += Math.sin(a) * l; p += " L" + cx.toFixed(0) + " " + cy.toFixed(0); if (depth < 2 && Math.random() < 0.35) d += mk(cx, cy, a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), Math.max(2, len - 3), depth + 1); }
    return '<path d="' + p + '" pathLength="1"/>';
  };
  for (let i = 0; i < 11; i++) d += mk(c.x, c.y, i / 11 * 6.283 + Math.random() * 0.4, 8 + Math.floor(Math.random() * 6), 0);
  svg.innerHTML = d;
  svg.querySelectorAll("path").forEach((p, i) => { p.style.animationDelay = (i % 11) * 28 + "ms"; });
}
export function shake(cls) { const a = document.getElementById("app"); if (!a) return; a.classList.remove("rs-shake", "rs-shake20"); void a.offsetWidth; a.classList.add(cls); setTimeout(() => a.classList.remove(cls), 700); }
export function bannerText(el, txt) { el.textContent = ""; txt.split("").forEach((ch, i) => { const s = document.createElement("span"); s.style.animationDelay = i * 48 + "ms"; s.textContent = ch === " " ? "\u00a0" : ch; el.appendChild(s); }); }

// One short burst when a damage row lands. fx comes from damagetypes.TYPES[type].fx; color is the row tint.
export function typeBurst(fx, pt, color) {
  const { x, y } = pt, L = [], c = color || "#fff";
  const radial = (n, v0, v1, o) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = R(v0, v1); L.push(P(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c }, typeof o === "function" ? o(i) : o))); } };
  if (fx === "flame") { for (let i = 0; i < 38; i++) L.push(P({ kind: "ember", x: x + R(-14, 14), y: y + R(-4, 10), vx: R(-1.2, 1.2), vy: R(-4.2, -1.4), g: -0.03, drag: 0.985, s: R(2.5, 6), life: R(34, 64), max: 64, c: ["#FF5A1F", "#FF8A3D", "#FFC14D", "#FFE08A"][i % 4] })); }
  else if (fx === "spark") { radial(34, 5, 16, () => ({ kind: "streak", w: R(1, 2.6), g: 0.1, drag: 0.9, life: R(10, 24), max: 24, c: ["#FFF7A8", "#FFE45C", "#fff", "#9FD6FF"][Math.floor(Math.random() * 4)], r: 0 })); }
  else if (fx === "snow") { for (let i = 0; i < 30; i++) L.push(P({ kind: "flake", x: x + R(-26, 26), y: y + R(-18, 6), vx: R(-1.4, 1.4), vy: R(-2.2, 0.6), g: 0.06, drag: 0.985, s: R(2.5, 6), r: R(0, 6), spin: R(-0.1, 0.1), life: R(50, 90), max: 90, c: ["#CFF0FF", "#8EDCFF", "#fff"][i % 3] })); }
  else if (fx === "bubble") { for (let i = 0; i < 20; i++) L.push(P({ kind: "bubble", x: x + R(-22, 22), y: y + R(-6, 12), vx: R(-0.6, 0.6), vy: R(-2.4, -0.8), g: -0.01, drag: 0.99, s: R(2, 7), grow: 0.04, life: R(40, 76), max: 76, c })); }
  else if (fx === "wisp") { for (let i = 0; i < 24; i++) L.push(P({ kind: "wisp", x: x + R(-18, 18), y: y + R(-6, 12), vx: R(-0.7, 0.7), vy: R(-1.8, -0.5), g: -0.01, drag: 0.99, s: R(3, 8), grow: 0.1, life: R(46, 84), max: 84, c: ["rgba(120,70,170,.55)", "rgba(60,20,90,.55)", "rgba(176,137,214,.45)"][i % 3] })); }
  else if (fx === "rays") { radial(26, 4, 12, () => ({ kind: "spark", g: 0, drag: 0.93, s: R(1.4, 3.6), life: R(24, 46), max: 46, c: ["#FFD768", "#FFF1B8", "#fff"][Math.floor(Math.random() * 3)] })); L.push(P({ kind: "ring", x, y, s: 6, grow: 3.4, drag: 1, life: 24, max: 24, c: "#FFE9A8" })); }
  else if (fx === "ring") { for (let i = 0; i < 3; i++) L.push(P({ kind: "ring", x, y, s: 4 + i * 4, grow: 2.6 + i * 0.7, drag: 1, life: 30 + i * 6, max: 36 + i * 6, c })); radial(10, 2, 7, { kind: "spark", g: 0, drag: 0.94, s: 2, life: 26, max: 26 }); }
  else if (fx === "streak") { const a0 = R(-0.8, -0.2); for (let i = 0; i < 4; i++) L.push(P({ kind: "streak", x: x + R(-10, 10), y: y + R(-10, 10), vx: Math.cos(a0) * 11, vy: Math.sin(a0 + 1.1) * 11, w: R(2, 3.4), drag: 0.9, life: 14, max: 14, c: "#fff" })); radial(12, 3, 9, { kind: "spark", g: 0.1, drag: 0.93, s: 1.6, life: 22, max: 22 }); }
  else if (fx === "dust") { for (let i = 0; i < 20; i++) L.push(P({ kind: "wisp", x: x + R(-16, 16), y: y + R(0, 12), vx: R(-2.2, 2.2), vy: R(-1.4, 0.2), g: 0.02, drag: 0.95, s: R(3, 7), grow: 0.12, life: R(30, 52), max: 52, c: "rgba(196,164,120,.5)" })); }
  else if (fx === "heal") { for (let i = 0; i < 24; i++) L.push(P({ kind: "ember", x: x + R(-24, 24), y: y + R(-4, 14), vx: R(-0.4, 0.4), vy: R(-2.4, -0.8), g: -0.02, drag: 0.99, s: R(1.8, 4), life: R(40, 70), max: 70, c: ["#7BE0A6", "#C8FFE0", "#fff"][i % 3] })); }
  if (L.length) spawn(L);
}
