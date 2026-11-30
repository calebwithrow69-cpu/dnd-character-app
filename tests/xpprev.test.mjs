import { xpPreview, levelAt } from "../js/xpprev.js";
let ok = 0, bad = 0;
const t = (n, c) => { if (c) ok++; else { bad++; console.log("FAIL", n); } };
t("levelAt 0", levelAt(0) === 1); t("levelAt 299", levelAt(299) === 1); t("levelAt 300", levelAt(300) === 2); t("levelAt 34000", levelAt(34000) === 8); t("levelAt cap", levelAt(9e9) === 20);
let p = xpPreview(2, 500, 100); // level 2 spans 300..900
t("no cross", !p.crosses && p.newLevels === 0 && Math.round(p.startPct) === 33 && Math.round(p.endPct) === 50);
p = xpPreview(2, 500, 400); t("exact threshold crosses", p.crosses && p.reached === 3 && p.endPct === 100);
p = xpPreview(2, 500, 5000); t("multi level", p.reached === 4 && p.newLevels === 2 && p.endPct === 100);
p = xpPreview(2, 950, 10); t("already enough does not re-announce", !p.crosses && p.startPct === 100);
p = xpPreview(2, 950, 2000); t("already enough then more levels", p.crosses && p.reached === 4 && p.newLevels === 1);
p = xpPreview(20, 355000, 5000); t("max level", !p.crosses && p.endPct === 100);
p = xpPreview(2, 500, "abc"); t("junk input", p.gain === 0 && !p.crosses);
p = xpPreview(2, 500, -5); t("negative input", p.gain === 0);
console.log(`xpprev: ${ok} passed, ${bad} failed`); if (bad) process.exit(1);
