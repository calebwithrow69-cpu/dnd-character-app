# The Sheet: guidelines

A D&D 2024 character sheet for Caleb and his 5 players. Private, free, not for sale. It runs in the browser, works offline, and has no accounts or server.

This file is the only place rules live. Caleb reviews changes to it. How a part of the code works is in the comment at the top of its file. What to build next is in the project doc `PRIORITY-QUEUE.md`.

The old notes are in `archive/`. Open them only in an emergency, when the code, `js/changelog.js` and `git log` do not explain a change. They are a record, not rules. [C 2026-12-23]

Where each rule came from: **[C]** Caleb decided it, with the date if he was asked directly. **[T]** a technical rule a Claude session wrote; it can change if there is a better way, but tell Caleb.

## 1. Never break these

1. **Saved characters are never lost.** They exist only on each player's device. Any change to how data is saved must read the old format and be tested on an old character first. [C]
2. **The group password is never written down**, not in code, tests, notes, memory or commit messages. The repo is public. Ask Caleb for it when a session needs it. [C]
3. **Book text is never public.** `data/library.enc.json` (locked) is the only copy in the repo. Never force-add the readable `data/library.json`. [C]
4. **Book text is never reworded or invented.** If a source has a gap, say so. Tags, summaries and numbers the app works out itself are the app's reading, not the book's. [C]
   - Exception: in a monster the DM made, Studio tools may change names, damage types and numbers. The book entry never changes. [C 2026-12-31]

## 2. Who wins when things conflict

1. **Laptop wins** when one layout cannot be ideal everywhere. Phone and iPad must still work fully: nothing cut off, no sideways scrolling, every feature reachable. [C 2026-12-23]
   - Exception: the DM Studio is laptop and desktop only. Phones and iPad get a note. [C 2026-12-30]
2. **Players come first, the DM side second.** Both use the same parts and the same look in a different color. [C]
3. **Players control their sheet:** what shows and in what order. [C]
4. **These guidelines beat any design skill, template or outside advice.** [C]

## 3. How the app behaves

1. **Rule breaks: warn, never block.** Say which D&D rule is broken, then let the player go on. [C 2026-12-23]
   - Exception: character creation and level-up. Picks there are limited to what the rules give, so a character cannot be built wrong. [C 2026-12-23]
2. **Ask "Are you sure?" only when something is costly or cannot be undone.** [C 2026-12-23]
   - Cannot be undone: deleting a character, a level-up, an HP roll.
   - Costly: spell slots, limited uses, a long rest.
   - Everything else happens at once. If it removes something, show an Undo button.
   - The question names the thing and what happens to it.
3. **One window for abilities.** Tapping an ability that costs something opens one window with its cost and effect and a Cast or Use button. Then the dice. Never two questions in a row. Free abilities go straight to the dice. [C 2026-12-23]
4. **Every die rolled is shown.** Damage never rolls by itself unless Quick roll is on. [C]
5. **Rules text: a one or two line summary in the list, full text one tap away.** [C 2026-12-23]
6. **Informed choices.** Any choice that changes a character shows what the player needs to know before they pick. [C]
7. **Show options only when they are needed.** [C]
8. **Effects change the real numbers.** A condition, spell or item goes through the effects engine, so the sheet, dice and PDF agree. Nobody should need to edit a number by hand. [C]
9. **One place for each thing.** A setting, control or name appears once, and the same thing has the same name everywhere. [C]
10. **Every subclass is chosen at level 3**, whatever its entry says. [C]

## 4. How it looks

1. **Fantasy frame, plain content.** [C 2026-12-23]
   - Frame: the colored cards, and Cinzel (the carved-style font, `--display`) for page, card and window titles only.
   - Content: Inter (`--label`) for buttons, labels and numbers. Spectral (`--sans`) for item names and reading text. [C 2026-12-23]
2. **Icons sit beside names, never replace them.** Less to read is better. [C]
3. **Tappable values have a colored edge. Values you cannot tap do not.** [T]
4. **Text is never smaller than 12 px.** Contrast is at least 4.5 to 1 (3 to 1 for large text). [T]
5. **One set of buttons**, defined in the BUTTON LAW block of `css/styles.css` and nowhere else. [T]
   - Height: 44 px for touch, 32 px for a mouse. Small: 36 and 28.
   - Kinds: `.btn` plus `pri`, `danger` or `ghost`. Icons are `.iconbtn`. Choices are `.optcard`, `.chipbtn` or `.seg button`.
   - Dropdowns share one look, set in the same block. The note toolbar keeps a compact one.
   - Hover changes the border only. Nothing lifts or shines.
6. **Two kinds of window:** a sheet for choosing or doing, a small centered dialog for a question. List each new one in `js/popupkind.js`. Never use the browser's own pop-ups. [T]
7. **The same bottom bar on every phone screen:** Character, Notes, Glossary, More. New phone features go in More or a row's menu. [C]
8. **Animation and sound mark events.** Nothing loops while idle. A tap plays one short, quiet sound, on by default. Both can be turned off, and reduced motion is respected through `js/motion.js`. [C for taps on by default, T for the rest]
   - Exception: the Studio merge screen may float its two stat blocks while it waits for Merge. [C 2026-12-31]

## 5. How it talks

The app sounds like a system, not an AI. Test: delete the sentence. If the screen still works, it should not be there. [C]

- Buttons say exactly what they do: Create, Edit, Reroll. Four words at most.
- Messages state the result: "Link copied". Nine words at most.
- Errors give the cause, then the fix.
- No tutorials, reassurance, hedging ("simply", "just"), selling, chat ("we", "you'll") or exclamation marks. If a screen needs explaining, fix the screen.
- Use D&D 2024 terms without explaining them. Say "character", not "hero".
- `tools/copy-lint.mjs` checks this and must stay at zero.
- Exception: Studio tool descriptions are full, plain sentences that a new user cannot misread. [C 2026-12-31]

## 6. How Claude works here

1. **Going live** (pushing to `main` updates every player). [C 2026-12-23]
   - Allowed without asking: a bug fix that makes something work the way it was already meant to, after testing.
   - Allowed without asking: tested Studio updates (0.5.x). Before each one, save the live version as a `backup-<version>` branch, and ship it as a pull request so it can be undone. [C 2026-12-31]
   - Wait for "Push": other new features, anything else that looks or behaves differently on purpose, rules data, how characters or monsters are saved, and this file.
   - If unsure, wait.
2. **Test to match the risk.** [C 2026-12-23]
   - Every change: the quick checks in section 7, and a look at the changed screen.
   - Saved characters, rules data or dice math: every working test, with the real rules unlocked.
   - Say what was not tested.
3. **After each change, tell Caleb what changed and which parts to try.** [C]
4. **Save his usage.** Do not run long checks he can do faster by opening the app. [C]
5. **Be direct.** No flattery. Say when he is wrong. Define jargon. [C]
6. **Make no documents he did not ask for.** [C]
7. **If a request conflicts with this file, say so** and ask whether the rule changes. [T]

## 7. Technical checklist [T]

**Every code or style change**
- Bump `CACHE_VERSION` in `service-worker.js`, or players never get it. List new files in `SHELL_FILES`.
- Bump `VERSION` and add an entry in `js/changelog.js`.
- Script files use plain ASCII (`\uXXXX` for anything else).
- If how a file works has changed, update the comment at its top. Do not add release notes to this file or the archive.

**Quick checks before every push**
- `node --check` on each changed script file, then the import check:
  `for f in js/*.js js/views/*.js; do node --input-type=module -e "import('./$f').catch(e=>{if(!/document|window|localStorage|navigator|indexedDB|matchMedia/.test(e.message))console.log('$f',e.message)})"; done`
- `node tests/guidelines.test.mjs`, `node tests/copy.test.mjs`, `node tests/popups.test.mjs`, and the tests for the files you touched.
- Look at screenshots at 1280, 820, 390 and 360 px wide. A passing test does not prove a screen looks right. Check long names and big numbers.
- `git grep -I "Celestial Resistance" -- . ':!CLAUDE.md' ':!archive/'` finds nothing. A match means book text leaked.

**Changing rules data**
- `CR_PASSWORD=... node tools/crypt.mjs unlock`, edit `data/library.json`, test, then `lock` with the same password. Commit only `data/library.enc.json`.
- A different password makes every player type it again.
- If no rules changed, restore the locked file with `git checkout data/library.enc.json`.
- Changes from the DM editor go through `tools/content-update.mjs`, so players see what changed.
- `data/campaign.json` and the `data/seed-*.json` files are the group's own content and stay readable.
- Keep the SRD credit in Settings. The license requires it.

**Known test problems**
- `tests/e2e.test.mjs` is out of date and never finishes. Do not use it.
- About 17 tests need the real rules unlocked and fail without them.
- Browser tests use Playwright with Chromium at `/opt/pw-browsers/chromium`. Set `CR_LIBRARY` to the unlocked rules file.

## 8. Where the app breaks these rules today

Remove a line when it is fixed.

- Some long names are still cut off on narrow phones: Features, Play and the character name in the header (2.1).
