// Popup law: every modal type in views/modals.js is listed as a sheet or a dialog, never both. Pure Node.
import fs from "node:fs";
import { DIALOG, SHEET, popupKind } from "../js/popupkind.js";
let bad = 0; const fail = m => { console.log("FAIL", m); bad++; };
const src = fs.readFileSync(new URL("../js/views/modals.js", import.meta.url), "utf8");
const types = [...new Set([...src.matchAll(/case "([A-Za-z0-9_]+)"/g)].map(m => m[1]))];
for (const t of types) if (!DIALOG.includes(t) && !SHEET.includes(t)) fail("modal type not classified: " + t);
for (const t of DIALOG) if (SHEET.includes(t)) fail("in both lists: " + t);
for (const t of [...DIALOG, ...SHEET]) if (!types.includes(t)) fail("listed but not in modals.js: " + t);
if (popupKind("confirmAsk") !== "dialog" || popupKind("more") !== "sheet") fail("popupKind");
console.log(bad ? bad + " problems" : types.length + " modal types classified");
process.exit(bad ? 1 : 0);
