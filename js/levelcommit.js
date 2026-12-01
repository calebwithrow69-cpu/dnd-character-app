// Pure level commit: applies a finished level-up draft to a character. No DOM, no APP.
// env = { library, campaign, steps, now, featDef(name) }. Returns the log lines.
import { ABILITIES, ABILITY_LABEL, hpAverageGain, xpForLevel } from "./rules.js";
import { ASI_FEAT, applyFeat } from "./featfx.js";
import { syncHp } from "./effects.js";
import { syncLineageSpells } from "./choices.js";
import { ensureLuck } from "./riders.js";
import { syncSubclassSpells } from "./subclassspells.js";
import { captureLevel, diffLevel } from "./levelfix.js";

export function asiResult(c, d) {
  const out = { ...c.abilities };
  if (d.asiMode !== "asi") return out;
  if (d.asiSplit === "2") { if (d.a2) out[d.a2] = Math.min(20, out[d.a2] + 2); }
  else { if (d.a1a) out[d.a1a] = Math.min(20, out[d.a1a] + 1); if (d.a1b && d.a1b !== d.a1a) out[d.a1b] = Math.min(20, out[d.a1b] + 1); }
  return out;
}

export function commitLevel(c, d, env) {
  const steps = env.steps, ids = new Set(steps.map(s => s.id));
  const log = [];
  syncHp(c); // make sure the dice total exists before anything is added to it
  const snap = captureLevel(c);
  const hpBefore = c.hp.max;
  if (ids.has("asi") || (ids.has("subgap") && d.gapMode === "feat")) {
    if (d.feat && d.feat !== ASI_FEAT) {
      const f = env.featDef(d.feat);
      c.feats.push(d.feat); log.push("Feat: " + d.feat);
      if (f) { const r = applyFeat(c, f, d.next, d.featAb); log.push(...r.log); }
    }
    else { const r = asiResult(c, d); ABILITIES.forEach(a => { if (r[a] !== c.abilities[a]) log.push(`${ABILITY_LABEL[a]} ${c.abilities[a]}\u2192${r[a]}`); }); c.abilities = r; }
  }
  { const g = steps.find(x => x.id === "subgap"); if (g && d.gapMode === "dm") log.push(`Level ${g.lv} ${g.sub} feature: ask the DM`); }
  if (!d.fromCreation) {
    const die = c.hitDice.die || 8;
    const diceGain = d.hpMode === "roll" && d.rolled ? Math.max(1, d.rolled) : hpAverageGain(die, 0);
    c.xp = Math.max(c.xp || 0, xpForLevel(d.next));
    if (!Number.isFinite(c.featBase)) c.featBase = c.level;
    c.level = d.next; delete c.hpRoll; c.hp.base = (c.hp.base || 0) + diceGain; c.hitDice.total = c.level;
  }
  syncHp(c); // Constitution, feats and features now add up from the rules data
  if (c.hp.max !== hpBefore) log.unshift(`${c.hp.max > hpBefore ? "+" : ""}${c.hp.max - hpBefore} HP`);
  if (ids.has("subclass") && d.subclass) { c.subclass = d.subclass; log.push("Subclass: " + d.subclass); }
  if (ids.has("style") && d.style) { c.feats.push(d.style); log.push("Fighting style: " + d.style); }
  { const os = steps.find(s => s.id === "order");
    if (os && d.order) {
      c.choices[os.feature] = d.order; log.push(`${os.label}: ${d.order}`);
      c.profs = c.profs || { armor: [], weapons: [] };
      const add = (grp, k) => { if (!c.profs[grp].includes(k)) c.profs[grp].push(k); };
      if (d.order === "Warden") { add("weapons", "martial"); add("armor", "medium"); }
      if (d.order === "Protector") { add("weapons", "martial"); add("armor", "heavy"); }
    } }
  if (ids.has("language") && d.language) { c.languages = [c.languages, d.language].filter(Boolean).join(", "); log.push("Language: " + d.language); }
  if (ids.has("expertise")) d.expertise.forEach(id => { if (!c.skillExpertise.includes(id)) c.skillExpertise.push(id); if (!c.skillProf.includes(id)) c.skillProf.push(id); });
  if (ids.has("mastery")) c.masteries = [...new Set([...(c.masteries || []), ...d.mastery])];
  const og = steps.find(s => s.id === "options");
  if (og) { c.choices[og.group.key] = [...new Set([...(c.choices[og.group.key] || []), ...d.options])]; log.push(`${og.group.label}: ${d.options.join(", ")}`); }
  if (ids.has("cantrips") || ids.has("spells")) [...d.cantrips, ...d.spells].forEach(name => {
    if (!c.spellcasting.spells.some(s => s.name === name)) c.spellcasting.spells.push({ name, prepared: true, always: false });
  });
  const lineage = syncLineageSpells(c, env.library, env.campaign);
  if (lineage.length) log.push(`Species spells: ${lineage.join(", ")}`);
  ensureLuck(c);
  const subSp = syncSubclassSpells(c, env.library);
  if (subSp.length) log.push(`Subclass spells: ${subSp.join(", ")}`);
  c.levelLog.push({ level: d.next, at: env.now, summary: log.join("; "), undo: diffLevel(snap, c) });
  return log;
}
