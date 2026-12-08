// Tour content. Plain words, no tutorial voice: each step says what a thing is and where it is.
// Content file: not scanned by copy-lint (like milestones.js). Keep every title under 5 words and every body under 30.
// wideSel / wideBody replace sel / body on laptops (1100px and up). sel = the first VISIBLE element that matches; a step with no match is shown centered. ASCII only.
export const TOURS = {
  home: {
    name: "Home tour",
    steps: [
      { sel: "#home-book", title: "Main button", body: "Opens your last character, or starts your first. In DM mode it opens the last campaign." },
      { sel: ".hmode", title: "Player or DM", body: "Switch between your characters and your campaigns. Each DM campaign keeps its own party, creatures and fights." },
      { sel: ".hsec", title: "Your list", body: "Newest first. New creates one, and search appears past six. Manage lists every character with backup, PDF and delete." },
      { sel: ".hparts, .libbar", title: "Glossary and Notes", body: "Both work offline. The glossary Notes belong to you, not to one character." },
      { sel: ".hbk, .libbar", title: "Backups", body: "Everything is stored in this browser only. Back up here, and install the app so the browser keeps it." },
      { sel: '[data-a="openSettings"]', title: "Settings", body: "Rulesets, sounds, the update history and data tools." }
    ]
  },
  dm: {
    name: "DM tour",
    steps: [
      { go: "dm:party", sel: '[data-a="dmCampOpen"]', title: "Campaigns", body: "Each campaign keeps its own party, creatures, encounters and fight. Switch, rename or add one here." },
      { go: "dm:party", sel: 'nav.tabs [data-v="party"]', title: "Party", body: "Players send a code from Edit character. Add an image per player; the TV uses it." },
      { go: "dm:combat", sel: '.dmpcs', title: "Pick the players", body: "Every player is in by default. Tap one to leave them out of this fight." },
      { go: "dm:combat", sel: '.dmfind', title: "Add enemies", body: "Search, set a number, tap Add. The budget bar shows the difficulty." },
      { go: "dm:combat", sel: '[data-a="dmStartFight"]', title: "Start fight", body: "Enemies roll at once, then a sheet asks for each player's number." },
      { go: "dm:combat", sel: '[data-a="dmUndo"]', title: "Undo", body: "Takes back the last change to the fight. The TV follows." },
      { go: "dm:combat", sel: '[data-a="dmScreenOpen"]', title: "Screen options", body: "Everything for the TV is behind this button." },
      { go: "dm:screen", sel: '[data-a="dmViewWindow"]', title: "Table screen", body: "Open it in a new window and put that window on the TV. Both windows follow each other." },
      { go: "dm:screen", sel: '.dmscreenm .tblgrid > .stack:last-child', title: "What the TV shows", body: "Hide enemy numbers, show AC, pick a theme and text size. Set the defeat animation. Push a message or blank the screen." }
    ]
  },
  sheet: {
    name: "Sheet tour",
    steps: [
      { sel: ".status .vitals", title: "Level, HP, AC", body: "The seal is level and XP. The vial is hit points. The shield is armor class. Each one opens its own controls." },
      { sel: 'nav.tabs [data-tab="rules"]', title: "Glossary", body: "Every class, spell, item and condition, searchable offline. Notes sits beside it." },
      { sel: ".addcond", title: "Active effects", body: "Conditions, spell effects and drains. They change your numbers, and End removes them." },
      { sel: ".hubcell", wideSel: ".hubfan", title: "Quick tools", body: "The Tools button lists dice, effects, calculator, rest and hit points with their current state. Edit the list in Configure.", wideBody: "The sidebar lists dice, effects, calculator, rest and hit points. Edit the list in Configure." },
      { sel: '[data-a="jumpOpen"]', title: "Search and jump", body: "Find any tab, tool, skill, feature or item. Edit character is in here too: level up, feats, scores." },
      { sel: '[data-a="toCharacter"]', title: "Home", body: "Home jumps to your character from any page. The arrow goes back one page." },
      { sel: '[data-a="helpOpen"]', title: "Help", body: "The ? replays this tour. Every screen has one in its header." },
      { sel: 'nav.tabs [data-tab="settings"]', title: "Settings", body: "Sheet layout, sounds, rule sets and backups. Backups matter: there is no account behind this app." }
    ]
  }
};
export const REWARD = { id: "silver", name: "Silver", about: "Silver accent colour" };
