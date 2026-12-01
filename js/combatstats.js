// Numbers kept while a combat runs, shown when it ends. Pure, no DOM. ASCII only.
export const newStats = () => ({ d20: [], att: 0, crits: 0, nat1: 0, hits: 0, dmg: 0, dmgMax: 0, taken: 0, healed: 0, casts: 0 });

// parts = the roll card's parts: { label, total, bd, crit }. A d20 shows its die as "[14]" at the start of bd.
export function recordRoll(s, title, parts) {
  let dmg = 0, any = false; // one roll can carry several damage types: it counts as one hit
  (parts || []).forEach((p, i) => {
    const m = /^\[(\d+)\]/.exec(String(p.bd || ""));
    if (i === 0 && m) {
      const v = +m[1]; s.d20.push(v);
      if (/attack|strike|to hit/i.test(title || "")) s.att += 1;
      if (v === 20) s.crits += 1; if (v === 1) s.nat1 += 1;
    } else if (/damage/i.test(p.label || "")) { dmg += Math.max(0, Math.round(+p.total) || 0); any = true; }
  });
  if (any) { s.dmg += dmg; s.hits += 1; if (dmg > s.dmgMax) s.dmgMax = dmg; }
}
export const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : 0;

// Tiles for the summary screen, in reading order. tone: good | bad | "" for the colour of the number.
export function summaryTiles(s, rounds) {
  const rolled = s.d20.length;
  const t = [
    { label: "Rounds", value: String(rounds), tone: "" },
    { label: "Damage dealt", value: String(s.dmg), tone: s.dmg ? "good" : "" },
    { label: "Damage taken", value: String(s.taken), tone: s.taken ? "bad" : "" },
    { label: "Healing", value: String(s.healed), tone: s.healed ? "good" : "" },
    { label: "d20 rolls", value: String(rolled), tone: "" },
    { label: "Average d20", value: rolled ? String(avg(s.d20)) : "-", tone: "" }
  ];
  if (s.att) t.push({ label: "Attack rolls", value: String(s.att), tone: "" });
  if (s.hits) t.push({ label: "Biggest hit", value: String(s.dmgMax), tone: "good" }, { label: "Average hit", value: String(Math.round(s.dmg / s.hits * 10) / 10), tone: "" });
  t.push({ label: "Natural 20s", value: String(s.crits), tone: s.crits ? "good" : "" }, { label: "Natural 1s", value: String(s.nat1), tone: s.nat1 ? "bad" : "" });
  if (s.casts) t.push({ label: "Spells cast", value: String(s.casts), tone: "" });
  return t;
}
