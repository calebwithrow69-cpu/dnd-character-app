// Roll stage: a full-screen die roll that plays over the sheet when a roll is made.
// A tumbling d20, the modifier, then the other results; a natural 20 and a natural 1
// each get their own effect (particles, flash, shake, cracking glass). Tap, Esc or
// Space skips ahead, then closes. The roll card underneath keeps the result.
// ASCII only in this file: use \u escapes for symbols.
import { sfx, buzz } from "./sfx.js";
import { setCanvas, fit as fxFit, clear as clearParts, burst20, burst1, cracks as drawCracks, shake, bannerText } from "./rollfx.js";

let root = null, run = 0, pending = null, closeT = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = n => 1 + Math.floor(Math.random() * n);
const reduced = () => document.documentElement.getAttribute("data-motion") === "reduced" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = s => root.querySelector(s);

const DIE = '<div class="rs-die"><i class="rs-ring"></i><div class="rs-dw"><svg viewBox="0 0 100 100" aria-hidden="true"><polygon class="rs-pg" points="50,4 90,27 90,73 50,96 10,73 10,27"/><polygon class="rs-ln" points="50,24 78,68 22,68"/><path class="rs-ln" d="M50 24L10 27M50 24L90 27M50 24L50 4M78 68L90 27M78 68L90 73M78 68L50 96M22 68L10 27M22 68L10 73M22 68L50 96"/></svg><b class="rs-num"></b></div></div>';
function build() {
  if (root) return;
  root = document.createElement("div");
  root.className = "rstage"; root.id = "rstage"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Dice roll"); root.setAttribute("aria-live", "polite"); root.hidden = true;
  root.innerHTML = '<div class="rs-scrim"></div><div class="rs-rays"></div><div class="rs-vig"></div><svg class="rs-cracks" preserveAspectRatio="none" aria-hidden="true"></svg><canvas class="rs-canvas" aria-hidden="true"></canvas>' +
    '<div class="rs-adv" role="group" aria-label="Roll mode"><button type="button" data-m="dis">Disadvantage</button><button type="button" data-m="normal">Normal</button><button type="button" data-m="adv">Advantage</button></div>' +
    '<div class="rs-card"><div class="rs-title"></div><div class="rs-sub"></div><div class="rs-dice">' + DIE + DIE.replace('class="rs-die"', 'class="rs-die rs-d2" hidden') + '</div>' +
    '<div class="rs-line"></div><div class="rs-res"></div><div class="rs-banner"></div><div class="rs-note"></div><div class="rs-opts"></div>' +
    '<div class="rs-go"><button type="button" class="rs-btn rs-main"></button><button type="button" class="rs-btn ghost rs-done">Close</button></div></div>' +
    '<div class="rs-flash"></div><div class="rs-hint">Tap to continue</div>';
  document.body.appendChild(root);
  root.addEventListener("click", e => {
    if (e.target.closest && e.target.closest(".rs-done")) { dismissRollStage(true); return; }
    dismissRollStage();
  });
}

const fit = () => { setCanvas($(".rs-canvas")); fxFit(); };
function center() { const r = $(".rs-die").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
const banner = txt => bannerText($(".rs-banner"), txt);
const cracks = () => drawCracks($(".rs-cracks"), center());

// Turn the roll card's parts into steps: the d20 (if any) first, then the rest.
function plan(title, ps) {
  const steps = [];
  ps.forEach((p, i) => {
    const m = /^\[(\d+)\]/.exec(String(p.bd || ""));
    const death = i === 0 && /death save/i.test(title);
    if (i === 0 && (m || death)) {
      const val = m ? +m[1] : +p.total, rest = m ? String(p.bd).slice(m[0].length).trim() : "";
      steps.push({ t: "d20", val, mod: rest, total: +p.total, label: p.label, nat: val === 20 ? "20" : val === 1 ? "1" : null });
    } else steps.push({ t: "num", label: p.label, total: p.total, bd: String(p.bd || "").replace(/<[^>]*>/g, ""), crit: !!p.crit, dmg: /damage/i.test(p.label || "") });
  });
  return steps;
}

export function playRollStage(title, ps, mode) {
  if (mode === "off" || !ps || !ps.length) return;
  const steps = plan(title, ps), anyNat = steps.some(s => s.t === "d20" && s.nat);
  if (mode === "crits" && !anyNat) return;
  build(); if (pending) finish();
  const id = ++run, calm = reduced();
  pending = { id, skip: false, done: false };
  root.querySelectorAll(".rs-flash,.rs-ring").forEach(e => e.classList.remove("go", "red")); root.hidden = false; root.className = "rstage on"; fit(); clearParts();
  $(".rs-title").textContent = title; $(".rs-line").textContent = ""; $(".rs-line").classList.remove("on"); $(".rs-res").textContent = ""; $(".rs-banner").textContent = ""; $(".rs-note").textContent = ""; $(".rs-note").classList.remove("on");
  $(".rs-d2").hidden = true; $(".rs-opts").textContent = ""; $(".rs-go").hidden = true; $(".rs-adv").hidden = true; $(".rs-sub").textContent = ""; $(".rs-die").className = "rs-die"; $(".rs-die").hidden = !steps.some(s => s.t === "d20"); $(".rs-cracks").innerHTML = ""; $(".rs-hint").style.opacity = 0;
  const die = $(".rs-die"), num = $(".rs-num"), skipped = () => pending && pending.skip;
  const wait = async ms => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (skipped() || id !== run) return false; await sleep(30); } return true; };
  (async () => {
    let missed = false;
    for (const st of steps) {
      if (id !== run) return;
      if (st.t === "d20") {
        die.className = "rs-die"; void die.offsetWidth; die.classList.add("roll"); num.textContent = "";
        if (!skipped() && !calm) { let i = 0, d = 26; while (i < 20 && !skipped() && id === run) { num.textContent = String(rnd(20)); sfx("rtick"); await sleep(d); d += 3; i++; } }
        if (id !== run) return;
        num.textContent = st.val; die.className = "rs-die land"; sfx("rland");
        const ln = $(".rs-line"); ln.textContent = ""; const a = document.createElement("span"), b = document.createElement("b");
        a.textContent = st.val + (st.mod ? " " + st.mod : "") + " = "; b.textContent = st.total; if (st.nat === "1") b.className = "rs-struck"; ln.append(a, b); ln.classList.add("on");
        if (st.nat === "20") {
          root.classList.add("c20"); banner("Critical Hit"); sfx("nat20"); buzz([30, 40, 30, 40, 80]);
          if (!calm) { const f = $(".rs-flash"); f.className = "rs-flash go"; const rg = $(".rs-ring"); rg.classList.remove("go"); void rg.offsetWidth; rg.classList.add("go"); burst20(center()); shake("rs-shake20"); }
          $(".rs-note").textContent = "Natural 20"; $(".rs-note").classList.add("on"); await wait(calm ? 700 : 1500);
        } else if (st.nat === "1") {
          missed = true; root.classList.add("c1"); banner("Critical Miss"); sfx("nat1"); buzz([140]);
          if (!calm) { const f = $(".rs-flash"); f.className = "rs-flash red go"; cracks(); burst1(center()); shake("rs-shake"); document.getElementById("app").classList.add("rs-gray"); setTimeout(() => die.classList.add("shatter"), 500); setTimeout(() => document.getElementById("app").classList.remove("rs-gray"), 2400); }
          $(".rs-note").textContent = "Natural 1"; $(".rs-note").classList.add("on"); await wait(calm ? 700 : 1900);
        } else await wait(380);
      } else {
        if (missed && st.dmg) continue;
        const row = document.createElement("div"), big = document.createElement("b"), lab = document.createElement("small"), bd = document.createElement("span");
        row.className = "rs-r" + (st.crit ? " xtra" : ""); lab.textContent = st.label; bd.textContent = st.bd; row.append(lab, big, bd); $(".rs-res").appendChild(row);
        const to = Number(st.total);
        if (!skipped() && !calm && isFinite(to)) { for (let k = 0; k < 9 && !skipped() && id === run; k++) { big.textContent = String(rnd(Math.max(6, Math.abs(to) + 6))); sfx("rchip"); await sleep(65); } }
        if (id !== run) return;
        big.textContent = st.total; sfx("rdone"); await wait(450);
      }
    }
    if (id !== run) return;
    pending.done = true; $(".rs-hint").style.opacity = 1;
    closeT = setTimeout(() => { if (pending && pending.id === id) finish(); }, anyNat ? 3000 : 1600);
  })();
}
function finish() {
  const st = pending; if (!st) return;
  pending = null; run++; clearTimeout(closeT);
  root.classList.remove("on", "c20", "c1", "inter", "two"); root.hidden = true; clearParts();
  root.querySelectorAll(".rs-flash,.rs-ring").forEach(e => e.classList.remove("go", "red"));
  const a = document.getElementById("app"); if (a) { a.classList.remove("rs-shake", "rs-shake20", "rs-gray"); }
}
export function dismissRollStage(force) {
  if (!pending) return;
  if (!pending.done) { pending.skip = true; return; } finish();
}
export function rollStageOpen() { return !!pending; }


document.addEventListener("keydown", e => {
  if (!pending) return;
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); dismissRollStage(true); return; }
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); dismissRollStage(); }
}, true);
