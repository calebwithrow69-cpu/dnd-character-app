// The opening screen of Studio: counter-turning rings, a percent bar, steps that tick off with real counts, and a stat
// block that draws itself. It is for effect; the work is already done behind it. A click or a key ends it. Reduced motion
// shows nothing. The rings turn only while it is up. ASCII only.
import { esc } from "./ui.js";
import { reducedMotion } from "./motion.js";

const MS = 3000;
let done = null;
export const endLoading = () => { if (done) done(); };
// Always moves forward: faster and slower by turns, never stopped.
export const progress = x => x + 0.04 * Math.sin(x * 4 * Math.PI);
const ring = (r, cls) => `<circle class="${cls}" cx="60" cy="60" r="${r}"/>`;
const sketch = () => {
  const bar = (w, i, cls = "") => `<i class="${cls}" style="width:${w}%;animation-delay:${i * 150}ms"></i>`;
  return `<div class="sw-draw" aria-hidden="true">${bar(62, 0, "head")}${bar(40, 1)}${bar(100, 2, "rule")}${bar(34, 3)}${bar(48, 4)}
    <span>${[0, 1, 2, 3, 4, 5].map(n => `<b style="animation-delay:${750 + n * 90}ms"></b>`).join("")}</span>${bar(100, 9, "rule")}${bar(88, 10)}${bar(94, 11)}${bar(70, 12)}${bar(82, 13)}</div>`;
};
// steps = [[label, count]]; count may be left out.
export function loading(title, steps) {
  endLoading();
  if (typeof document === "undefined" || reducedMotion()) return;
  const el = document.createElement("div"); el.className = "sw-load"; el.setAttribute("role", "status");
  el.innerHTML = `<div class="sw-loadbox"><div class="sw-rings" aria-hidden="true"><svg viewBox="0 0 120 120">${ring(54, "r1")}${ring(43, "r2")}${ring(32, "r3")}</svg><b>0%</b></div>
    <h2>${esc(title)}</h2><div class="sw-loadbar"><i></i></div>
    <div class="sw-loadcols"><ul>${steps.map(([t, n]) => `<li><span>${esc(t)}</span><em>${n == null ? "OK" : Number(n).toLocaleString("en-US")}</em></li>`).join("")}</ul>${sketch()}</div></div>`;
  const pct = el.querySelector(".sw-rings b"), bar = el.querySelector(".sw-loadbar i"), rows = [...el.querySelectorAll("li")], start = Date.now();
  let frame = 0;
  const step = () => {
    const x = Math.min(1, (Date.now() - start) / MS), v = progress(x);
    pct.textContent = Math.round(v * 100) + "%"; bar.style.transform = `scaleX(${v})`;
    rows.forEach((li, i) => li.classList.toggle("done", v >= (i + 1) / rows.length * 0.92));
    if (x < 1) frame = requestAnimationFrame(step);
  };
  const key = e => { e.preventDefault(); e.stopPropagation(); done(); };
  const timer = setTimeout(() => done(), MS);
  done = () => { done = null; clearTimeout(timer); cancelAnimationFrame(frame); window.removeEventListener("keydown", key, true); el.remove(); };
  el.addEventListener("click", () => done());
  window.addEventListener("keydown", key, true);
  document.body.appendChild(el); step();
}
