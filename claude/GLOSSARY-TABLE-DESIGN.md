# Glossary at the table — design

Status: approved plan (session 14). Decision locked: **option A** — the glossary stays a
*reference*, not a second combat screen. Play Mode owns live action economy.

## The reframe

The glossary is an encyclopedia: ~2,500 entries (12 classes, 135 subclasses, 44 species,
67 backgrounds, 145 feats, 498 spells, 492 items, 836 monsters, 222 glossary terms, 40
rules), searchable, cross-linked, bookmarkable. It serves **prep-time** use (couch, browsing,
full writeups) well and **table-time** use badly.

Table-time job: answer one question in ~5 seconds and get out of the way. The metric is
*time-to-answer* (tap → answer → exit), because a player buried in their phone stalls the
whole table. We add a table-time layer on top of the encyclopedia; we do **not** reorganize
the taxonomy, which is fine.

Two faces of the same data: **Browse** (what exists, keep it) and **Reference** (the fast lane).

## Spine: the glossary knows the open character

Since 0.1.212 the glossary is a global screen that keeps `APP.char`. That one fact collapses
the 2,500-entry haystack to *your* needle most of the time. Every subsystem leans on it.

## The real questions (consequence, not definition)

- "I'm grappled — what can I still do?" → a condition's effects, not its prose
- "Shove DC? Is it an action?" → a rule's number + cost, not three paragraphs
- "Shortsword or scimitar?" → a comparison of 2–4, not one entry
- "What's my Sneak Attack wording?" → *my* feature, instantly, no search

## Subsystems

### 1. Fast-lane landing (Phase 1)
Open the glossary and, before typing, see in order: **active conditions on you** (if any),
**Recent** (~12 last opened, per device, localStorage like bookmarks), **Your stuff** (open
character's prepared spells, known feats, class features). Search only if none of that answers.
Reuses: open character, `detailFor`. New: a recents list + a "mine" assembler. Landing shows
when the query is empty and the current tab is the default; a query or a chosen tab falls back
to today's list.

### 2. Actionable answer cards (Phase 2) — highest leverage
For the hot ~40 mechanics (15 conditions + ~12 actions + core combat rules: cover, death saves,
resting, opportunity attacks), render a **structured answer above the book text**, collapsible:
- Conditions: **Still can / Can't / Ends when** + an "On your rolls" line from `COND_INFO`
  (`rolls`, `adv`, `dis`, `others` — already computed for the sheet). The mechanical half exists;
  only "still can / ends when" needs authoring.
- Actions: one-line effect + **DC** + **action-cost chip** (Action / Bonus / Reaction), lifted
  out of the prose (`cat:"Action"` entries embed "DC 15 Dexterity" in text today).
New: `js/glossref.js` (pure, tested) authoring ~40 structured records. **The other ~2,460
entries keep plain book text.** Structure only the hot path; structuring everything is how this
dies.

### 3. Context binding (Phase 3)
Character open: a **"Mine"** toggle per tab (your spells/feats/your class's subclasses), your
own entries **boosted in search rank**, and conditions currently on you flagged **"Active on
you."** Reuses the conditions engine + `matchQuery` rank. Option A stops here — no live
"what can I do this turn?" generator (that is Play Mode's job).

### 4. Compare tray (Phase 4)
Pin 2–4 entries → column view (spells by level/range/save/damage/conc; weapons by
damage/properties/mastery; items side by side). The "which do I use" verb. Reuses `meta` +
`detailFor`. New: a pin set + column layout.

### 5. Shelf (Phase 5)
Upgrade "Saved": grouped, reorderable, optionally per-character ("Gandork's shelf"). One-tap
save; shelf is the default landing when non-empty. Reuses bookmarks (`dnd-bookmarks-v1`).

## Rejected (scope discipline)
- Voice search / camera OCR — offline-unreliable, large surface for a 2-player group.
- A separate DM glossary — the DM reaches rules via the bestiary in DM mode; keep one glossary.
- Structuring all 2,500 entries — hot ~40 only.
- Live "what can I do this turn?" in the glossary — overlaps Play Mode (option A rejects it).

## Hooks this rests on (verified session 14)
- `js/glossary.js` pure data layer: `buildEntries`, `view`, `counts`, `matchQuery`, bookmarks
  (`loadMarks`/`saveMarks`/`toggleMark`, `LS_MARKS = "dnd-bookmarks-v1"`).
- `js/views/glossary.js`: `glState(app)` = `{cat, picked, sel, f, sort, desc, limit}`;
  `effCat`, `glEntries` (builds `app._rulesIndex`), `glOpen`/`glMark`/`glCat`, `glPane`/`paneBody`,
  `detailFor` shared with the sheet.
- `js/conditions.js` `COND_INFO[name]` = `{tag, rolls, adv, dis, others}` for 15 conditions.
- `APP.char` present on the glossary screen; `APP.turn` for action economy (Play Mode only).

## Build order (each phase ships alone)
1. Fast-lane landing — cheapest, biggest latency win.
2. Actionable cards (`glossref.js`) — biggest answer-quality win.
3. Context binding.
4. Compare tray.
5. Shelf upgrade.
