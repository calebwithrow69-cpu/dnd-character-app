// Settings data: which preference keys belong to which Settings section, and the
// export/import of a settings file. Pure, no DOM. ASCII only.
export const SECTION_KEYS = {
  appearance: ["theme", "size", "corners", "density", "contrast", "bigtap"],
  custom: ["accent", "font", "skin", "bg", "frame"],
  feel: ["sfx", "vol", "haptics"],
  sheet: ["startTab", "width", "swipetabs", "stcompact", "showxp", "showquick"],
  play: ["turns", "rollquick", "concprompt", "keys", "wake"],
  anim: ["motion", "rollfx", "fxhp", "fxdeath", "fxlevel", "fxnote", "vignette", "cxfx"],
  data: ["backupDays"],
  experimental: ["experimental", "restRations", "potionmax"],
  about: ["updateSplash", "hints"]
};

const CHOICES = {
  theme: ["auto", "dark", "light"], accent: ["oxblood", "teal", "violet", "gold", "blue", "green", "silver", "rose", "copper", "jade", "plum", "ice", "rust", "neon", "platinum"],
  skin: ["none", "midnight", "forest", "ember", "sepia", "obsidian", "dawn"], bg: ["none", "grain", "graph", "dots", "stone", "stars", "vellum", "runes", "aurora"], frame: ["none", "gilt"],
  size: ["small", "normal", "large", "xl"], font: ["tome", "plain", "serif", "mono", "round", "script", "fantasy"], corners: ["sharp", "soft", "round"],
  density: ["compact", "normal", "roomy"], sfx: ["on", "events", "off"], haptics: ["on", "off"], startTab: ["stats", "rules"],
  width: ["standard", "wide"], rollfx: ["full", "crits", "off"], rollquick: ["off", "on"], motion: ["auto", "reduced"], contrast: ["normal", "high"],
  backupDays: ["0", "7", "14", "30"], restRations: ["0", "1", "2", "3", "4"]
};
const BOOLS = ["wake", "vignette", "cxfx", "fxhp", "fxlevel", "fxdeath", "fxnote", "keys", "turns", "concprompt", "bigtap", "showxp", "showquick", "stcompact", "swipetabs", "experimental", "potionmax", "updateSplash", "hints"];

export const SETTINGS_KEYS = Object.values(SECTION_KEYS).flat();

export function exportSettings(prefs) {
  const out = {};
  SETTINGS_KEYS.forEach(k => { if (prefs && prefs[k] !== undefined) out[k] = prefs[k]; });
  return { kind: "settings", v: 1, prefs: out };
}

// Takes parsed JSON, returns only known keys with valid values. Throws on a file that is not a settings file.
export function cleanSettings(obj) {
  if (!obj || obj.kind !== "settings" || typeof obj.prefs !== "object" || !obj.prefs) throw new Error("Not a settings file");
  const out = {};
  for (const k of SETTINGS_KEYS) {
    const v = obj.prefs[k];
    if (v === undefined) continue;
    if (k === "vol") { const n = Number(v); if (Number.isFinite(n)) out.vol = Math.max(0, Math.min(100, Math.round(n))); }
    else if (BOOLS.includes(k)) { if (typeof v === "boolean") out[k] = v; }
    else if (CHOICES[k] && CHOICES[k].includes(String(v))) out[k] = String(v);
  }
  return out;
}

export function resetKeys(prefs, section) {
  (SECTION_KEYS[section] || []).forEach(k => { delete prefs[k]; });
  return prefs;
}
