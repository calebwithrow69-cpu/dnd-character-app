// The written rules in CLAUDE.md that a script can check. Pure Node: node tests/guidelines.test.mjs
import assert from "assert";
import fs from "fs";
import { SECTION_KEYS, SETTINGS_KEYS } from "../js/prefsdata.js";

const root = new URL("../", import.meta.url), read = p => fs.readFileSync(new URL(p, root), "utf8");
const list = (d, re) => fs.readdirSync(new URL(d, root)).filter(f => re.test(f)).map(f => d + f);
const js = [...list("js/", /\.js$/), ...list("js/views/", /\.js$/)], src = Object.fromEntries(js.map(f => [f, read(f)]));
const css = read("css/styles.css").replace(/\/\*[\s\S]*?\*\//g, ""), sw = read("service-worker.js"), all = Object.values(src).join("\n");
let n = 0;
const check = (name, bad) => { assert.deepEqual(bad, [], name + ": " + bad.slice(0, 6).join(", ")); n++; };

check("JS is ASCII only", js.filter(f => /[^\x00-\x7f]/.test(src[f])));
// The notes link box still uses window.prompt (it must keep the text selection); see PRIORITY-QUEUE C1.
check("no browser confirm, alert or prompt", js.filter(f => /window\.(confirm|alert|prompt)\(|[^.\w](confirm|alert|prompt)\(/.test(src[f].replace(/\/\/.*/g, ""))));
check("every module, style and sound is cached offline", [...js, "css/styles.css", ...list("assets/sfx/", /./)].filter(f => !sw.includes(`"${f}"`)));
check("one motion check (js/motion.js)", js.filter(f => f !== "js/motion.js" && src[f].includes("prefers-reduced-motion")));

const defined = new Set([...(css + all + read("index.html")).matchAll(/(--[\w-]+)["']?\s*[:,]/g)].map(m => m[1]));
check("no undefined CSS variable without a fallback", [...new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map(m => m[1]))].filter(v => !defined.has(v)));
check("the title font stays off buttons and tabs", [...css.matchAll(/([^{}]*)\{([^{}]*var\(--display\)[^{}]*)\}/g)].map(m => m[1].trim()).filter(x => /\.btn|\bbutton\b|\.seg\b|chipbtn|select/.test(x)));
check("hover never lifts", [...css.matchAll(/([^{}]*:hover[^{}]*)\{([^{}]*)\}/g)].filter(m => /translateY\(-|scale\(1\.\d/.test(m[2])).map(m => m[1].trim()));

// Settings: one home per setting, a working switch behind each, and every saved key on screen.
const set = src["js/views/settings.js"], shown = [...set.matchAll(/\b(?:sw|choice|earned)\("(\w+)"/g)].map(m => m[1]);
check("each setting appears once", shown.filter((k, i) => shown.indexOf(k) !== i));
const toggles = src["js/app.js"].split("const PREF_TOGGLES = {")[1].split("\n};")[0];
check("each switch has an action", [...set.matchAll(/\bsw\("(\w+)"/g)].map(m => m[1]).filter(k => !new RegExp(`^\\s*${k}: \\{`, "m").test(toggles)));
check("each saved setting is on screen", SETTINGS_KEYS.filter(k => k !== "vol" && !shown.includes(k)));
check("each section with a reset exists", [...set.matchAll(/section\("(\w+)"[^\n]*, cur, true\)/g)].map(m => m[1]).filter(s => !SECTION_KEYS[s]));
check("hints end with a period", [...set.matchAll(/\b(?:sw|choice)\("\w+", "[^"]*", "([^"]+)"/g)].map(m => m[1]).filter(h => !/[.]$/.test(h)));
console.log(`guidelines: ${n} rules ok`);
