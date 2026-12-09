// Features tab panels for subclass helpers: the Alchemist's elixirs and the companion's numbers at your level.
import { esc } from "../ui.js";
import { deriveCharacter } from "../rules.js";
import * as elx from "../elixirs.js";

const sg = n => (n >= 0 ? "+" : "") + n;
const COMP = { "Artillerist": "eldritch-cannon", "Battle Smith": "steel-defender", "Reanimator": "reanimated-companion" };

export function elixirPanel(app, c) {
  if (!elx.has(c)) return "";
  const list = c.elixirs || [], max = elx.maxAt(c.level);
  const rows = list.map(e => { const d = elx.detail(c, e.effect); return `<div class="rowline"><span class="nm"><b>${esc(e.effect)}</b><span class="sub2">${esc(d.text)}</span></span>
    <button class="btn sm pri" data-a="elxDrink" data-id="${esc(e.id)}">Drink</button><button class="btn sm" data-a="elxGive" data-id="${esc(e.id)}">Give</button></div>`; }).join("");
  const opts = elx.EFFECTS.map(n => `<button class="chipbtn" data-a="elxSlot" data-v="${n}">${n}</button>`).join("");
  return `<div class="panel"><div class="panel-head"><h2>Elixirs</h2><span class="sub2">${list.length}/${max} from a Long Rest</span></div><div class="panel-body flush">
    ${rows || `<p class="muted" style="padding:12px 16px">None. A Long Rest makes ${max}.</p>`}
    <div class="rowline"><span class="nm"><b>Make now</b><span class="sub2">Alchemist's Supplies, one spell slot, you choose</span></span><span class="chips">${opts}</span></div>
    <div class="rowline"><button class="btn sm" data-a="elxRoll">Roll elixirs</button></div></div></div>`;
}

export function companionPanel(app, c) {
  const id = COMP[c.subclass]; if (c.class !== "Artificer" || !id || c.level < 3) return "";
  const mon = (app.library.monsters || []).find(m => m.id === id); if (!mon) return "";
  const d = deriveCharacter(c, app.library), L = c.level, im = Math.floor((((d.scores || c.abilities || {}).int || 10) - 10) / 2);
  const dc = d.castInfo ? d.castInfo.dc : 8 + d.prof + im, atk = d.castInfo ? d.castInfo.attackBonus : d.prof + im;
  let rows;
  if (id === "eldritch-cannon") rows = [["HP", 5 * L], ["AC", 18], ["Flamethrower", `2d8 Fire, Dex save DC ${dc}`], ["Force Ballista", `${sg(atk)} to hit, 2d8 Force`], ["Protector", `1d8 + ${Math.max(1, im)} temporary HP`]];
  else if (id === "steel-defender") rows = [["HP", 5 + 5 * L], ["AC", 12 + im], ["Force-Empowered Rend", `${sg(atk)} to hit, 1d8 + ${2 + im} Force`], ["Repair (3/day)", `2d8 + ${im} HP`], ["Steel Bond", `${sg(d.prof)} to its checks and saves`]];
  else rows = [["HP", 5 + 5 * L], ["AC", 10 + im], ["Dreadful Swipe", `${sg(atk)} to hit, 1d4 + ${im} Necrotic`], ["Death Burst", `Dex save DC ${dc}, 2d4 Necrotic`]];
  return `<div class="panel"><div class="panel-head"><h2>${esc(mon.name)}</h2><span class="sub2">At level ${L}</span></div><div class="panel-body flush">
    ${rows.map(([k, v]) => `<div class="rowline"><span class="nm">${esc(k)}</span><span class="sub2" style="text-align:right">${esc(String(v))}</span></div>`).join("")}</div></div>`;
}
