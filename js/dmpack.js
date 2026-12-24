// A ready-made DM campaign from a data file: stat blocks (they become the campaign's own creatures), saved encounters and party cards.
// It is an ordinary campaign afterwards: edit, rename or delete it like any other. Pure, no DOM. ASCII only.
//   pack: { id, name, mons: [stat block], encs: [{ name, picks: [{ id, qty, boss, pers, hid }] }] }
import * as dm from "./dmmode.js";

export function packData(pack, cards = [], now = Date.now()) {
  const mons = (pack.mons || []).map(dm.cleanMon).filter(Boolean), by = new Map(mons.map(m => [m.id, m]));
  const encs = (pack.encs || []).map((e, i) => dm.cleanSaved({ id: "p" + i, name: e.name, at: now, picks: e.picks.filter(p => by.has(p.id)).map(p => { const c = dm.monsterCreature(by.get(p.id)); return { ...p, cid: c.id, c }; }) })).filter(Boolean);
  const party = {}; cards.filter(Boolean).forEach(c => { party[c.id] = c; });
  return dm.clean({ mons, encs, party });
}
export const hasPack = pack => dm.readIndex().list.some(c => c.id === pack.id);
// A campaign added by an older version gets the parts its stat blocks did not have yet. Nothing the DM changed is touched.
export function topUpPack(pack) {
  if (!pack || !hasPack(pack)) return false; const d = dm.load(undefined, pack.id); let n = 0;
  (pack.mons || []).forEach(p => { const m = d.mons.find(x => x.id === p.id); if (!m) return; ["counters", "presets", "start"].forEach(k => { if (p[k] && m[k] === undefined) { m[k] = p[k]; n++; } }); });
  if (n) dm.save(dm.clean(d), undefined, pack.id); return n > 0;
}
// Makes the campaign once; later calls only open it, so changes made to it stay.
export function openPack(pack, cards) {
  if (!hasPack(pack)) { if (!dm.createCampaign(pack.name, undefined, pack.id)) return false; dm.save(packData(pack, cards), undefined, pack.id); }
  dm.setActive(pack.id); return true;
}
