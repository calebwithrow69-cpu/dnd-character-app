// Level-up celebration: a short confetti burst, a banner and a fanfare. Outside #app, never blocks taps. ASCII only.
import { sfx, buzz } from "./sfx.js";

const COLORS = ["#e8b94a", "#58b3a0", "#7fa8d9", "#b57be6", "#e0674f", "#f3ead3"];
let timer = 0, raf = 0;

export function levelUpFx(level, calm) {
  const old = document.getElementById("lvfx-root"); if (old) old.remove();
  cancelAnimationFrame(raf); clearTimeout(timer);
  const root = document.createElement("div"); root.id = "lvfx-root"; root.setAttribute("aria-hidden", "true");
  root.innerHTML = `<div class="lvfx-banner"><small>Level up</small><b>Level ${level}</b></div>${calm ? "" : '<canvas class="lvfx-cv"></canvas>'}`;
  document.body.appendChild(root);
  sfx("levelup"); buzz([30, 40, 60]);
  const cv = root.querySelector("canvas");
  if (cv && cv.getContext) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext("2d"); g.scale(dpr, dpr);
    const ps = Array.from({ length: 110 }, (_, i) => {
      const side = i % 2 ? 1 : -1, a = -Math.PI / 2 + side * (0.25 + Math.random() * 0.9), s = 6 + Math.random() * 9;
      return { x: w / 2 + side * w * 0.18, y: h * 0.62, vx: Math.cos(a) * s, vy: Math.sin(a) * s, w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: COLORS[i % COLORS.length] };
    });
    const t0 = performance.now(), life = 2200;
    (function frame(now) {
      const t = now - t0; g.clearRect(0, 0, w, h);
      if (t > life) { raf = 0; return; }
      const a = t < life - 500 ? 1 : (life - t) / 500;
      for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.vx *= 0.985; p.r += p.vr; g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
      raf = requestAnimationFrame(frame);
    })(t0);
  }
  timer = setTimeout(() => { root.remove(); cancelAnimationFrame(raf); }, 2400);
}
