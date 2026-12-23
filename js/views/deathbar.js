// The death bar: shown in place of the HP bar at 0 HP. Fail on the left, the d20 in the middle, Pass on the right.
// Pure markup from the character and APP.ds (the run in progress); the run itself is driven from app.js.
import { esc } from "../ui.js";
import { rollMods } from "../effects.js";
import { modeOf } from "../deathsave.js";

const SKULL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c-4.7 0-8 3.2-8 7.6 0 2.6 1.2 4.4 3 5.5V19c0 .8.7 1.5 1.5 1.5h.5V18h1.5v2.5h3V18H15v2.5h.5c.8 0 1.5-.7 1.5-1.5v-3.4c1.8-1.1 3-2.9 3-5.5 0-4.4-3.3-7.6-8-7.6z"/><circle class="eye" cx="8.8" cy="10.8" r="2"/><circle class="eye" cx="15.2" cy="10.8" r="2"/><path class="eye" d="M12 13.2l-1.2 2.4h2.4z"/></svg>';
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1.3 8.5 3.2 5 6.6 5c2 0 3.5 1.1 5.4 3 1.9-1.9 3.4-3 5.4-3 3.4 0 5.3 3.5 4.1 6.8C19.5 16.4 12 21 12 21z"/></svg>';
const D20 = '<svg viewBox="0 0 64 64" aria-hidden="true"><polygon points="32,3 58,18 58,46 32,61 6,46 6,18"/><polygon class="in" points="32,3 58,46 6,46"/><path d="M6 18L32 46 58 18M32 3v43" fill="none"/></svg>';

// What effects change about a death save: advantage sources, flat and dice bonuses to saving throws.
export function dsMods(c) {
  const m = rollMods(c, "save.all");
  return { adv: m.adv, dis: m.dis, flat: m.flat, dice: m.dice, parts: m.parts.filter(p => p[1]) };
}
const die = (n, cls = "") => `<span class="dsd ${cls}">${D20}<b>${n}</b></span>`;

export function deathBar(app, c) {
  const luck = (c.resources || []).find(r => r.name === "Luck Points" && r.max - r.used > 0) ? { label: "Lucky: Advantage" } : null;
  const s = app.ds || {}, ds = c.deathSaves, m = dsMods(c), step = s.step || "idle", busy = !!s.busy;
  const mode = step === "idle" ? modeOf(m.adv, m.dis, s.mode) : s.runMode !== undefined ? s.runMode : modeOf(m.adv, m.dis, s.mode);
  const fresh = new Set((s.fresh || []).map(f => f.side + f.i));
  const slots = (side, n) => Array.from({ length: 3 }, (_, i) => {
    const on = i < n, nw = fresh.has(side + i), d = nw ? ((s.fresh || []).filter(f => f.side === side).findIndex(f => f.i === i)) * 0.52 : 0;
    return `<button class="dslot ${on ? "on" : ""} ${nw ? "new" : ""}" style="--d:${d}s" data-a="deathSave" data-kind="${side === "fail" ? "fail" : "success"}" data-i="${i}" ${busy ? 'tabindex="-1"' : ""} aria-label="${side === "fail" ? "Failure" : "Success"} ${i + 1}, ${on ? "marked" : "empty"}">${side === "fail" ? SKULL : HEART}</button>`;
  }).join("");
  const stable = ds.success >= 3 && step === "idle";
  let mid;
  if (stable) mid = `<div class="dstable"><b>Stable</b><button class="btn sm" data-a="dsWake">Wake at 1 HP</button></div>`;
  else if (step === "idle") {
    const two = mode === "adv" || mode === "dis";
    mid = `<button class="dsroll" data-a="dsRoll" aria-label="Roll death save${mode === "adv" ? " with advantage" : mode === "dis" ? " with disadvantage" : ""}"><span class="dpair">${die("20")}${two ? die("20") : ""}</span><span>${mode === "adv" ? "Advantage" : mode === "dis" ? "Disadvantage" : "Roll"}</span></button>`;
  } else {
    const rolls = s.rolls || [], keep = rolls.indexOf(s.nat);
    const dice = rolls.map((r, i) => die(step === "tumble" ? "?" : r, `${step === "tumble" ? "tumble" : ""} ${step !== "tumble" && rolls.length > 1 ? (i === keep ? "win" : "lose") : ""} ${step !== "tumble" && s.nat === 20 && i === keep ? "gold" : ""} ${step === "rise" ? "fly" : ""}`)).join("");
    const kind = s.res || (s.nat != null ? (s.nat === 20 ? "nat20" : s.nat === 1 ? "nat1" : s.nat + (s.bonus || 0) >= 10 ? "pass" : "fail") : "");
    const label = { nat20: "Natural 20", nat1: "Natural 1", pass: "Pass", fail: "Fail" }[kind] || "";
    const sum = s.nat != null && s.bonus ? `${s.nat} ${s.bonus > 0 ? "+" : "\u2212"} ${Math.abs(s.bonus)} = ${s.nat + s.bonus}` : s.nat != null ? String(s.nat) : "";
    mid = `<div class="dpair">${dice}</div>${step === "tumble" ? "" : `<span class="dres ${kind}">${esc(label)}</span><span class="dsum">${esc(sum)}</span>`}`;
  }
  const bonus = [...m.parts.map(p => `${esc(p[0])} ${typeof p[1] === "number" && p[1] > 0 ? "+" : ""}${esc(p[1])}`)];
  const choose = step === "choose" ? `<div class="dctl choose">${(s.opts || []).map(o => `<button class="btn sm pri" data-a="dsReroll" data-id="${esc(o.id)}">Reroll: ${esc(o.label)}</button>`).join("")}<button class="btn sm" data-a="dsKeep">Keep</button></div>` : "";
  const cur = mode || "none", tog = (v, l, t) => `<button class="dmini" data-a="dsMode" data-v="${cur === v ? "none" : v}" aria-pressed="${cur === v}" aria-label="${t}">${l}</button>`;
  const ctl = step === "idle" && !stable ? `<div class="dctl" role="group" aria-label="Roll options">${tog("adv", "Adv", "Advantage")}${tog("dis", "Dis", "Disadvantage")}${luck ? `<button class="dmini" data-a="dsLucky" aria-pressed="${!!s.lucky}" aria-label="${esc(luck.label)}">Luck</button>` : ""}${bonus.length ? `<span class="dbonus">${bonus.join(" \u00b7 ")}</span>` : ""}<button class="dmini heal" data-a="openHp" aria-label="Heal">${HEART}</button></div>` : "";
  const cls = ["dbar", "st-" + step, s.res === "nat1" ? "shake" : "", s.end === "dead" ? "dead" : "", s.end === "revived" || step === "rise" ? "rise" : ""].filter(Boolean).join(" ");
  return `<div class="${cls}" id="dbar" role="group" aria-label="Death saves, ${ds.fail} of 3 failures, ${ds.success} of 3 successes">
    <div class="dside fail"><span class="dlab">Fail</span><span class="dslots">${slots("fail", ds.fail)}</span></div>
    <div class="dmid">${mid}</div>
    <div class="dside pass"><span class="dlab">Pass</span><span class="dslots">${slots("pass", ds.success)}</span></div>
    ${ctl}${choose}</div>`;
}
