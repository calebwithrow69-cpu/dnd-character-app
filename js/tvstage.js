// The table screen's motion: after each draw, compare every creature with the last draw of the same screen and play what changed
// (hit reaction by damage type, floating number, bar drain, heal glow). Draws are plain markup (views/dmview.js); this only adds
// classes and short-lived elements. ASCII only.
import { hpHue, change, hitFresh, hitPower, hitClass, typeColor, normType } from "./tvfx.js";
import { playSample, sfx } from "./sfx.js";

const seen = {}; // per screen ("tv" or "prev"): { hp: {id: {cur, temp, max}}, seq, active: [{id, t0, ch, type, pw, boss}] }
const LIFE = 2200; // ms an effect stays on screen
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function later(fn, ms) { setTimeout(fn, ms); }
function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

function barMove(bar, fromPct, toPct, dmg) {
  const fill = bar.querySelector(":scope > i"), trail = bar.querySelector(":scope > s"); if (!fill) return;
  fill.style.transition = "none"; fill.style.width = fromPct + "%"; fill.style.setProperty("--hh", String(hpHue(fromPct)));
  if (trail) { trail.style.transition = "none"; trail.style.width = (dmg ? fromPct : toPct) + "%"; }
  void bar.offsetWidth;
  fill.style.transition = ""; fill.style.width = toPct + "%"; fill.style.setProperty("--hh", String(hpHue(toPct)));
  if (trail) { trail.style.transition = ""; trail.style.width = toPct + "%"; }
}


// ---- big, readable effects. Everything is made of short-lived elements inside the picture block; CSS does the motion.
const R = (a, b) => a + Math.random() * (b - a);
function bit(pic, cls, vars, ms, delay) {
  const e = document.createElement("i"); e.className = cls;
  Object.keys(vars || {}).forEach(k => e.style.setProperty(k, String(vars[k])));
  if (delay) e.style.animationDelay = delay; pic.appendChild(e); later(() => e.remove(), ms); return e;
}
// type -> what it throws on screen. `age` shifts every animation back so a redraw continues instead of restarting.
function bigFx(pic, type, col, pw, age) {
  const d = n => (n - age) + "ms", neg = "-" + age + "ms", n = Math.round(10 + pw * 22);
  if (type === "fire") {
    bit(pic, "vfx-burn", { "--c": col }, 1900, neg);
    for (let i = 0; i < n; i++) bit(pic, "vpt vpt-ember", { "--x": R(4, 96) + "%", "--dx": R(-12, 12) + "%", "--s": R(.5, 1.5) + "em", "--dur": R(.9, 1.7) + "s" }, 2000, "-" + (age - R(0, 500)) + "ms");
  } else if (type === "slashing") {
    const k = pw > .6 ? 3 : pw > .3 ? 2 : 1;
    for (let i = 0; i < k; i++) bit(pic, "vfx-slash", { "--rot": R(-62, -28) + "deg", "--y": (28 + i * 22) + "%", "--c": col }, 1500, "-" + (age - i * 170) + "ms");
    for (let i = 0; i < 8; i++) bit(pic, "vpt vpt-spark", { "--x": R(25, 75) + "%", "--y": R(25, 75) + "%", "--dx": R(-40, 40) + "%", "--dy": R(-40, 40) + "%", "--s": R(.2, .5) + "em", "--dur": ".6s" }, 900, "-" + (age - 120) + "ms");
  } else if (type === "piercing") {
    bit(pic, "vfx-jab", { "--c": col, "--rot": R(-20, 20) + "deg" }, 1400, neg);
    bit(pic, "vfx-puncture", { "--c": col }, 1400, neg);
  } else if (type === "bludgeoning") {
    bit(pic, "vfx-wind", { "--c": col }, 1700, neg);
    bit(pic, "vfx-shock", { "--c": col }, 1700, neg);
    for (let i = 0; i < 12; i++) bit(pic, "vpt vpt-dust", { "--x": R(30, 70) + "%", "--dx": R(-60, 60) + "%", "--dy": R(-30, 10) + "%", "--s": R(.4, 1) + "em", "--dur": R(.6, 1) + "s" }, 1600, "-" + (age - 420) + "ms");
  } else if (type === "cold") {
    for (let i = 0; i < 14; i++) bit(pic, "vpt vpt-flake", { "--x": R(0, 100) + "%", "--dx": R(-10, 10) + "%", "--s": R(.4, 1) + "em", "--dur": R(1, 1.8) + "s" }, 2000, "-" + (age - R(0, 500)) + "ms");
  } else if (type === "lightning") {
    bit(pic, "vfx-bolt", { "--c": col }, 1200, neg);
  } else if (type === "poison" || type === "acid") {
    for (let i = 0; i < 10; i++) bit(pic, "vpt vpt-drip", { "--x": R(10, 90) + "%", "--s": R(.4, .9) + "em", "--dur": R(1, 1.8) + "s", "--c": col }, 2000, "-" + (age - R(0, 400)) + "ms");
  } else if (type === "radiant" || type === "necrotic" || type === "psychic" || type === "force" || type === "thunder") {
    bit(pic, "vfx-ring2", { "--c": col }, 1400, neg);
    for (let i = 0; i < 10; i++) bit(pic, "vpt vpt-spark", { "--x": "50%", "--y": "50%", "--dx": R(-60, 60) + "%", "--dy": R(-60, 60) + "%", "--s": R(.25, .6) + "em", "--dur": ".9s", "--c": col }, 1200, "-" + (age - 60) + "ms");
  }
}

// ---- death: beams out of the picture, cracks, a flash and a burst, the picture gone, then the XP pops up.
function deathFx(host, pic, cfg, age, xp, total, stage) {
  const ms = cfg.ms, d = "-" + age + "ms", sh = pic.querySelector(".vsh");
  pic.classList.add("vdying"); if (sh) { sh.style.animationDelay = d; sh.style.setProperty("--ms", ms + "ms"); sh.classList.add("die-" + cfg.style); }
  const box = document.createElement("div"); box.className = "vdeath dd-" + cfg.style; box.style.setProperty("--ms", ms + "ms"); box.style.setProperty("--dl", d);
  let h = "";
  if (cfg.style === "burst") {
    for (let i = 0; i < 20; i++) h += `<i class="dbeam" style="--a:${i * 18 + R(-6, 6)}deg;--w:${R(.5, 1.4)}em"></i>`;
    h += `<svg class="dcrack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0L44 22 56 38 42 55 58 70 46 100"/><path d="M0 40L24 46 38 40 52 50"/><path d="M100 60L78 56 66 64 52 50"/></svg>`;
    h += `<i class="dflash"></i><i class="dring"></i><i class="dring r2"></i><i class="dring r3"></i>`;
    for (let i = 0; i < 80; i++) h += `<i class="dp" style="--dx:${R(-90, 90)}%;--dy:${R(-90, 90)}%;--s:${R(.3, .9)}em;--t:${R(0, 25)}%"></i>`;
  } else if (cfg.style === "shatter") {
    for (let i = 0; i < 28; i++) h += `<i class="dshard" style="--x:${R(10, 90)}%;--y:${R(10, 90)}%;--dx:${R(-80, 80)}%;--dy:${R(20, 120)}%;--r:${R(-300, 300)}deg;--s:${R(.6, 1.6)}em"></i>`;
    h += `<i class="dflash"></i>`;
  } else { h += `<i class="dflash soft"></i>`; }
  box.innerHTML = h; pic.appendChild(box); later(() => box.remove(), Math.max(60, ms - age));
  if (cfg.xp && xp > 0) {
    const x = document.createElement("div"); x.className = "vxp"; x.style.setProperty("--ms", ms + "ms"); x.style.animationDelay = "-" + age + "ms";
    x.innerHTML = `<b>+${xp} XP</b>${total > xp ? `<span>${total} XP total</span>` : ""}`; (stage || pic).appendChild(x); later(() => x.remove(), Math.max(60, ms - age + 400));
  }
  host.classList.add("vrock"); later(() => host.classList.remove("vrock"), Math.max(60, 600 - age));
  if (stage && age < 300 && stage.dataset.shk !== "0") { const f = document.createElement("i"); f.className = "vdflash"; stage.appendChild(f); later(() => f.remove(), 900); stage.classList.add("vquake"); later(() => stage.classList.remove("vquake"), 1100); }
}

// Draw one effect. `age` is how long it has already been running: a redraw in the middle of an effect rebuilds the markup, so the
// effect is drawn again from the same point (a negative animation delay) instead of being cut off.
function playOn(host, pic, ch, type, pw, age) {
  const col = ch.kind === "heal" ? "#5fe08a" : typeColor(type), delay = "-" + age + "ms", left = Math.max(60, LIFE - age);
  const sh = pic && pic.querySelector(".vsh");
  if (sh && ch.kind === "dmg" && age < 1000) { const cls = hitClass(type); sh.style.setProperty("--pw", String(pw)); sh.style.animationDelay = delay; restart(sh, cls); later(() => sh.classList.remove(cls), 1000 - age); }
  if (!pic) return;
  const side = host.classList && host.classList.contains("vrow"); // small portrait: the number sits beside it, not on it
  const num = document.createElement("b"); num.className = "vfloat" + (ch.kind === "heal" ? " heal" : "") + (side ? " side" : "");
  num.style.setProperty("--c", col); num.style.setProperty("--pw", String(pw)); num.style.animationDelay = (hitClass(type) === "hit-slam" && ch.kind === "dmg" ? (420 - age) + "ms" : delay); num.textContent = (ch.kind === "heal" ? "+" : "-") + ch.n;
  (side ? host : pic).appendChild(num); later(() => num.remove(), left);
  if (ch.kind === "dmg" && age < 1900) bigFx(pic, normType(type) ? normType(type) : "", col, pw, age);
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
      if (k === "tv" && ch.kind === "dmg" && stage.dataset.snd !== "0") { const big = hitPower(ch.n, cur.max) >= 2 || (cur.cur === 0 && prev.cur > 0); playSample(big ? "hitbig" : "hit", big ? 0.6 : 0.9); if (cur.cur === 0 && prev.cur > 0) { sfx("gong"); sfx("warn"); } }
      if (ch.kind === "dmg" && cur.cur === 0 && prev && prev.cur > 0 && el.dataset.kind === "mon" && stage.dataset.don === "1") {
        const xp = +el.dataset.xp || 0; if (st.cid !== stage.dataset.cid) { st.cid = stage.dataset.cid; st.xp = 0; } st.xp = (st.xp || 0) + xp;
        st.active = st.active.filter(e => e.id !== id); st.active.push({ id, t0: now, ch, type: "", pw: 1, boss: el.classList.contains("vbossbar") || el.classList.contains("vboss"), fresh: true, death: { style: stage.dataset.dstyle, xp: stage.dataset.dxp === "1", ms: +stage.dataset.dms || 3200 }, dxp: xp, dtotal: st.xp });
        stage.querySelectorAll(`[data-id="${CSS.escape(id)}"]`).forEach(h => { const bar = h.querySelector(".vbar, .vbb"); if (bar) barMove(bar, 100 * prev.cur / prev.max, 0, true); });
        return;
      }
      const type = fresh && hit.id === id && hit.kind === ch.kind ? normType(hit.type) : "";
      const pw = hitPower(ch.n, cur.max), isBoss = el.classList.contains("vbossbar") || el.classList.contains("vboss");
      const fromPct = Math.max(0, Math.min(100, Math.round(100 * prev.cur / prev.max))), toPct = Math.max(0, Math.min(100, Math.round(100 * cur.cur / cur.max)));
      // the boss has a picture block and a bar block that share an id; the other creatures are one card
      st.active = st.active.filter(e => e.id !== id); st.active.push({ id, t0: now, ch, type, pw, boss: isBoss, fresh: true }); // a second hit replaces the effect still showing
      stage.querySelectorAll(`[data-id="${CSS.escape(id)}"]`).forEach(h => { const bar = h.querySelector(".vbar, .vbb"); if (bar) barMove(bar, fromPct, toPct, ch.kind === "dmg"); });
    });
    // draw every effect still running: new ones from the start, older ones from where they were
    st.active = st.active.filter(e => now - e.t0 < (e.death ? e.death.ms + 500 : LIFE));
    st.active.forEach(e => {
      const age = e.fresh ? 0 : now - e.t0; e.fresh = false;
      if (e.death) { stage.querySelectorAll(`[data-id="${CSS.escape(e.id)}"]`).forEach(h => { const pic = h.querySelector(".vpic, .vbossp"); if (pic && !pic.querySelector(".vdeath")) deathFx(e.boss ? stage : h, pic, e.death, age, e.dxp, e.dtotal, stage); }); return; }
      stage.querySelectorAll(`[data-id="${CSS.escape(e.id)}"]`).forEach(h => { const pic = h.querySelector(".vpic, .vbossp"); if (pic) playOn(e.boss ? stage : h, pic, e.ch, e.type, e.pw, age); });
    });
    // the initiative wheel: when the turn moved, start the ring where the last creature sat and let it turn to the pointer
    const wh = stage.querySelector(".vwheel"), curId = wh ? wh.dataset.cur : "";
    if (wh && st.turn && curId && st.turn !== curId && !calm()) {
      const it = wh.querySelector(`.vw[data-id="${CSS.escape(st.turn)}"]`);
      if (it) { wh.style.transition = "none"; wh.style.setProperty("--wr", -(+it.dataset.p) * (+wh.dataset.step) + "deg"); void wh.offsetWidth; wh.style.transition = ""; wh.style.setProperty("--wr", "0deg"); }
    }
    st.turn = curId;
    st.hp = nextHp; if (hit && hit.seq > st.seq) st.seq = hit.seq;
  });
}
export const forgetTvFx = () => { Object.keys(seen).forEach(k => delete seen[k]); };
