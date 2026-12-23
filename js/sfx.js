// Sound: recorded interface sounds for taps (Kenney "Interface Sounds", CC0) and synthesized ones
// for game events, plus a press pulse and a light buzz. The files are in the offline cache.
// One rule: a tap plays one sound. An action that makes its own sound replaces the tap sound.
// ASCII only in this file (see HANDOFF: non-ASCII breaks when served without a charset).

let ctx = null;
let mode = "on"; // on = everything, events = rolls and events only, off
let pendingTap = "";
let noiseBuf = null;
let master = null;
let haptics = true;
let volume = 0.7;

export function setSfxMode(v) { mode = v === "off" || v === "events" ? v : "on"; }
export function buzz(pattern) { if (haptics && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) { } } }
export function setHaptics(v) { haptics = !!v; }
export function setVolume(pct) { volume = Math.max(0, Math.min(100, +pct)) / 100; if (master) master.gain.value = volume; }

function audio() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ctx = new C(); master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination); } catch (e) { return null; }
  }
  if (ctx.state !== "running" && ctx.state !== "closed") { try { ctx.resume(); } catch (e) { } }
  return ctx;
}

function tone(c, o) {
  const t0 = c.currentTime + (o.t || 0), d = o.d || 0.08, v = o.v || 0.06;
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type || "sine";
  osc.frequency.setValueAtTime(o.f, t0);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + d);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + d + 0.03);
}

function noise(c, o) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.2), c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t0 = c.currentTime + (o.t || 0), d = o.d || 0.03, v = o.v || 0.03;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = noiseBuf;
  f.type = "bandpass"; f.frequency.value = o.f || 3000; f.Q.value = 0.8;
  g.gain.setValueAtTime(v, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + d + 0.02);
}

const SOUNDS = {
  // death saves
  dsroll: c => { for (let i = 0; i < 8; i++) { tone(c, { f: 260 + (i * 37) % 140, f2: 180, t: i * 0.13, d: 0.05, type: "triangle", v: 0.07 }); noise(c, { t: i * 0.13, d: 0.02, v: 0.03, f: 2600 }); } },
  dsland: c => { tone(c, { f: 220, f2: 150, d: 0.14, type: "triangle", v: 0.1 }); noise(c, { d: 0.04, v: 0.04, f: 1800 }); },
  dspass: c => { tone(c, { f: 523, d: 0.2, type: "sine", v: 0.09 }); tone(c, { f: 784, t: 0.12, d: 0.4, type: "triangle", v: 0.08 }); },
  dsfail: c => { tone(c, { f: 130, f2: 70, d: 0.4, type: "sawtooth", v: 0.1 }); noise(c, { d: 0.18, v: 0.05, f: 400 }); },
  dsskull: c => { tone(c, { f: 190, f2: 80, d: 0.55, type: "sine", v: 0.14 }); tone(c, { f: 560, f2: 260, d: 0.3, type: "triangle", v: 0.05 }); noise(c, { d: 0.08, v: 0.05, f: 700 }); },
  dsnat1: c => { tone(c, { f: 90, f2: 50, d: 0.5, type: "sawtooth", v: 0.12 }); tone(c, { f: 80, f2: 45, t: 0.24, d: 0.6, type: "sawtooth", v: 0.12 }); noise(c, { d: 0.25, v: 0.06, f: 300 }); },
  dsnat20: c => { [[392, 0], [523, 0.09], [659, 0.18], [784, 0.27], [1047, 0.38]].forEach(([f, t], i) => tone(c, { f, t, d: i === 4 ? 0.9 : 0.2, type: "triangle", v: 0.09 })); tone(c, { f: 2093, t: 0.38, d: 0.9, type: "sine", v: 0.03 }); },
  dsstable: c => { tone(c, { f: 392, d: 0.5, type: "sine", v: 0.08 }); tone(c, { f: 523, t: 0.25, d: 0.8, type: "sine", v: 0.08 }); },
  dsrise: c => { tone(c, { f: 200, f2: 900, d: 0.9, type: "sine", v: 0.08 }); tone(c, { f: 400, f2: 1800, d: 0.9, type: "triangle", v: 0.03 }); },
  gong: c => { [[98, 0.13], [147, 0.1], [196, 0.07], [247, 0.05], [311, 0.04], [415, 0.03]].forEach(([f, v], i) => tone(c, { f, f2: f * 0.985, t: i * 0.012, d: 3.6 - i * 0.3, type: "sine", v })); noise(c, { d: 0.35, v: 0.07, f: 500 }); },
  // level up: rising major arpeggio with a bright last note
  levelup: c => { [[392, 0], [494, 0.1], [587, 0.2], [784, 0.32]].forEach(([f, t], i) => tone(c, { f, t, d: i === 3 ? 0.7 : 0.18, type: "triangle", v: 0.09 })); tone(c, { f: 1568, t: 0.32, d: 0.8, type: "sine", v: 0.035 }); noise(c, { t: 0.32, d: 0.25, v: 0.02, f: 6000 }); },
  // dice clatter
  dice: c => {
    for (let i = 0; i < 5; i++) noise(c, { t: i * 0.045 + Math.random() * 0.02, d: 0.03, v: 0.05, f: 1500 + Math.random() * 2500 });
    tone(c, { f: 260, f2: 200, t: 0.2, d: 0.08, type: "triangle", v: 0.05 });
  },
  // roll stage: a tick while the die tumbles, a thump when it lands
  rtick: c => { tone(c, { f: 700 + Math.random() * 500, d: 0.03, type: "square", v: 0.02 }); },
  rland: c => { tone(c, { f: 150, f2: 60, d: 0.16, type: "sine", v: 0.16 }); noise(c, { d: 0.06, v: 0.05, f: 900 }); },
  rchip: c => { tone(c, { f: 520 + Math.random() * 200, d: 0.05, type: "triangle", v: 0.04 }); },
  rdone: c => { tone(c, { f: 440, d: 0.08, v: 0.05 }); tone(c, { f: 660, t: 0.07, d: 0.12, v: 0.05 }); },
  // loot box reveals, quiet to loud
  lootcommon: c => { tone(c, { f: 392, d: 0.18, v: 0.05, type: "triangle" }); },
  lootuncommon: c => { tone(c, { f: 440, d: 0.14, v: 0.05, type: "triangle" }); tone(c, { f: 587, t: 0.09, d: 0.2, v: 0.05, type: "triangle" }); },
  lootrare: c => { [523, 659, 784].forEach((f, i) => tone(c, { f, t: i * 0.09, d: 0.3, v: 0.06, type: "triangle" })); },
  lootepic: c => {
    [392, 494, 587, 784, 988].forEach((f, i) => tone(c, { f, t: i * 0.08, d: 0.5, v: 0.07, type: "triangle" }));
    tone(c, { f: 98, f2: 55, d: 0.6, type: "sine", v: 0.16 }); noise(c, { t: 0.3, d: 0.2, v: 0.04, f: 5000 });
  },
  lootlegendary: c => {
    tone(c, { f: 65, f2: 40, d: 1.4, type: "sine", v: 0.24 }); noise(c, { d: 0.35, v: 0.12, f: 1800 });
    [262, 330, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, { f, t: 0.15 + i * 0.1, d: 0.9, v: 0.07, type: "triangle" }));
    [523, 659, 784, 1047].forEach(f => tone(c, { f, t: 1.05, d: 1.6, v: 0.05, type: "sawtooth" }));
    [2093, 2637, 3136].forEach((f, i) => tone(c, { f, t: 1.2 + i * 0.12, d: 1.2, v: 0.025 }));
    noise(c, { t: 1.05, d: 0.5, v: 0.06, f: 7000 });
  },
  nat20: c => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, { f, t: i * 0.09, d: 0.5, v: 0.07, type: "triangle" }));
    tone(c, { f: 130, f2: 60, d: 0.9, type: "sine", v: 0.2 }); noise(c, { d: 0.18, v: 0.05, f: 6000 });
    [1568, 2093].forEach((f, i) => tone(c, { f, t: 0.45 + i * 0.12, d: 0.9, v: 0.03 }));
  },
  nat1: c => {
    tone(c, { f: 110, f2: 38, d: 1, type: "sawtooth", v: 0.16 }); tone(c, { f: 77, f2: 30, t: 0.05, d: 1.2, type: "square", v: 0.08 });
    noise(c, { d: 0.2, v: 0.18, f: 3000 }); noise(c, { t: 0.12, d: 0.2, v: 0.14, f: 500 });
    [392, 370, 349, 311].forEach((f, i) => tone(c, { f, f2: f * 0.94, t: 0.3 + i * 0.16, d: 0.3, type: "sawtooth", v: 0.04 }));
  }
};

// Recorded sounds (assets/sfx), fetched once and decoded on first use: [file, gain].
// Gains set the mix: ticks quietest, then taps, confirm and warn, dice, a hit, and a big hit level with a natural 20.
const SAMPLE_FILE = {
  tap: ["assets/sfx/ui-tap.wav", 0.175],
  tick: ["assets/sfx/ui-tick.wav", 0.193],
  pip: ["assets/sfx/ui-pip.wav", 0.143],
  tab: ["assets/sfx/ui-tab.wav", 0.132],
  back: ["assets/sfx/ui-back.wav", 0.144],
  confirm: ["assets/sfx/ui-confirm.wav", 0.07],
  warn: ["assets/sfx/ui-warn.wav", 0.177],
  hit: ["assets/sfx/hit.mp3", 0.42], hitbig: ["assets/sfx/hit-big.mp3", 0.14]
};
const samples = {};
function loadSample(name) {
  if (samples[name]) return samples[name];
  const c = audio();
  if (!c || !SAMPLE_FILE[name]) return Promise.resolve(null);
  samples[name] = fetch(SAMPLE_FILE[name][0]).then(r => r.arrayBuffer())
    .then(buf => new Promise((ok, no) => { const p = c.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); }))
    .catch(() => { delete samples[name]; return null; });
  return samples[name];
}
export function preloadSamples() { if (mode !== "off") Object.keys(SAMPLE_FILE).forEach(loadSample); }
export function playSample(name) {
  if (mode === "off") return;
  pendingTap = "";
  const c = audio();
  if (!c) return;
  loadSample(name).then(b => {
    if (!b) return;
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = b; g.gain.value = SAMPLE_FILE[name][1];
    src.connect(g); g.connect(master); src.start();
  });
}

// An event sound. It always plays, and drops the tap sound of the press that caused it.
export function sfx(kind) {
  if (mode === "off") return;
  if (SAMPLE_FILE[kind]) { playSample(kind); return; }
  pendingTap = "";
  const c = audio();
  if (!c) return;
  try { if (SOUNDS[kind]) SOUNDS[kind](c); } catch (e) { }
}

// A tap sound waits until the press has been handled, so the action can replace it.
function tapSound(kind) {
  if (mode !== "on") return;
  audio(); // wakes the audio inside the press, as phones require
  pendingTap = kind;
  queueMicrotask(() => { const k = pendingTap; pendingTap = ""; if (k) sfx(k); });
}

function kindFor(el) {
  const a = el.dataset.a || "";
  if (el.matches(".btn.danger")) return "warn";
  if (el.matches(".btn.pri")) return "confirm";
  if (el.matches("nav.tabs button") || /^(sheetTab|classicSub|dmTab)$/.test(a)) return "tab";
  if (el.matches(".diebtn")) return "dice";
  if (el.matches(".pip")) return "pip";
  if (el.matches(".switch")) return "tick";
  if (el.matches(".gloss-chip, .gl-tab, .seg button, .chip")) return "tick";
  if (/^(closeModal|glBack|back|cancel)/i.test(a)) return "back";
  return "tap";
}

// Called from the global click handler for anything with data-a.
export function feedback(el) {
  if (el.disabled || el.getAttribute("aria-disabled") === "true") return;
  const kind = kindFor(el);
  tapSound(kind);
  if (haptics && navigator.vibrate) { try { navigator.vibrate(kind === "warn" ? [10, 30, 10] : 6); } catch (e) { } }
  if (el.matches(".btn, .iconbtn, .gloss-chip, .seg button")) {
    el.classList.remove("fx-pulse");
    void el.offsetWidth;
    el.classList.add("fx-pulse");
    el.addEventListener("animationend", () => el.classList.remove("fx-pulse"), { once: true });
  }
}
