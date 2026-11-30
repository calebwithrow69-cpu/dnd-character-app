// XP preview (pure): what adding XP does to the progress bar and the level. ASCII only.
import { XP_TABLE } from "./rules.js";

export const levelAt = xp => { let lv = 1; for (let i = 1; i < XP_TABLE.length; i++) if (xp >= XP_TABLE[i]) lv = i + 1; return lv; };
const clamp = v => Math.max(0, Math.min(100, v));

// level/xp = the character now, add = typed amount. Bar percentages are progress through the character's current level.
export function xpPreview(level, xp, add) {
  const gain = Math.max(0, Math.floor(Number(add)) || 0), from = Math.max(0, Math.floor(Number(xp)) || 0), to = from + gain;
  const lo = XP_TABLE[Math.max(1, Math.min(20, level)) - 1], hi = level >= 20 ? lo : XP_TABLE[level];
  const pct = x => (hi > lo ? clamp((x - lo) / (hi - lo) * 100) : 100);
  const reached = levelAt(to), had = Math.max(level, levelAt(from));
  const newLevels = Math.max(0, reached - had);
  return { gain, from, to, startPct: pct(from), endPct: pct(to), reached, newLevels, crosses: newLevels > 0, toNext: level >= 20 ? 0 : Math.max(0, hi - to) };
}
