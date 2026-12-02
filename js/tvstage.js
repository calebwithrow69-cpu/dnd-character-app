// The table screen's motion: after each draw, compare every creature with the last draw of the same screen and play what changed
// (hit reaction by damage type, floating number, bar drain, heal glow). Draws are plain markup (views/dmview.js); this only adds
// classes and short-lived elements. ASCII only.
import { change, hitFresh, hitPower, hitClass, typeColor, normType } from "./tvfx.js";

const seen = {}; // per screen ("tv" or "prev"): { hp: {id: {cur, temp, max}}, seq, active: [{id, t0, ch, type, pw, boss}] }
const LIFE = 1500; // ms an effect stays on screen
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function later(fn, ms) { setTimeout(fn, ms); }
function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

function barMove(bar, fromPct, toPct, dmg) {
  const fill = bar.querySelector(":scope > i"), trail = bar.querySelector(":scope > s"); if (!fill) return;
  fill.style.transition = "none"; fill.style.width = fromPct + "%";
  if (trail) { trail.style.transition = "none"; trail.style.width = (dmg ? fromPct : toPct) + "%"; }
  void bar.offsetWidth;
  fill.style.transition = ""; fill.style.width = toPct + "%";
  if (trail) { trail.style.transition = ""; trail.style.width = toPct + "%"; }
}

// Draw one effect. `age` is how long it has already been running: a redraw in the middle of an effect rebuilds the markup, so the
// effect is drawn again from the same point (a negative animation delay) instead of being cut off.
function playOn(host, pic, ch, type, pw, age) {
  const col = ch.kind === "heal" ? "#5fe08a" : typeColor(type), delay = "-" + age + "ms", left = Math.max(60, LIFE - age);
  const sh = pic && pic.querySelector(".vsh");
  if (sh && ch.kind === "dmg" && age < 1000) { const cls = hitClass(type); sh.style.setProperty("--pw", String(pw)); sh.style.animationDelay = delay; restart(sh, cls); later(() => sh.classList.remove(cls), 1000 - age); }
  if (!pic) return;
  const num = document.createElement("b"); num.className = "vfloat" + (ch.kind === "heal" ? " heal" : "");
  num.style.setProperty("--c", col); num.style.setProperty("--pw", String(pw)); num.style.animationDelay = delay; num.textContent = (ch.kind === "heal" ? "+" : "-") + ch.n;
  pic.appendChild(num); later(() => num.remove(), left);
  if (age < 900) { const o = document.createElement("i"); o.className = "vfxo " + (ch.kind === "heal" ? "vfxo-heal" : hitClass(type).replace("hit-", "vfxo-")); o.style.setProperty("--c", col); o.style.animationDelay = delay; const box = document.createElement("div"); box.className = "vfxbox"; box.appendChild(o); pic.appendChild(box); later(() => box.remove(), 900 - age); }
  if (age < 400) { host.classList.add("vrock"); later(() => host.classList.remove("vrock"), 400 - age); }
}

// `hit` = the latest hit event of the running fight (or null). Call after every draw.
export function runTvFx(hit, root = document) {
  root.querySelectorAll(".vstage[data-fxk]").forEach(stage => {
    const k = stage.dataset.fxk, st = seen[k] || (seen[k] = { hp: null, seq: 0, active: [] }), first = !st.hp, now = Date.now();
    const nextHp = {}, rows = stage.querySelectorAll("[data-id][data-max]");
    const fresh = !first && hitFresh(hit, st.seq, now);
    rows.forEach(el => {
      const id = el.dataset.id; if (nextHp[id]) return;
      const cur = { cur: +el.dataset.cur, temp: +el.dataset.temp || 0, max: +el.dataset.max || 1 }; nextHp[id] = cur;
      const prev = st.hp && st.hp[id], ch = change(prev, cur); if (!ch || calm()) return;
      const type = fresh && hit.id === id && hit.kind === ch.kind ? normType(hit.type) : "";
      const pw = hitPower(ch.n, cur.max), isBoss = el.classList.contains("vbossbar") || el.classList.contains("vboss");
      const fromPct = Math.max(0, Math.min(100, Math.round(100 * prev.cur / prev.max))), toPct = Math.max(0, Math.min(100, Math.round(100 * cur.cur / cur.max)));
      // the boss has a picture block and a bar block that share an id; the other creatures are one card
      st.active = st.active.filter(e => e.id !== id); st.active.push({ id, t0: now, ch, type, pw, boss: isBoss, fresh: true }); // a second hit replaces the effect still showing
      stage.querySelectorAll(`[data-id="${CSS.escape(id)}"]`).forEach(h => { const bar = h.querySelector(".vbar, .vbb"); if (bar) barMove(bar, fromPct, toPct, ch.kind === "dmg"); });
    });
    // draw every effect still running: new ones from the start, older ones from where they were
    st.active = st.active.filter(e => now - e.t0 < LIFE);
    st.active.forEach(e => {
      const age = e.fresh ? 0 : now - e.t0; e.fresh = false;
      stage.querySelectorAll(`[data-id="${CSS.escape(e.id)}"]`).forEach(h => { const pic = h.querySelector(".vpic, .vbossp"); if (pic) playOn(e.boss ? stage : h, pic, e.ch, e.type, e.pw, age); });
    });
    st.hp = nextHp; if (hit && hit.seq > st.seq) st.seq = hit.seq;
  });
}
export const forgetTvFx = () => { Object.keys(seen).forEach(k => delete seen[k]); };
