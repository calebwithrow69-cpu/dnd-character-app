# Notes as a campaign tool — design

Status: approved lane (session 14). Chosen over a layout-only pass and an editor phase-2 pass.
Decision locked: **light campaign label** — players get a simple campaign name/tag they set
themselves, independent of DM mode; works for a player or a DM. DM-mode campaigns can map onto
the same tag later.

## The spine

Today notes is a flat, gamified notepad: one app-wide ledger, free-text categories, a
rich contenteditable editor, and a "note level" (1 letter = 1 point) that earns badges and
cosmetic unlocks. The campaign-tool version makes notes **scoped and typed** — organized by
character and campaign, with templates for the note shapes D&D actually uses — while keeping
the editor and the unlock economy untouched. Every note already carries a `charId`; that link
is the foundation this builds on.

## The jobs

1. **Scope** — a note belongs to a character (journal, backstory, personal quests), a campaign
   (shared lore, session logs, quest log, NPCs, locations), or general (DM prep, scratch).
2. **Types** — Session log, NPC, Quest, Location, Lore, Journal (replaces ad-hoc categories).
3. **Templates** — "New session log" drops a skeleton (date, present, recap, decisions, loot,
   XP, cliffhanger); NPC and Quest likewise.
4. **Linking** — a note references a character or a glossary entry (reuse the glossary's
   `glJump`-by-name) and note→note.
5. **Table use** — when a character is open, notes default to *that character's* notes, pinned +
   recent first, with quick-new actions (parallels the glossary landing).

## Data model (locked decision)

A note gains optional `camp` (campaign label, string). Scope is derived, not a stored enum:
- `charId` set → **character** scope (field already exists).
- `camp` set → **campaign** scope.
- neither → **general**.
A note may carry both (a character's note within a campaign). A device-level "current campaign"
(`dnd-notes-v1` ledger field or a pref) lets new notes default their `camp`. No DM-mode
dependency. Old notes (no `charId`/`camp`) read as General; nothing migrates or breaks.

## Phases (each ships alone)

- **P1 — Scope.** Add `camp` (sanitized). A scope switcher in the notes sidebar: **This
  character** (filters `charId` == open character), **Campaign** (filter by the chosen label;
  sub-select when several exist), **All**. Default to the open character's notes when a
  character is open. New notes inherit the active scope (set `charId`/`camp`). Editor gains an
  optional Campaign field beside Category. Keep `cat` as-is for now (types are P2).
- **P2 — Types + templates.** A small type set and per-type skeleton on New.
- **P3 — Linking** (characters + glossary entries + note→note; reuse `glJump`).
- **P4 — Campaign binding for DMs** (ties to the queued DM Screen notes tab, M3).
- **P5 — Notes landing** (pinned + recent for the current scope, quick-new).

## Scope discipline (do not)

- No editor rebuild (that is lane C / rich-notes phase 2, queue B2).
- No sync/sharing — notes stay per-device like everything else.
- No painful migration — `cat` stays, `camp` is optional, scope is derived.
- Gamification (note level, badges, unlocks) is untouched.

## Hooks (session 14)

- `js/notes.js` pure data layer: notes `{id,title,body,html,cat,pin,charId,created,updated}` in
  `dnd-notes-v1` (IndexedDB via `js/kv.js`); `clean`/sanitize, `SORTS`, `stats`, `exportData`.
- `js/views/notes.js`: `notesBody` = `.nb-side` (New, search, `nbCats`, sort, `nbStats` level
  card, exports) + `.nb-list` + `.nb-edit`; `nbState(app)` holds `{q, cat, sort, desc, sel,
  edit}`. Phone stacks; an open note is its own page (`data-sel`).
- `charId` already links a note to a character. Glossary cross-link = `glJump` by name.
- Notes is a global screen (`goNotes`), keeps `APP.char` (0.1.212).

## Related queue items
B2 (editor phase 2), U2 (legacy-note checkboxes dead), U16 (level card below fold), U10 (native
sort select), M3 (DM Screen notes tab — P4 lands there).
