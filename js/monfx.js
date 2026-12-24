// DM mode: what conditions and custom effects do to a creature's own numbers and rolls (AC, speed, attacks, saves, damage taken). Pure, no DOM. ASCII only.
// A custom effect is {n, r, t, v, ty}: name, rounds left (null = until removed), target id from CFX, value, damage type (resist, vulnerable, immune).
import { COND_INFO } from "./conditions.js";

export const CFX = [
  { id: "ac", label: "Armor class", k: "num" }, { id: "atk", label: "Attack rolls", k: "num" }, { id: "dmg", label: "Damage dealt", k: "num" },
  { id: "save", label: "Saving throws", k: "num" }, { id: "check", label: "Ability checks", k: "num" }, { id: "init", label: "Initiative", k: "num" },
  { id: "speed", label: "Speed, feet", k: "num" }, { id: "speedx", label: "Speed, times", k: "num" },
  { id: "adv.atk", label: "Advantage on attacks", k: "flag" }, { id: "dis.atk", label: "Disadvantage on attacks", k: "flag" },
  { id: "adv.save", label: "Advantage on saves", k: "flag" }, { id: "dis.save", label: "Disadvantage on saves", k: "flag" },
  { id: "adv.check", label: "Advantage on checks", k: "flag" }, { id: "dis.check", label: "Disadvantage on checks", k: "flag" },
  { id: "soak", label: "Damage taken, less", k: "num" }, { id: "nores", label: "Resistances off", k: "flag" },
  { id: "res", label: "Resistance", k: "type" }, { id: "vuln", label: "Vulnerability", k: "type" }, { id: "imm", label: "Immunity", k: "type" }
];
export const PRESETS = [
  { n: "Shield of Faith", r: 10, t: "ac", v: 2 }, { n: "Haste", r: 10, t: "ac", v: 2 }, { n: "Haste", r: 10, t: "speedx", v: 2 }, { n: "Haste", r: 10, t: "adv.save", v: 1 },
  { n: "Slow", r: 10, t: "ac", v: -2 }, { n: "Slow", r: 10, t: "speedx", v: 0.5 }, { n: "Bane", r: 10, t: "atk", v: -2 }, { n: "Bless", r: 10, t: "atk", v: 2 }
];
const TARGET = Object.fromEntries(CFX.map(x => [x.id, x]));
const TYPES = ["slashing", "piercing", "bludgeoning", "fire", "cold", "lightning", "thunder", "acid", "poison", "necrotic", "radiant", "psychic", "force"];
const ZERO = ["Grappled", "Restrained", "Paralyzed", "Petrified", "Stunned", "Unconscious"];
const FAIL = ["Paralyzed", "Petrified", "Stunned", "Unconscious"];
const ABS = ["str", "dex", "con", "int", "wis", "cha"];

export function cleanFx(list) {
  return (Array.isArray(list) ? list : []).map(x => {
    const t = x && TARGET[x.t] ? x.t : ""; if (!t) return null;
    const n = String((x && x.n) || "").slice(0, 30).trim(); if (!n) return null;
    const k = TARGET[t].k, v = k === "num" ? Math.max(-50, Math.min(50, Number(x.v) || 0)) : 1;
    return { n, r: x.r != null && Number.isFinite(+x.r) && +x.r > 0 ? Math.min(99, Math.floor(+x.r)) : null, t, v, ty: k === "type" && TYPES.includes(String(x.ty)) ? String(x.ty) : "" };
  }).filter(x => x && !(TARGET[x.t].k === "type" && !x.ty)).slice(0, 12);
}
// A short word for a custom effect ("AC +2", "Resists fire").
export function fxText(f) {
  const t = TARGET[f.t]; if (!t) return "";
  if (f.t === "soak") return `Takes ${f.v} less damage`;
  if (t.k === "num") return f.t === "speedx" ? "Speed x" + f.v : `${t.label.replace(", feet", "")} ${f.v >= 0 ? "+" : ""}${f.v}`;
  if (t.k === "type") return (f.t === "res" ? "Resists " : f.t === "vuln" ? "Vulnerable to " : "Immune to ") + f.ty;
  return t.label;
}

const push = (o, k, src) => { (o[k] = o[k] || []).push(src); };
// Everything the row's conditions and effects change right now.
export function modsOf(row) {
  const m = { ac: 0, atk: 0, dmg: 0, save: 0, check: 0, init: 0, speed: 0, soak: 0, nores: false, mul: 1, zero: [], half: [], adv: {}, dis: {}, fail: {}, res: [], vuln: [], imm: [], parts: [], others: [] };
  const conds = (row && row.conds) || [];
  conds.forEach(c => {
    const info = COND_INFO[c.n]; if (!info) return;
    (info.dis || []).forEach(t => push(m.dis, t, c.n)); (info.adv || []).forEach(t => push(m.adv, t, c.n));
    if (ZERO.includes(c.n)) m.zero.push(c.n);
    if (c.n === "Prone") m.half.push(c.n);
    if (FAIL.includes(c.n)) { push(m.fail, "save.str", c.n); push(m.fail, "save.dex", c.n); }
    (info.others || []).forEach(o => m.others.push({ src: c.n, text: o }));
    const up = (info.adv || []).length && !(info.dis || []).length && !ZERO.includes(c.n);
    const tag = [info.tag, ZERO.includes(c.n) ? "" : c.n === "Prone" ? "Speed halved" : ""].filter(Boolean).join(", ");
    m.parts.push({ src: c.n, text: tag || "No change to rolls", dir: up ? "up" : "down", r: c.r });
  });
  ((row && row.fx) || []).forEach(f => {
    const t = TARGET[f.t]; if (!t) return;
    if (t.k === "num") {
      if (f.t === "speedx") m.mul *= f.v; else m[f.t] += f.v;
    } else if (f.t === "nores") m.nores = true;
    else if (t.k === "flag") { const [w, k] = f.t.split("."); push(w === "adv" ? m.adv : m.dis, k, f.n); }
    else if (t.k === "type") (f.t === "res" ? m.res : f.t === "vuln" ? m.vuln : m.imm).push(f.ty);
    const dir = t.k === "num" ? (f.t === "speedx" ? (f.v >= 1 ? "up" : "down") : f.v >= 0 ? "up" : "down") : t.k === "flag" ? (f.t.startsWith("adv") ? "up" : "down") : f.t === "vuln" ? "down" : "up";
    m.parts.push({ src: f.n, text: fxText(f), dir, r: f.r });
  });
  return m;
}
// adv | dis | "" for a roll key (atk, save.dex, check.str, init), from conditions and effects; the DM's manual choice joins in.
export function modeFor(m, key, manual) {
  const group = key.split(".")[0], pool = o => [].concat(o[key] || [], key === group ? [] : o[group] || []);
  let a = pool(m.adv), d = pool(m.dis);
  if (manual === "adv") a = a.concat("Your choice"); if (manual === "dis") d = d.concat("Your choice");
  const mode = a.length && d.length ? "" : a.length ? "adv" : d.length ? "dis" : "";
  return { mode, adv: a, dis: d };
}
// Flat bonus a roll key gets from effects.
export const bonusFor = (m, key) => key === "atk" ? m.atk : key.startsWith("save") ? m.save : key.startsWith("check") ? m.check : key === "init" ? m.init : key === "dmg" ? m.dmg : 0;
export const autoFail = (m, key) => (m.fail[key] || [])[0] || "";
export const effAc = (row, m) => Math.max(0, (row ? row.ac : 10) + m.ac);

// "40 ft., Climb 40 ft., Fly 80 ft. (hover)" -> [{mode, ft, tail}]
export function parseSpeed(s) {
  return String(s || "").split(",").map(p => p.trim()).filter(Boolean).map(p => { const x = p.match(/^(?:([A-Za-z]+)\s+)?(\d+)\s*ft\.?\s*(.*)$/); return x ? { mode: x[1] || "Walk", ft: +x[2], tail: x[3] || "" } : null; }).filter(Boolean);
}
// The speeds now: zero for grappled and the like, halved when prone, then feet and multiplier from effects.
export function speedNow(mon, m) {
  return parseSpeed(mon && mon.speed).map(x => {
    let ft = x.ft;
    if (m.zero.length) ft = 0; else { ft = Math.max(0, ft + m.speed); ft = Math.floor(ft * m.mul); if (m.half.length) ft = Math.floor(ft / 2); }
    return { ...x, now: ft };
  });
}
const most = (mon, m) => new Set((m.nores ? [] : (mon && mon.dr) || []).concat(m.res)).size >= TYPES.length - 1;
// resist | vuln | immune | both | "" and the damage that gets through. A flat reduction comes off first, then resistance and vulnerability.
// "Resistances off" cancels the stat block's own resistances, not ones added during the fight.
export function takeDamage(mon, m, amount, type) {
  const t = String(type || "").toLowerCase(), has = (arr, extra) => (arr || []).includes(t) || extra.includes(t);
  const imm = has(mon && mon.di, m.imm), res = has(m.nores ? [] : mon && mon.dr, m.res), vul = has(mon && mon.dv, m.vuln);
  const less = Math.min(amount, Math.max(0, m.soak || 0)), sk = less ? { less } : {}; amount -= less;
  if (!t && most(mon, m)) return { n: Math.floor(amount / 2), mode: "resist", ...sk }; // no type picked: halved when it resists all types but one
  if (!t) return { n: amount, mode: "", ...sk };
  if (imm) return { n: 0, mode: "immune" };
  let n = amount; if (res) n = Math.floor(n / 2); if (vul) n *= 2;
  return { n, mode: res && vul ? "both" : res ? "resist" : vul ? "vuln" : "", ...sk };
}
// Per damage type: how this creature takes it.
export function typeModes(mon, m) {
  const out = {}; TYPES.forEach(t => { const x = takeDamage(mon, m, 10, t).mode; if (x) out[t] = x; }); return out;
}
export const condImmune = (mon, name) => !!(mon && (mon.ci || []).some(c => String(c).toLowerCase() === String(name).toLowerCase()));
export const ABIL = ABS;
