# Effects system — design & roadmap

The effects engine (`js/effects.js`) is the one place that turns rules JSON into
numbers on the sheet and modifiers on a roll. A feat, class/subclass feature,
species trait, condition, applied spell (`c.spellfx`), or player custom bonus
carries `effects: [Effect]`, and `collectEffects(c)` gathers them. `deriveCharacter`
reads the stat effects (AC, speed, saves, skills, DC…); `rollMods` reads the roll
effects (atk/dmg flats, bonus dice, advantage, rerolls, riders); `trackersOf` reads
limited-use counters. The effect JSON format is documented at the top of
`effects.js` and enforced by `validateEffect`; `tests/engine.test.mjs` is the
conformance suite.

## What shipped (0.2.3)

### Magic items are now effect sources
Before 0.2.3 the engine read effects from everything **except** inventory. A magic
item's only mechanical hook was the numeric `magic` field (`+N` to attack/damage or
AC); everything else — riders, charges, resistances — lived in prose the player
applied by hand. 0 of 492 library items and 0 homebrew items carried `effects`.

Now an item (or its `weapon`) can carry `effects` and `trackers`, the same JSON a
feat uses:
- `collectEffects` and `trackersOf` read `it.effects`, `it.weapon.effects`,
  `it.trackers`, `it.weapon.trackers`, gated by `itemActive(c, it)`: an attunement
  item is live only while attuned; any other worn/wielded item only while equipped
  (its id is in `c.equipment`).
- **Self-scoping.** An item's `atk`/`dmg` effect only touches rolls made *with that
  very item* (`ctx.itemId === e.item`), so a +1 sword never buffs the other hand.
  `attackCtx` now carries `itemId`. An item effect can opt out with `allAttacks:true`
  (an aura weapon that buffs every attack). Non-weapon targets (AC, saves,
  resistances) apply whenever the item is active.
- `makeItem` carries `magic`, `effects`, `trackers` from the campaign/library
  definition onto the item, and auto-flags attunement from weapon text too.
- Item charges reuse the existing tracker plumbing: a `trackers` entry on the item
  flows through `ensureLuck` into `c.resources`, shows in the Trackers panel, and a
  rider's `res:"<name>"` spends it. `ensureLuck` now runs on attune so the counter
  appears immediately.

**Worked example — Oathkeeper's Ember** (homebrew paladin longsword, `campaign.json`):
`magic:1` (the base +1), a `Divine Kindling` tracker (2 charges, long-rest/dawn), and
a `dmg` rider (`v:{dice:"2d8"}`, `dtype:"radiant"`, `res:"Divine Kindling"`). Equipped
+ attuned, its attack roll offers the radiant rider — on that sword only — and spends
a charge. The "3d8 vs Fiend/Undead" bump rides in the rider note (no target-type
context yet). Vow's Protection and Emberlight Aura stay in text (situational/aura).

### Spell effects
- `SMITES` (`riders.js`) gained **Staggering Smite** (scales +1d6/slot) and
  **Banishing Smite** (fixed 5d10 — new `fixed` flag skips per-slot scaling). All
  2024 PHB smites now surface as weapon-hit riders when known and a slot of the right
  level remains. Wilting Smite is skipped: its damage is "roll the Hit Dice you
  expended," which the fixed-die SMITES model can't express.
- **Haste** (+2 AC, advantage on Dex saves) and **Aura of Life** (resist necrotic)
  gained `effects`, so the Apply-spell flow grants them while the spell is active.

## Known data issue surfaced
Staggering Smite sits at **level 4** in the library (text says "+1d6 for each slot
level above 4"), but the 2024 PHB prints it at level 2. The import mis-leveled it, so
a paladin can't use it until level 13. The rider wiring matches the current data; the
level itself wants a rules-data fix (track with the broader spell-level audit).

## Improvement roadmap (prioritized)

1. **Choice-bound grants** — Fire Shield (fire *or* cold), Protection from Energy (one
   of five), Absorb Elements (the triggering type). Add an apply-time pick:
   `choose:{ target:"grant.resist.<pick>", options:[...] }`, resolved when the spell is
   applied and stored on the `spellfx` entry. Unblocks ~5 inert resistance spells.
2. **Conditional damage by target type** — "+1d8 vs Fiends/Undead" (Oathkeeper, Divine
   Smite, Dragon Slayer). The engine has no target context. Add an opt-in rider toggle
   (`vs:[types]`) the player asserts on the roll card; reuses the existing rider-chip
   UI. Finishes Oathkeeper's 3d8 case.
3. **Set/floor ability items** — Gauntlets of Ogre Power (Str 19), Headband of
   Intellect, Amulet of Health. `abilScore` only reads `add` on `abil.<ab>`; teach it
   `set`/`max` so a worn item can floor a score. Low effort, many classic items.
4. **Richer item charges** — partial dawn regain ("regains 1d6 at dawn", not all) and
   wand destruction on the last charge (d20, crumble on a 1). Needs a `regain` dice
   value and a `dawn` reset distinct from long rest.
5. **Trigger / reaction effects** — Fire Shield's retaliation, Armor of Agathys,
   Vow's Protection (temp HP on Divine Smite). Needs a reaction-prompt hook and a
   `tempHp`-on-trigger effect.
6. **Granted actions & movement modes** — Haste's extra action, Fly/climb speeds,
   Longstrider. Model `speed.fly` / `grant.action` beyond the single speed number.
7. **Auras to allies** — Crusader's Mantle, Aura of Life/Purity reach only the caster
   today. Broadcasting to the party ties into DM mode's shared combat state.

Items 1–3 are the highest value-to-effort and are the natural next increment.
