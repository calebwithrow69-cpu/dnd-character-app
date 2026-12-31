// The opening screen of Studio: a short bar with the steps, shown when Studio goes full screen. It is for effect; the work
// is already done behind it. A click or a key ends it. Reduced motion shows nothing. ASCII only.
import { esc } from "./ui.js";
import { reducedMotion } from "./motion.js";

const MS = 1400;
let done = null;
export const endLoading = () => { if (done) done(); };
export function loading(title, steps) {
  endLoading();
  if (typeof document === "undefined" || reducedMotion()) return;
  const el = document.createElement("div"); el.className = "sw-load"; el.setAttribute("role", "status");
  el.innerHTML = `<div class="sw-loadbox"><h2>${esc(title)}</h2><div class="sw-loadbar"><i style="animation-duration:${MS}ms"></i></div>
    <ul>${steps.map((t, i) => `<li style="animation-delay:${Math.round(i * MS * 0.75 / steps.length)}ms">${esc(t)}</li>`).join("")}</ul></div>`;
  const key = e => { e.preventDefault(); e.stopPropagation(); done(); };
  const timer = setTimeout(() => done(), MS);
  done = () => { done = null; clearTimeout(timer); window.removeEventListener("keydown", key, true); el.remove(); };
  el.addEventListener("click", () => done());
  window.addEventListener("keydown", key, true);
  document.body.appendChild(el);
}
