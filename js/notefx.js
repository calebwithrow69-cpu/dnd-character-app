// Saved-note animation: letters from the note fly to the level bar. Short on purpose (under a second),
// never blocks input, and does nothing for reduced motion. ASCII only.
export const MAX_LETTERS = 22, DURATION = 700;

// The letters to throw: distinct-looking characters from the end of the note, capped.
export function pickLetters(text, n = MAX_LETTERS) {
  const out = [], src = String(text || "").replace(/[\s#*_`>\[\]()-]+/g, "");
  if (!src) return out;
  const step = Math.max(1, Math.floor(src.length / n));
  for (let i = src.length - 1; i >= 0 && out.length < n; i -= step) out.push(src[i]);
  return out;
}
const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };

// from: element the letters start inside; to: element they land on. Resolves when the last one lands.
// Resolves false (nothing drawn) when either end is not on screen.
export function flyLetters({ from, to, text, calm }) {
  if (calm || !visible(from) || !visible(to) || typeof document.body.animate !== "function") return Promise.resolve(false);
  let root = document.getElementById("nbfx-root");
  if (!root) { root = document.createElement("div"); root.id = "nbfx-root"; root.setAttribute("aria-hidden", "true"); document.body.appendChild(root); }
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), letters = pickLetters(text);
  const tx = b.left + b.width / 2, ty = b.top + b.height / 2;
  const jobs = letters.map((ch, i) => {
    const el = document.createElement("span"); el.textContent = ch; root.appendChild(el);
    const sx = a.left + 12 + Math.random() * Math.max(0, a.width - 24), sy = a.top + 12 + Math.random() * Math.max(0, Math.min(a.height, 220) - 24);
    const mx = (sx + tx) / 2 + (Math.random() - .5) * 90, my = Math.min(sy, ty) - 30 - Math.random() * 40;
    const delay = Math.round(i * (DURATION * .35 / letters.length)), dur = DURATION - DURATION * .35;
    const anim = el.animate([
      { transform: `translate(${sx}px,${sy}px) scale(1)`, opacity: 1, offset: 0 },
      { transform: `translate(${mx}px,${my}px) scale(1.25)`, opacity: 1, offset: .45 },
      { transform: `translate(${tx}px,${ty}px) scale(.4)`, opacity: .15, offset: 1 }
    ], { duration: dur, delay, easing: "cubic-bezier(.4,.1,.3,1)", fill: "both" });
    return anim.finished.catch(() => { }).then(() => el.remove());
  });
  return Promise.all(jobs).then(() => true);
}
