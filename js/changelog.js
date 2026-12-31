// Version info and changelog. Add the newest release at the TOP of CHANGELOG
// and bump VERSION (and CACHE_VERSION in service-worker.js).
// ASCII only in this file.

export const VERSION = "0.5.4";
export const STAGE = "Beta";
export const TESTERS = "Caleb + group";

export const CHANGELOG = [
  {
    v: "0.5.4",
    date: "2026-12-31",
    stage: "Beta",
    blurb: "Studio has one frame, a new Create screen and one monster list.",
    groups: [{ title: "Studio", items: [
      "Saved monsters show in every campaign",
      "Create shows all three ways to start",
      "Load monster shows the stat block beside the list",
      "Save and Export are at the top right",
      "Export: PNG, PDF, monster file, text, print",
      "Open a monster file on another device",
      "New loading screen"
    ] }]
  },
  {
    v: "0.5.3",
    date: "2026-12-31",
    stage: "Beta",
    blurb: "Studio fixes.",
    groups: [
      { title: "Studio", items: [
        "Delete shows on saved monsters in dark mode.",
        "Unbuilt tools are marked Coming soon."
      ] }
    ]
  },
  {
    v: "0.5.2",
    date: "2026-12-31",
    stage: "Beta",
    blurb: "Every line of the stat block is editable.",
    groups: [
      { title: "Studio", items: [
        "Tap any line to edit it on the right.",
        "Tools is one grid with a search.",
        "Borrowed abilities use this monster's name.",
        "Skills, initiative, gear and conditions are editable.",
        "Descriptions and searchable tags in Details.",
        "Save sits at the bottom left.",
        "The opening screen lasts longer."
      ] }
    ]
  },
  {
    v: "0.5.1",
    date: "2026-12-31",
    stage: "Beta",
    blurb: "A new way to create in Studio.",
    groups: [
      { title: "Studio", items: [
        "Studio opens on your creations, beside the side tabs.",
        "Create: Homebrew, Load monster or Generate.",
        "Load monster filters by what a monster does.",
        "Add and CR are tabs on the left.",
        "Merge blends the two names.",
        "A reload keeps unsaved work."
      ] }
    ]
  },
  {
    v: "0.5.0",
    date: "2026-12-31",
    stage: "Beta",
    blurb: "Studio tabs, sliders, history and file export.",
    groups: [
      { title: "Studio", items: [
        "Tabs on the left: Gear, Traits, Tools, History, Details.",
        "Tapping a stat edits only that stat.",
        "Sliders replace dials.",
        "History keeps the last 10 changes of a monster.",
        "Merge adds a second monster into the open one.",
        "The arrow beside Save makes a PNG or PDF."
      ] }
    ]
  },
  {
    v: "0.4.0",
    date: "2026-12-30",
    stage: "Beta",
    blurb: "A new full-screen Studio for laptop and desktop.",
    groups: [
      { title: "Studio", items: [
        "The stat block stays in the middle.",
        "Tools open one panel at a time.",
        "Projects open from a list, with folders.",
        "Changes stay until Save. Exit asks first.",
        "Phones and tablets are not supported."
      ] }
    ]
  },
  {
    v: "0.3.0",
    date: "2026-12-30",
    stage: "Beta",
    blurb: "One Dungeon Master table for exploring and fights.",
    groups: [
      { title: "Table", items: [
        "Party HP and conditions change any time.",
        "Dungeon turns go by seat or roll.",
        "An optional DM turn joins the order.",
        "The TV shows whose turn it is.",
        "Undo covers exploring and fights.",
        "Long rest restores the party's HP."
      ] },
      { title: "Campaign setup", items: [
        "XP or milestone leveling.",
        "Enemy HP, initiative and critical hit choices.",
        "House rules, shown on the TV."
      ] }
    ]
  },
  {
    v: "0.2.29",
    date: "2026-12-30",
    stage: "Beta",
    blurb: "Dungeon Master combat and party fixes.",
    groups: [
      { title: "Combat", items: [
        "Undo stays with its own fight and campaign.",
        "Large fights and every condition are kept.",
        "XP is paid once per fight, saves included.",
        "Hand-added characters receive XP.",
        "Holding N advances one turn.",
        "Fixing the acting creature's initiative skips nobody.",
        "Max HP, current HP and amount boxes behave.",
        "Plural searches find creatures.",
        "Phones show the help bubble and campaign name."
      ] },
      { title: "Party", items: [
        "Enter adds a character; outside taps keep typing.",
        "Guessed HP follows level changes.",
        "Duplicate names are pointed out."
      ] }
    ]
  },
  {
    v: "0.2.28",
    date: "2026-12-30",
    stage: "Beta",
    blurb: "TV screen edges and party list.",
    groups: [
      { title: "TV screen", items: [
        "Boss fights fit the whole party.",
        "Wider margin around the screen.",
        "Initiative strip stays above boss art."
      ] }
    ]
  },
  {
    v: "0.2.27",
    date: "2026-12-30",
    stage: "Beta",
    blurb: "Add Gandork in Debug mode.",
    groups: [
      { title: "Manage", items: [
        "Add Gandork shows only in Debug mode.",
        "Adding again makes a new copy."
      ] }
    ]
  },
  {
    v: "0.2.26",
    date: "2026-12-30",
    stage: "Beta",
    blurb: "A Studio with tools.",
    groups: [
      { title: "DM Studio", items: [
        "Three modes: Make, Edit and Merge.",
        "The stat block is the editor. Drag its numbers.",
        "Drag weapons, armor and traits onto it.",
        "Drag the CR track to raise or lower a monster.",
        "Dials for attack, damage dice, bonus and save DC.",
        "An armor mixer for new enemies.",
        "Merge two monsters at their average CR.",
        "Change a book monster in your own copy.",
        "Open a Bestiary monster in the Studio."
      ] }
    ]
  },
  {
    v: "0.2.25",
    date: "2026-12-30",
    stage: "Beta",
    blurb: "DM Studio.",
    groups: [
      { title: "DM Studio", items: [
        "Make enemies in the Studio tab.",
        "Give enemies a name, or use random names.",
        "Change AC, HP, weapons and traits.",
        "See each change in the live stat block.",
        "Undo, redo and copy enemies.",
        "Save and load versions of an enemy.",
        "Separate laptop and phone layouts.",
        "Change or delete saved enemies.",
        "Heavy armor at low CR keeps at least half the HP. Fixed.",
        "Saved stat blocks keep their line breaks. Fixed."
      ] }
    ]
  },
  {
    v: "0.2.24",
    date: "2026-12-30",
    stage: "Beta",
    blurb: "Generate humanoid enemies.",
    groups: [
      { title: "DM Bestiary", items: [
        "Generate makes up to 12 enemies from species, role, CR and armor odds.",
        "Casters get spells per day by theme.",
        "Save to Mine keeps them.",
        "CR lists run in order. Fixed."
      ] }
    ]
  },
  {
    v: "0.2.23",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "Magic items and buff spells change the numbers.",
    groups: [
      { title: "Magic items", items: [
        "Worn and attuned items change AC, saves, ability scores, Speed, spell DC, resistances and senses.",
        "Items that need attunement are marked. Items worn before this update count as attuned, up to 3.",
        "Items with powers appear in Play: charges, spells with the item's own save DC, potions, daily uses.",
        "Charges come back on a long rest by the item's own dice.",
        "Weapon +1, Flame Tongue, Armor of Resistance and similar: choose the weapon, armor or damage type in Gear.",
        "Staffs are usable as a Quarterstaff.",
        "Bonus damage against a Dragon, Fiend or Undead is an option on the attack roll.",
        "Advantage against spells is an option on the save.",
        "Some magic armor and shields gave a +1 they do not have. Fixed."
      ] },
      { title: "Spells on you", items: [
        "Bless and Bane roll their 1d4 on attack rolls and saves.",
        "43 more spells can be applied: Haste, Fly, Magic Weapon, Fire Shield, Armor of Agathys, Enhance Ability and others.",
        "Spells with a choice ask for it: Protection from Energy, Elemental Weapon, Guidance.",
        "Conditions and Bless count for spell attacks."
      ] },
      { title: "Species", items: [
        "40 species show their Darkvision, resistances, Swim and Climb Speeds, and saves with Advantage."
      ] },
      { title: "DM mode", items: [
        "Fights track recharge, uses per day, Legendary Actions left, daily spells and your own counters.",
        "Recharge abilities roll at the start of the monster's turn."
      ] },
      { title: "Backups", items: [
        "A full backup includes builds, rulesets, backgrounds, bookmarks, saved fights and the fight in progress."
      ] }
    ]
  },
  {
    v: "0.2.22",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "Spells roll all of their dice.",
    groups: [
      { title: "Spell damage", items: [
        "Magic Missile rolls every dart: 3d4+3, not 1d4+1.",
        "Scorching Ray and Eldritch Blast roll each ray or beam in turn, on one casting.",
        "Chromatic Orb, Spiritual Weapon, Flame Blade, Sorcerous Burst and Dragon's Breath roll damage.",
        "Toll the Dead, Sword Burst, Create Bonfire, Lightning Lure and other cantrips grow at levels 5, 11 and 17.",
        "Flame Strike, Ice Storm and Meteor Swarm roll both damage types.",
        "More spells grow with a higher slot.",
        "Prayer of Healing, Healing Spirit and Aura of Vitality roll healing."
      ] }
    ]
  },
  {
    v: "0.2.21",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "DM mode: a ready campaign for the level 6 game.",
    groups: [
      { title: "DM mode", items: [
        "Home, Dungeon Master: the level 6 game adds its own campaign with stat blocks, saved encounters and the party.",
        "Load encounter sits at the top of fight setup.",
        "A creature can have effects of its own, under Conditions, Special.",
        "A second tap on an effect turns it off.",
        "New custom effects: Damage taken, less and Resistances off.",
        "Backups include your own stat blocks.",
        "Long names wrap in the fight list and party cards."
      ] }
    ]
  },
  {
    v: "0.2.20",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "Character PDF fixes.",
    groups: [
      { title: "Character PDF", items: [
        "Attacks from armor, features and cantrips are listed, not only carried weapons.",
        "Maneuvers, magic item plans, armor model and other picks are listed with their feature.",
        "Attuned items, tools and the shield mark are filled in.",
        "Tables in the rules pages print as tables.",
        "Notes written on gear print at the end.",
        "Armor training and spell slot marks line up with their boxes."
      ] }
    ]
  },
  {
    v: "0.2.19",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "Ability buttons now do what the ability does.",
    groups: [
      { title: "Buttons", items: [
        "Reckless Attack has an Activate button. It ends at Next turn.",
        "Rage asks which serum, compound, animal or beast form comes with it.",
        "Action Surge gives your Action back.",
        "Opportunity Attack, the Light weapon extra attack, War Priest and similar abilities roll the attack.",
        "Cunning Action, Dodgy and similar abilities open Dash, Hide or Dodge as a Bonus Action.",
        "Channel Divinity, Focus Points, Sorcery Points, Bardic Inspiration and Wild Shape are spent by the abilities that use them.",
        "Temporary HP from Adrenaline Rush, Wild Shape and similar abilities is added for you.",
        "Healing potions open a window: Drink adds the HP, Give rolls it for someone else.",
        "Weapons are swapped in the attack window, before the roll. It costs no Bonus Action.",
        "Feat abilities that cost an action sit with your other actions."
      ] },
      { title: "Potions", items: [
        "Greater heals 4d4+4, Superior 8d4+8, Ultimate 10d4+20.",
        "Settings, Experimental, Full potions: drunk as an Action, a potion heals its maximum."
      ] },
      { title: "Fixes", items: [
        "Timed effects stop when their time runs out. Dash and Rage used to stay on.",
        "Concentration ends with the spell's timer.",
        "The same bonus from an item and a feat counts once.",
        "Dash shows the right Speed: 60 ft, not 120.",
        "A new roll no longer shows the last roll's numbers."
      ] }
    ]
  },
  {
    v: "0.2.18",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "Four level 6 characters ready to play, each with a guide.",
    groups: [
      { title: "Level 6 game", items: [
        "Home has a Level 6 game card with four characters to choose from.",
        "Each character has a guide that names the buttons to tap.",
        "The Play tab has a Guide button for these characters."
      ] },
      { title: "Fixes", items: [
        "Resistance labels under the HP bar are readable.",
        "The class icon on Home shows in the light theme."
      ] }
    ]
  },
  {
    v: "0.2.17",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "Heroic Inspiration and Unarmed Strike favorites now stay.",
    groups: [
      { title: "Fixes", items: [
        "Heroic Inspiration stays when a character is reopened.",
        "Unarmed Strike and Lightning Launcher stay in Favorites."
      ] }
    ]
  },
  {
    v: "0.2.16",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "DM fight screen: attacks first, conditions in one place.",
    groups: [
      { title: "DM fight screen", items: [
        "Next turn opens the new creature with its attacks ready to roll.",
        "Conditions holds conditions, concentration, effects and resistances.",
        "Edit holds stats, names, duplicate and the TV options.",
        "Damage is the main button. Full names fit in the initiative list.",
        "Phones open one window per creature, with arrows and Next turn."
      ] },
      { title: "Party", items: [
        "The Initiative field on a player is now named Initiative bonus."
      ] }
    ]
  },
  {
    v: "0.2.15",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "Table screen: the whole initiative order fits. New button and number font.",
    groups: [
      { title: "Table screen", items: [
        "The full initiative order always fits, with a line where the next round starts.",
        "Numbered enemies show their number large and stay in number order.",
        "The board uses the full height of the screen.",
        "The creature taking its turn has a gold outline."
      ] },
      { title: "Screens", items: [
        "Buttons, labels and numbers use Inter."
      ] },
      { title: "DM", items: [
        "The initiative window asks for each player's total."
      ] }
    ]
  },
  {
    v: "0.2.14",
    date: "2026-12-23",
    stage: "Beta",
    blurb: "Plainer buttons and numbers. Undo replaces some questions.",
    groups: [
      { title: "Screens", items: [
        "The carved font is for titles only. Buttons, lists and numbers use the text font.",
        "Dropdowns look the same everywhere.",
        "Larger tap areas for proficiency dots, counters and small links.",
        "Spell level emblems are darker on light themes."
      ] },
      { title: "Play", items: [
        "Start combat starts at once.",
        "Removing an effect shows Undo.",
        "Equipping over a worn item swaps it and shows Undo."
      ] },
      { title: "Notes", items: [
        "Links are added in an app window."
      ] }
    ]
  },
  {
    v: "0.2.13",
    date: "2026-12-22",
    stage: "Beta",
    blurb: "Favorites lead the Play list. New tap sounds. Larger small text.",
    groups: [
      { title: "Play", items: [
        "Favorites are the first section of Play, in your order.",
        "Star attacks, spells, items and features from their details.",
        "After favorites, attacks and cantrips sort by attack bonus."
      ] },
      { title: "Screens", items: [
        "Smallest text is now 12 px.",
        "Shorter status card on phones.",
        "Tab banners are slimmer and no longer animate.",
        "Hotbar is called Favorites everywhere."
      ] },
      { title: "Sound and motion", items: [
        "New recorded sounds for taps, tabs, switches and confirmations.",
        "Settings: All, Events only or Off.",
        "Level-up and death save sounds play.",
        "Hits are quieter and match the other sounds.",
        "Reduced motion covers every effect and rests the HP bar.",
        "The AC shield glints once when AC changes."
      ] },
      { title: "Settings", items: [
        "Each setting has one place. Status card options are under Character sheet.",
        "Quick roll is under Play.",
        "Reset section on every Look and Play page."
      ] },
      { title: "Fixes", items: [
        "iPad: the HP bar uses the full width.",
        "The Hints switch shows its real state.",
        "Light mode on phones: More is readable.",
        "DM: Add player is readable in dark mode.",
        "DM: XP pace and players' initiative no longer cover the enemy list."
      ] }
    ]
  },
  {
    v: "0.2.12",
    date: "2026-12-16",
    stage: "Beta",
    blurb: "DM mode has a Bestiary tab.",
    groups: [
      { title: "DM", items: [
        "Bestiary tab: filter by CR, type, size, book, tag and traits. Sort by CR, name, HP or AC.",
        "Encounter bar: build, save and load encounters, or draw a random group that fits the party.",
        "Pin creatures, add habitats, tags and session notes.",
        "Add one creature or a whole encounter to a running fight."
      ] }
    ]
  },
  {
    v: "0.2.11",
    date: "2026-12-10",
    stage: "Beta",
    blurb: "Table screen initiative is a straight list.",
    groups: [
      { title: "DM", items: [
        "Initiative on the table screen is one column: side icon, name, roll.",
        "Up now and Next are tagged. Names no longer cut off.",
        "Next shows by default on new campaigns."
      ] }
    ]
  },
  {
    v: "0.2.10",
    date: "2026-12-10",
    stage: "Beta",
    blurb: "Clearer summons, one status button, cleaner initiative list.",
    groups: [
      { title: "Summons", items: [
        "Icons and tags show what each summon is tied to and how hurt it is.",
        "A missing stat block now says so and asks for your own numbers.",
        "Empty fields flag themselves when an action needs them."
      ] },
      { title: "Sheet", items: [
        "Phones show one Status button instead of two that did the same thing.",
        "Hints start off on a new device. Settings turns them on."
      ] },
      { title: "DM", items: [
        "Initiative is one row per creature: order, side, name, health, result."
      ] }
    ]
  },
  {
    v: "0.2.9",
    date: "2026-12-10",
    stage: "Beta",
    blurb: "Summons tracker.",
    groups: [
      { title: "Summons", items: [
        "Casting a summoning spell opens a summon form: pick a stat block or type your own numbers.",
        "Summons track hit points, take damage, heal, get temporary HP and can be dismissed with Undo.",
        "Attacks roll from the stat block on the roll card.",
        "Summons tied to Concentration end when you lose it. Find Familiar, Animate Dead and similar spells stay.",
        "Phones get a Summons tab on the right edge. Laptops list them under Quick tools."
      ] },
      { title: "Safety", items: [
        "app should no longer cause your device to explode dangerously if you level up past 20."
      ] }
    ]
  },
  {
    v: "0.2.8",
    date: "2026-12-10",
    stage: "Beta",
    blurb: "Character PDF gains reference pages.",
    groups: [
      { title: "PDF", items: [
        "The PDF now ends with reference pages: species, background, feats, class and subclass features, spell text and magic items."
      ] }
    ]
  },
  {
    v: "0.2.7",
    date: "2026-12-09",
    stage: "Beta",
    blurb: "Alchemist elixirs, companion numbers, and a prompt for pending choices.",
    groups: [
      { title: "Artificer", items: [
        "Alchemist elixirs on Features: a Long Rest makes them, Drink or Give them, or make one with a spell slot.",
        "Eldritch Cannon, Steel Defender and Reanimated Companion show HP, AC and attacks at your level.",
        "Level-up opens any pending choice, and Magic Item Plans for a swap.",
        "The Eldritch Cannon stat block no longer shows ability scores."
      ] }
    ]
  },
  {
    v: "0.2.6",
    date: "2026-12-09",
    stage: "Beta",
    blurb: "Artificer choices, effects and stat blocks; a class table on Features.",
    groups: [
      { title: "Artificer", items: [
        "Choices panel on Features: Magic Item Plans, Armor Model, Strange Modifications and replacement tools.",
        "Armor Model adds its weapon attacks, Powered Steps and Dampening Field; Improved Armorer and Perfected Armor scale them.",
        "Chemical Mastery grants Poisoned immunity; Soul of Artifice saves scale with attuned items.",
        "Stat blocks: Eldritch Cannon, Steel Defender, Reanimated Companion.",
        "The Reanimator is now sourced to EFA."
      ] },
      { title: "Main menu", items: ["The Library rail stays beside Glossary, Notes and Rulesets on wide screens.", "Campaign is greyed out (Work in progress); in Dungeon Master mode Characters reads Campaigns."] },
      { title: "Features tab", items: ["The level track is replaced by a class features table with your level marked."] }
    ]
  },
  {
    v: "0.2.5",
    date: "2026-12-09",
    stage: "Beta",
    blurb: "The Artificer class, with five Eberron subclasses and the Reanimator.",
    groups: [
      { title: "New class", items: [
        "Artificer: spellcasting from level 1, Tinker's Magic, Replicate Magic Item, Flash of Genius and the rest of the class to level 20.",
        "Subclasses: Alchemist, Armorer, Artillerist, Battle Smith, Cartographer and Reanimator, with their always-prepared spells.",
        "56 spells gained the Artificer class (109 on the full list).",
        "The Artificer picks one Artisan's Tools proficiency at creation, on top of Thieves' Tools and Tinker's Tools."
      ] }
    ]
  },
  {
    v: "0.2.4",
    date: "2026-12-09",
    stage: "Beta",
    blurb: "One consistent bottom bar, a cleaner sheet, and a prompt menu.",
    groups: [
      { title: "Fixes", items: [
        "The bottom bar is now the same whether a character is open or not, so it no longer jumps when you switch tabs.",
        "The Hints switch in Settings turns hints off.",
        "The Sheet tab shows one stat web plus skill roller at the top, not two copies of your scores."
      ] },
      { title: "Main menu", items: [
        "A larger Player / Dungeon Master switch; the logo and the Help and Settings icons moved out of the header (Settings and Help live under More).",
        "Removed the Rest and Dice shortcuts from the character card."
      ] }
    ]
  },
  {
    v: "0.2.3",
    date: "2026-12-09",
    stage: "Beta",
    blurb: "Magic weapons and a few spells now change your sheet.",
    groups: [
      { title: "Magic items", items: [
        "A magic weapon or item can carry real effects, not just a +1: bonuses, extra-damage riders and charges work on the sheet.",
        "A weapon's bonus and rider apply only to attacks made with that weapon.",
        "Oathkeeper's Ember: +1, and Divine Kindling (2 charges) adds 2d8 radiant on a hit. Equip it and attune to use it.",
        "Item charges show in the Trackers panel and are spent from the roll card."
      ] },
      { title: "Spells", items: [
        "Staggering Smite and Banishing Smite now appear as smite options on a weapon hit.",
        "Haste (+2 AC, advantage on Dexterity saves) and Aura of Life (resist necrotic) apply while active."
      ] }
    ]
  },
  {
    v: "0.2.2",
    date: "2026-12-08",
    stage: "Beta",
    blurb: "Start a note from a template.",
    groups: [
      { title: "Notes", items: [
        "New-from-template chips in Notes: Session log, NPC, Quest, Location.",
        "Each drops in a ready-made skeleton and files the note under its type."
      ] }
    ]
  },
  {
    v: "0.2.1",
    date: "2026-12-08",
    stage: "Beta",
    blurb: "Notes can belong to a character or a campaign.",
    groups: [
      { title: "Notes", items: [
        "A scope switcher at the top of Notes: this character, a campaign, or all.",
        "With a character open, Notes shows that character's notes first.",
        "Give a note a campaign name to group it; new notes keep the scope you are in."
      ] }
    ]
  },
  {
    v: "0.2.0",
    date: "2026-12-08",
    stage: "Beta",
    blurb: "Beta. The glossary opens to a table landing.",
    groups: [
      { title: "Glossary at the table", items: [
        "Opens to what you reach for mid-game: conditions on you now, recent lookups, your own spells, feats and features.",
        "No character or history yet: it opens to the rules list as before.",
        "Recent remembers the last 12 things you opened on this device."
      ] }
    ]
  },
  {
    v: "0.1.213",
    date: "2026-12-09",
    stage: "Pre-build",
    blurb: "Settings is a list of categories with a detail pane.",
    groups: [
      { title: "Settings", items: [
        "Ten sections are grouped as Look, Play and App, each row showing its current value.",
        "Phones open a category and Back returns to the list. iPad and laptop show both side by side.",
        "Search shows matching rows across every section.",
        "Reset questions are dialogs, not browser prompts."
      ] }
    ]
  },
  {
    v: "0.1.212",
    date: "2026-12-08",
    stage: "Pre-build",
    blurb: "One More sheet, one bar, one popup rule.",
    groups: [
      { title: "Navigation on phones", items: [
        "Bar order is Character, Notes, Glossary, More on every screen.",
        "More is a bottom sheet everywhere: top three actions, then Plan and Manage folded.",
        "The dots beside a character open the same kind of sheet.",
        "Notes and Glossary from a character are the main screens. Back returns to the sheet."
      ] },
      { title: "Popups", items: [
        "Choosing and acting use a bottom sheet. Are-you-sure questions are centred dialogs.",
        "Fixed a popup that could close the moment it opened on some Android phones."
      ] }
    ]
  },
  {
    v: "0.1.211",
    date: "2026-12-08",
    stage: "Pre-build",
    blurb: "One bottom bar on every main screen.",
    groups: [
      { title: "Navigation on phones", items: [
        "The bottom bar stays on Characters, Glossary, Notes, Rulesets and More. The active tab is highlighted.",
        "More is a screen, not a window: Rulesets, Back up, Import, Settings, Help.",
        "The bar hides while a note is being edited."
      ] }
    ]
  },
  {
    v: "0.1.210",
    date: "2026-12-08",
    stage: "Pre-build",
    blurb: "Phone main menu rebuilt around picking a character.",
    groups: [
      { title: "Main menu on phones", items: [
        "One-row top bar with the Player / DM switch, Help and Settings.",
        "The last-played character has Continue, Rest and Dice. The stats strip is gone from phones.",
        "Every other character is a row with a menu: Open, Rest, Dice, Plan, Loadouts, Shop, Edit, PDF, Back up, Delete. This replaces the Play / Plan / Manage tabs on phones.",
        "Bottom bar: Characters, Glossary, Notes, More. Rulesets, backup and import are under More.",
        "Search shows from 7 characters. The backup warning is one tappable line."
      ] }
    ]
  },
  {
    v: "0.1.209",
    date: "2026-12-08",
    stage: "Pre-build",
    blurb: "Living and Fallen switch is back to normal height.",
    groups: [
      { title: "Main menu", items: [
        "The Living / Fallen switch no longer stretches down the list column."
      ] }
    ]
  },
  {
    v: "0.1.208",
    date: "2026-12-08",
    stage: "Pre-build",
    blurb: "Main menu fills the screen, with actions per character.",
    groups: [
      { title: "Main menu", items: [
        "Full-width header and a library sidebar. Characters, Campaign, Glossary, Notes and Rulesets sit on the left, needs-attention items at the bottom.",
        "The selected character shows a stats row and three tabs: Play (open, rest, dice), Plan (build planner, loadouts, shop) and Manage (edit, PDF, back up, delete).",
        "Search sits above the list with a New button. Import character or backup is under the list.",
        "Settings uses a gear icon and Plan uses a stairs icon."
      ] }
    ]
  },
  {
    v: "0.1.207",
    date: "2026-12-08",
    stage: "Pre-build",
    blurb: "New sheet shell: Tools tab, compact status card, Main menu.",
    groups: [
      { title: "Sheet", items: [
        "Armor class shows a flat shield by tier. The AC window lists the tiers and how much more AC reaches the next one.",
        "On phones the bottom bar has a labelled Tools tab. It lists your quick tools with their current state.",
        "The status card is shorter on phones. A Status button opens experience, numbers and active effects. Settings > Customization > Status bar has the switches.",
        "Class, subclass, species and background show as chips on the status card. Each opens its Glossary entry.",
        "Icons use a two-tone style."
      ] },
      { title: "Main menu", items: [
        "New layout: character list with a detail pane on wide screens, and a side column with Glossary, Notes, Rulesets and Backup.",
        "Campaign button added. It is a placeholder for an upcoming feature."
      ] },
      { title: "Navigation", items: [
        "The phone and browser Back button and Escape go back one layer at a time instead of leaving the app."
      ] },
      { title: "Rules data", items: [
        "The Base game ruleset list uses the full spell names from 0.1.206."
      ] }
    ]
  },
  {
    v: "0.1.206",
    date: "2026-12-07",
    stage: "Pre-build",
    blurb: "Full spell names, default prices for costly components.",
    groups: [
      { title: "Spells", items: [
        "Eleven spells use their full names: Leomund's Tiny Hut, Evard's Black Tentacles, Otiluke's Resilient Sphere and others. Saved characters follow the new names.",
        "Spells with a costly component and no listed price default to spell level x 5 gp."
      ] }
    ]
  },
  {
    v: "0.1.205",
    date: "2026-12-07",
    stage: "Pre-build",
    blurb: "41 spells added, Elder Scrolls species removed.",
    groups: [
      { title: "Spells", items: [
        "41 spells from the caster template added: Hunger of Hadar, the Summon spells, Bigby's Hand, Blade of Disaster, Telepathy and others from the Player's Handbook, Heroes of Faerun and Forge of the Artificer."
      ] },
      { title: "Species", items: [
        "Elder Scrolls species removed: Altmer, Argonian, Bosmer, Breton, Dunmer, Imga, Imperial, Khajiit, Maormer, Nord, Orsimer, Reachmen, Redguard."
      ] }
    ]
  },
  {
    v: "0.1.204",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "Saved fights, roll card keeps the attack roll, one Animations section.",
    groups: [
      { title: "DM mode", items: [
        "Saved fights: save the running fight under a name and load it another day with rounds, HP, conditions and turn intact. Saves button in the fight bar, Saved fights in New fight."
      ] },
      { title: "Sheet", items: [
        "Reduced motion no longer skips straight to damage. The roll waits for Continue after the d20, and the attack roll stays open.",
        "Every animation setting is in Settings > Animations: motion, roll animation, quick roll, hit point bar, death save, level-up, note save, low HP glow and creation effects."
      ] }
    ]
  },
  {
    v: "0.1.203",
    date: "2026-12-03",
    stage: "Pre-build",
    blurb: "Party HP carries between fights, table screen fixes, TV sound, animation switches.",
    groups: [
      { title: "DM mode", items: [
        "Party hit points and temp HP carry from one fight to the next.",
        "The table screen between fights draws full-size portraits instead of crushed slivers.",
        "The table screen plays the same hit sounds as the player sheet, with a switch in Screen options.",
        "Defeat animation is bigger: more beams and sparks, extra rings, a full-screen flash and a longer shake.",
        "Screen options rows wrap instead of clipping. New Hit effects panel: sounds, screen shake, damage numbers."
      ] },
      { title: "Sheet", items: [
        "The roll card Result step shows the attack roll total, also with reduced animations.",
        "Level-up has a Class summary window: description, core facts and every feature by level.",
        "Settings > Play: switches for hit point bar effects, death save animation, level-up celebration and note save animation."
      ] }
    ]
  },
  {
    v: "0.1.202",
    date: "2026-12-03",
    stage: "Pre-build",
    blurb: "Large text fixes, XP apply, table screen outside fights, first-run restore.",
    groups: [
      { title: "Sheet", items: [
        "Large and Extra large text no longer push the status card over the sheet tabs or cut off the HP block.",
        "The bottom bar and sheet tabs shrink their labels at large text instead of clipping Settings and Features."
      ] },
      { title: "DM mode", items: [
        "XP results: Bonus XP and Gold update the totals as you type, and a tap right after typing is no longer lost.",
        "Apply to party adds each character's share to its party card once per fight and shows who levels up.",
        "Screen options and the table screen open from New fight and Party, no fight needed."
      ] },
      { title: "Start", items: [
        "An empty Home offers Restore a backup with a short guide, then lands on Home with your characters."
      ] },
      { title: "Rules", items: [
        "Carnage Blast: initial and blast damage lowered from 4d8 to 3d6. Upcast scaling is unchanged."
      ] }
    ]
  },
  {
    v: "0.1.201",
    date: "2026-12-03",
    stage: "Pre-build",
    blurb: "DM mode: one-tap damage types, edit stats, manual characters.",
    groups: [
      { title: "DM mode", items: [
        "Damage types are always on screen. Type an amount, tap a type, and it is dealt. The amount no longer clears when you change the type.",
        "Damage with no type plays the slashing effect on the table screen.",
        "Screen options > Low health turns off the heartbeat pulse and boss rage.",
        "Edit stats on any creature: max and current HP, AC, initiative, attack and damage bonus. It lasts for that fight; Save as new monster keeps a copy under Bestiary > Mine.",
        "Add character: pick a class and level and HP is filled in (13 Con, average rolls) unless you type it. AC starts at 10. Advanced entry takes ability scores for a better guess. Party cards have an Edit button."
      ] }
    ]
  },
  {
    v: "0.1.200",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "Bestiary: 495 more monsters.",
    groups: [
      { title: "DM mode", items: [
        "The bestiary has 836 stat blocks (495 added from a monster sheet). Search, encounters, the Run pane and rolls work the same for all of them.",
        "Limited-use and recharge abilities show as Recharge 5-6 or 3/Day. Initiative uses the stat block's own bonus."
      ] }
    ]
  },
  {
    v: "0.1.199",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "DM mode: roll popup, rename, player resistances, sections, heartbeat.",
    groups: [
      { title: "DM mode", items: [
        "Every DM roll opens the same roll card the players use: advantage and disadvantage with their sources, natural 20 and 1, damage by type. The roll log is gone.",
        "Rename a creature or player in place in the Run pane.",
        "Damage type and Resistances work for players too. Set resist, vulnerable or immune per type on a Party card ahead of time or in the fight; damage then applies it.",
        "The Run pane is split into Hit points, Damage type, Numbers and Controls sections with icons; the fight bar buttons have icons.",
        "Navigation: the current turn is a link that selects it. Keys: up and down or J and K to step, N next turn, C current turn, D amount box, 1 to 4 control groups.",
        "Bloodied on the table screen is now four steps (50, 35, 20, 10 percent). Each beats an outline and the health bar a little faster and harder."
      ] }
    ]
  },
  {
    v: "0.1.198",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "DM mode: stat block you can roll from, monster effects, resistances.",
    groups: [
      { title: "DM mode", items: [
        "Tap a monster to open its stat block, laid out like the Monster Manual. Ability checks, saves, skills, initiative, attack rolls and damage dice are buttons.",
        "Conditions change a monster's numbers on their own: Prone halves speed and gives disadvantage on attacks, Paralyzed sets speed to 0 and fails Str and Dex saves, and so on. Changed numbers and an effect chip show in the stat block.",
        "Custom effects: AC, attacks, damage, saves, speed, advantage, resistance, vulnerability or immunity, with rounds that count down. Presets for Shield of Faith, Haste, Slow, Bane and Bless.",
        "Damage with a type chosen respects the creature's resistances, vulnerabilities and immunities. Chips are marked R, V and I.",
        "A creature immune to a condition refuses it.",
        "Run controls are grouped: Stat block, Effects, Screen, Tools. Damage type is one button."
      ] }
    ]
  },
  {
    v: "0.1.197",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "DM mode: XP pace, fight results on the table screen, initiative wheel.",
    groups: [
      { title: "DM mode", items: [
        "XP pace: Slow halves and Fast doubles all XP. Set it on fight setup or XP results. The table screen never names it.",
        "End fight puts a results page on the table screen: each hero's health at the start and now, and the XP each gets.",
        "With no fight running the table screen shows the party exploring.",
        "The initiative order on the table screen is a wheel that turns to whoever acts next."
      ] }
    ]
  },
  {
    v: "0.1.196",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "DM mode: bosses in prep, player initiative, bloodied look.",
    groups: [
      { title: "DM mode", items: [
        "Bloodied cards run blood from the top and well up from the bottom. The boss shows it on the health bar only.",
        "Bosses are their own entries in prep, listed apart from the group, with personality chips on the row. Make boss splits one off a stack.",
        "Make boss on a fight row shows its state and the personality chips right below it.",
        "Roll players' initiative: one switch on the fight setup. Start fight and Roll initiative then skip the number sheet.",
        "Half button next to Damage applies half the amount."
      ] }
    ]
  },
  {
    v: "0.1.195",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "TV cards, concentration, death bar.",
    groups: [
      { title: "DM mode", items: [
        "Bloodied boxes get a red outline with blood over the name and bar, for players and enemies.",
        "Crowded conditions collapse into one icon with a count; the auras still stack on the picture.",
        "Damage numbers on player cards appear beside the portrait. The AC shield sits beside the name."
      ] },
      { title: "Character sheet", items: [
        "Applying a Concentration spell asks who concentrates: you or someone else. Several can run at once.",
        "Concentration shows as one blue chip with its effect inside.",
        "Damage rolls the Concentration check on its own card; a miss ends it.",
        "Death save options are small buttons: Adv, Dis, Luck, Heal."
      ] }
    ]
  },
  {
    v: "0.1.194",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "DM mode: hide, undo, quick edit, bigger TV effects.",
    groups: [
      { title: "DM mode", items: [
        "Hide a creature from the TV before the fight starts, in the initiative sheet, on a row, or per pick. Hidden stays off the TV.",
        "Tap anyone in the fight to change health, add temp HP or hide them. The TV follows at once. Undo takes back the last change.",
        "The TV tab is gone. All screen options sit behind one Screen button.",
        "Health bars run green, yellow, red and stay red when low.",
        "Damage effects are large: fire embers, slash marks, piercing jab, bludgeoning wind-up and smack, and more.",
        "Defeat animation with beams, cracks, a burst and an XP popup. Style, length and the XP popup are set in Screen options.",
        "Boss personalities: Calm, Brute, Trickster, Undead, Dragon, Arcane."
      ] }
    ]
  },
  {
    v: "0.1.193",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "DM mode: rebuilt Combat.",
    groups: [
      { title: "DM mode", items: [
        "One setup page: players, creature search with a number stepper, Start fight.",
        "Roll initiative rolls the enemies, then a sheet takes each player's number. Numbers reach the TV as you type.",
        "Fixed fight screen: initiative list, HP steppers (+1, +5, +10, +20, -1), Duplicate, add players or creatures mid-fight.",
        "Player images in Party. TV shows armor class as a shield under the name.",
        "Boss screen: red stage, party and enemies as compact rows."
      ] }
    ]
  },
  {
    v: "0.1.192",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "DM mode: TV screen polish.",
    groups: [
      { title: "DM mode", items: [
        "TV screen has no buttons: Esc leaves, F is full screen, Space is next turn.",
        "Fighting-game look: slanted bars that drain with a trail, floating damage numbers, K.O. banner.",
        "Hits react by damage type. Pick the type in Combat > Run before Damage.",
        "Condition auras and poses on the screen.",
        "Boss mode: toggle Boss on a creature. Big portrait and boss bar; it moves angrier as hit points fall.",
        "Images by group: upload once and every Goblin shares it. Set a group name to share across creatures.",
        "Save encounters with names and load them later, with boss and image settings."
      ] }
    ]
  },
  {
    v: "0.1.191",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "DM mode: Combat workspace.",
    groups: [
      { title: "DM mode", items: [
        "Tabs are Combat, Party and TV. Bestiary, Encounters and XP results are Combat sections.",
        "Combat > Run: switch Enemies and Players, select a creature, apply Damage or Heal, roll its attacks.",
        "Party: Add character for players who do not use the app."
      ] }
    ]
  },
  {
    v: "0.1.190",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "More numbers show when an effect changes them.",
    groups: [
      { title: "Stat markers", items: [
        "Spell save DC, spell attack and hit point maximum turn green or orange with an arrow when a spell, condition or custom bonus changes them.",
        "The arrow opens the sources."
      ] }
    ]
  },
  {
    v: "0.1.189",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "Second Wind heals.",
    groups: [
      { title: "Fixes", items: [
        "Second Wind rolls 1d10 plus Fighter level and adds the HP.",
        "The side rail sits lower on iPad.",
        "The pinned HP bar waits until you have scrolled past the header."
      ] }
    ]
  },
  {
    v: "0.1.188",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "Test characters.",
    groups: [
      { title: "Manage", items: [
        "Manage has a Test characters section with Add Gandork and Add Rylan."
      ] }
    ]
  },
  {
    v: "0.1.187",
    date: "2026-12-02",
    stage: "Pre-build",
    blurb: "Notes are a rich text editor.",
    groups: [
      { title: "Notes", items: [
        "Notes open as a page with a formatting bar: styles, bold, italic, underline, colours, highlight, alignment, lists, checklists, quotes, links.",
        "Older notes convert when opened. Checklists tick in the read view.",
        "The level card reads Your notes equal, then the book length.",
        "Points count readable text only, not formatting."
      ] }
    ]
  },
  {
    v: "0.1.186",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Note levels unlock looks.",
    groups: [
      { title: "Notes", items: [
        "Every letter in a saved note is a point. Points raise your note level, and levels unlock looks for the sheet.",
        "The level card says what a point is and what the next level opens, with a Customize button.",
        "Saving a note sends letters to the level bar, then the bar fills. It takes under a second and is skipped with reduced motion."
      ] },
      { title: "Settings", items: [
        "New Customization section: accent colours, fonts, themes, sheet backgrounds and gilded frames.",
        "28 unlocks across all 22 note levels. Most come early, so the first few notes already open something.",
        "Everything that shipped before stays free, including the plain font, light and dark, and every earlier accent."
      ] }
    ]
  },
  {
    v: "0.1.185",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Show result fix, planner hints.",
    groups: [
      { title: "Fixes", items: [
        "Show result on the roll card scrolls to the result and then becomes Done.",
        "The Total in the quick roll panel lines up with the other columns.",
        "Tour text no longer mentions the graveyard or the sheet style chooser."
      ] },
      { title: "Hints", items: [
        "Four hints for the Build Planner: banner, Plan and Builds, level cards, saved and preset builds."
      ] }
    ]
  },
  {
    v: "0.1.184",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Lucky fix, roll bar, random looks.",
    groups: [
      { title: "Fixes", items: [
        "Lucky on the roll card works again. The chip turns on, you roll two dice, and one Luck Point is spent.",
        "Lucky with disadvantage on a death save now cancels to a normal roll.",
        "The roll card buttons sit in a small rounded bar instead of a black band across the card."
      ] },
      { title: "Changes", items: [
        "Random physical traits also roll eye, hair and skin colour for the species.",
        "Features no longer has the Level and Level up header."
      ] }
    ]
  },
  {
    v: "0.1.183",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Build presets and a build editor.",
    groups: [
      { title: "Build Planner", items: [
        "Builds has a Browse list of preset builds from the rules file. Save copy puts one in Mine.",
        "New build and Edit levels open the planner on a build instead of your character. Save plan writes to the build.",
        "A build you edit keeps levels you have already reached."
      ] }
    ]
  },
  {
    v: "0.1.182",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Builds: save, share and apply a plan.",
    groups: [
      { title: "Build Planner", items: [
        "The planner has a Builds tab. Save your plan as a build, export it as a code or file, import one from a friend.",
        "Apply shows what is new, what replaces your plan, and what is left out because the rules do not allow it. Apply has Undo.",
        "A build for another class cannot be applied. Levels you have already reached are skipped."
      ] }
    ]
  },
  {
    v: "0.1.181",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Build Planner page.",
    groups: [
      { title: "Build Planner", items: [
        "Features has a Build Planner banner. The page lists every level above yours with a chip per choice: green planned, amber open, red not allowed.",
        "Tap a level to plan it on the level-up screens. Your character is not changed. Save plan stores the choices.",
        "Clear step, Clear level and Clear plan, each with Undo.",
        "Levels that need a subclass show Needs subclass until one is planned."
      ] }
    ]
  },
  {
    v: "0.1.180",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Level-up follows a plan when one exists.",
    groups: [
      { title: "Build Planner", items: [
        "A level with planned choices opens a Planned window. View starts from the first step, Continue skips to what is still open, Ignore plan starts fresh.",
        "Planned steps are marked green and Planned. A step you changed reads Changed.",
        "Planned choices the rules no longer allow are dropped and listed.",
        "Spells count as planned only when the level's full number is chosen."
      ] }
    ]
  },
  {
    v: "0.1.179",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Groundwork for the Build Planner. No visible change.",
    groups: [
      { title: "Under the hood", items: [
        "Characters can now carry a plan of future level choices. Nothing in the app shows it yet."
      ] }
    ]
  },
  {
    v: "0.1.178",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Level-up code reorganised. No visible change.",
    groups: [
      { title: "Under the hood", items: [
        "The step that applies a finished level-up now lives in its own module. Results are identical."
      ] }
    ]
  },
  {
    v: "0.1.177",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Death is a real state. Graveyard on Home.",
    groups: [
      { title: "Graveyard", items: [
        "Home shows Living and Dead counts as tabs once someone has died. Dead characters show a skull, RIP before the name and the cause of death in place of the health bar.",
        "A third failed death save marks the character dead and saves it at once. Before, a character could stay in the living list at 0 HP until a certificate was signed.",
        "Revive keeps the death in the character's history. Dead characters can be opened, exported, backed up and deleted, but not edited until revived.",
        "Damage while at 0 HP now ends Stable: the earlier successes are cleared."
      ] }
    ]
  },
  {
    v: "0.1.176",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Names that fit the species.",
    groups: [
      { title: "Character creation", items: [
        "Random name now follows the selected species: 36 naming cultures covering every species, with several name structures each (given and family, clan, patronymic, epithet, house, mononym).",
        "Lineage and ancestry shape the result: Drow, High and Wood elf, Gray dwarf, Infernal, Abyssal and Chthonic tiefling, Genasi element.",
        "Rolling again gives a new name. A name you typed is only replaced after asking."
      ] }
    ]
  },
  {
    v: "0.1.175",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Random age, height, weight. Skill rows and sidebar fixes.",
    groups: [
      { title: "Character", items: [
        "Roll button on Physical traits (creation, sheet, first-open window) fills age, height and weight from the species' own size and age text.",
        "Strength and Constitution nudge height and weight. The same character gives the same first roll.",
        "Roll fills empty fields only. A reroll replaces values that are still the last roll and asks before replacing typed ones."
      ] },
      { title: "Layout", items: [
        "Skill icons and names line up in every row and column.",
        "Laptop and iPad sidebar starts level with the header and scrolls inside itself when short.",
        "Quick tools panel is a soft cream with blue buttons."
      ] }
    ]
  },
  {
    v: "0.1.174",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Spells that add damage to your attacks.",
    groups: [
      { title: "Spells", items: [
        "Conjure Minor Elementals, Elemental Weapon, Zephyr Strike, Absorb Elements, Bestow Curse and Enlarge now add their extra damage as a button on weapon attack rolls once applied.",
        "Crusader's Mantle adds its 1d4 radiant to weapon and unarmed hits automatically.",
        "The extra dice grow with the slot level you applied the spell at."
      ] }
    ]
  },
  {
    v: "0.1.173",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Quick tools: white panel, blue buttons.",
    groups: [
      { title: "Tools", items: [
        "The laptop Quick tools panel is white with blue round buttons.",
        "The last button reads More... with a list icon; it opens the full tool list."
      ] }
    ]
  },
  {
    v: "0.1.172",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Ritual casting follows the prepared rule.",
    groups: [
      { title: "Spells", items: [
        "The Ritual option in the cast window now shows only for spells you have prepared (Wizards: any spell in the spellbook), as the 2024 rules require."
      ] }
    ]
  },
  {
    v: "0.1.171",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Prepared-spell change rules by class.",
    groups: [
      { title: "Spells", items: [
        "The Prepare window shows how your class may change prepared spells: any spell after a Long Rest (Cleric, Druid, Wizard), one spell after a Long Rest (Paladin, Ranger), one spell on level-up (Bard, Sorcerer, Warlock).",
        "A counter shows changes since your last Long Rest or level-up and turns red when over. Nothing is blocked."
      ] }
    ]
  },
  {
    v: "0.1.170",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Hints rewritten to match the app.",
    groups: [
      { title: "Hints", items: [
        "Sheet sections, Quick tools, Active effects, Loadouts, Trackers, Hit points, Turn tracker, Backups, Shop views, Loadout kits, Encumbrance and Spell slots now say what the controls do today.",
        "New hints: Status card, Changed numbers, Death saves, Loadout tabs.",
        "The Shop hint no longer lands on the Sheet layout banner. The duplicate Spell glossary hint is gone."
      ] }
    ]
  },
  {
    v: "0.1.169",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Fixes after the sheet overhaul.",
    groups: [
      { title: "Fixes", items: [
        "Pinned AC and HP row re-measures when the window is resized or rotated.",
        "Jumps and focus stop below the pinned row instead of under it.",
        "Hints for Sheet layout, Abilities and Group spells point at controls that exist.",
        "The drag editor needs a mouse. Touch screens keep the list."
      ] }
    ]
  },
  {
    v: "0.1.168",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Sheet overhaul: two-column page, pinned AC and HP, laptop layout editor, compact buttons.",
    groups: [
      { title: "Sheet", items: [
        "On a laptop the Sheet page fills two balanced columns. Full blocks span both.",
        "The status card pins under the header as AC and HP when it scrolls away, on phone and laptop.",
        "The header no longer repeats HP and AC."
      ] },
      { title: "Layout editor", items: [
        "On a laptop the editor is a page preview with two columns. Drag cards between and within columns, set Full or Half, drop on Hidden to hide.",
        "Arrow keys move the focused card. Presets stay on top.",
        "Phones keep the list. Saved layouts load as before."
      ] },
      { title: "Buttons", items: [
        "Mouse input gets compact buttons: 32 px, small 28 px. Touch keeps 44 and 36."
      ] }
    ]
  },
  {
    v: "0.1.167",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Rules audit: carrying capacity, Powerful Build, Standard Array, casting checks.",
    groups: [
      { title: "Carrying", items: [
        "Capacity follows size: Tiny x7.5, Small and Medium x15, Large x30, Huge x60, Gargantuan x120 times Strength.",
        "Powerful Build counts you as one size larger. Drag, lift and push shows double capacity.",
        "Sling bullets and firearm bullets use their book weights."
      ] },
      { title: "Creation", items: [
        "Standard Array follows the Standard Array by Class table."
      ] },
      { title: "Casting", items: [
        "Cast window notes the class focus, costly and consumed materials.",
        "Warns when you wear armor or a shield you are not trained in.",
        "Warns on a second slot spell in one turn during combat."
      ] }
    ]
  },
  {
    v: "0.1.166",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "One banner on Gear, Spells and Sheet. Skills get icons. Sheet shows everything.",
    groups: [
      { title: "Tabs", items: [
        "Gear, Spells and Sheet open with the same banner: Shop, Spell glossary and Layout editor.",
        "The Sheet tab now shows every block by default, stat web included. Saved layouts stay as they are."
      ] },
      { title: "Skills", items: [
        "Every skill has an icon and a 44 px row.",
        "Sort skills A-Z, by ability or trained first."
      ] }
    ]
  },
  {
    v: "0.1.165",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Death saves are their own animated bar.",
    groups: [
      { title: "Death saves", items: [
        "At 0 HP the HP bar is replaced by a death bar: Fail on the left, the d20 in the middle, Pass on the right.",
        "Tap the die to roll in the bar. Advantage and Disadvantage roll two dice and keep one.",
        "Each fail drops a skull. A natural 1 adds two fails; a natural 20 brings you back at 1 HP.",
        "Three passes stabilize. Feat bonuses and rerolls (Heroic Inspiration, Halfling Lucky) apply to the roll.",
        "The last fail sounds a gong and opens a death certificate with cause of death and last words."
      ] }
    ]
  },
  {
    v: "0.1.164",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Standard actions on Play, with a walk-through.",
    groups: [
      { title: "Play", items: [
        "Dash, Disengage, Dodge, Help, Ready, Utilize, Grapple and Shove open a short walk-through. Using one spends the Action in combat.",
        "Dash adds your Speed for the turn and Dodge gives Dexterity save Advantage; both show as effects with a one-round timer.",
        "Hide, Influence, Search and Study ask for a skill, then open the roll card. The Action is spent when the die lands.",
        "Standard actions are shown on Play by default."
      ] }
    ]
  },
  {
    v: "0.1.163",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Sheet page rebuilt: shorter, same information.",
    groups: [
      { title: "Sheet", items: [
        "Abilities are six tiles with the check and the save, followed by one A to Z list of every skill with its ability. By ability brings back the six cards.",
        "Inspiration, size, hit dice and death saves sit in one strip.",
        "Physical traits, Character details and Allies are one row until you add something; tap Add to open the form. Filled blocks show as before.",
        "The page is about a third shorter on a phone."
      ] }
    ]
  },
  {
    v: "0.1.162",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Stat arrows match the effects menu.",
    groups: [
      { title: "Sheet", items: [
        "The arrow beside a changed stat now uses the same arrow, disc and colours as the Active effects menu (orange for lowered, green for raised). The stray underline on the Speed arrow is gone."
      ] }
    ]
  },
  {
    v: "0.1.161",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Raised and lowered stats show an arrow and their source.",
    groups: [
      { title: "Sheet", items: [
        "A number changed by a temporary effect turns red (lowered) or green (raised) with a small arrow button beside it. Tap the arrow to see each effect, where it came from and the total.",
        "Covers Speed, Initiative, Passive Perception, Armor Class, ability scores, saving throws and skills. Conditions, exhaustion, encumbrance, spell effects, drains and custom bonuses count; permanent class and feat bonuses do not."
      ] }
    ]
  },
  {
    v: "0.1.160",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Effects menu stays open, roll card follows long damage lists, drained scores show.",
    groups: [
      { title: "Effects", items: [
        "Applying a spell effect returns to the Active effects menu with a confirmation toast, so several effects can be added in one visit. Close the menu yourself.",
        "Ability drains show on the score: the score tiles and Classic score boxes read the drained score (red arrow down), not the saved one. Modifiers, saves and rolls already followed the score."
      ] },
      { title: "Roll card", items: [
        "After damage rolls the card scrolls down to the Result step, so a long list of damage sources no longer hides the total.",
        "Done reads Show result while the Result is off screen; the first tap scrolls to it instead of closing. A tap in the instant after Done appears is ignored."
      ] },
      { title: "Sheet", items: [
        "The panel under the sheet tabs now meets the tab line; a 12px gap left the top and side borders unjoined."
      ] }
    ]
  },
  {
    v: "0.1.159",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Tappable numbers show an accent edge.",
    groups: [
      { title: "Sheet", items: [
        "Ability score tiles, the Initiative button, pinned checks and hotbar slots now carry the accent edge that marks a value you can tap."
      ] }
    ]
  },
  {
    v: "0.1.158",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Spells: one Sort and filter button.",
    groups: [
      { title: "Spells", items: [
        "Level, Prepared, Rituals and Group by moved into one Sort and filter button beside the search field, with a count of what is on and a Reset."
      ] }
    ]
  },
  {
    v: "0.1.157",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Spells: detail pane beside the list on wide screens.",
    groups: [
      { title: "Spells", items: [
        "On wide screens a tapped spell reads in a pane beside the list, with Cast and Full text. Tap it again to close. Phones still open the window."
      ] }
    ]
  },
  {
    v: "0.1.156",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Roll card waits for a tap after the d20.",
    groups: [
      { title: "Roll card", items: [
        "After the d20 lands the card holds on it with a Tap to continue prompt and a Continue button. Quick roll still skips the wait.",
        "The second step is now called Bonuses & reactions. It shows how many are available, glows when it opens and pops its choices in. These stay usable after the damage too."
      ] }
    ]
  },
  {
    v: "0.1.155",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "Old sheet-style code removed.",
    groups: [
      { title: "Cleanup", items: [
        "Removed the unused sheet chooser, Advanced-sheet leftovers and other dead code. Nothing visible changes.",
        "A new character with gold and no gear opens the Shop right away."
      ] }
    ]
  },
  {
    v: "0.1.154",
    date: "2026-12-01",
    stage: "Pre-build",
    blurb: "New roll card: steps top to bottom, damage listed by type.",
    groups: [
      { title: "Roll card", items: [
        "Rolls run top to bottom: Attack, Add to this roll, Damage, Result. Finished steps fold into one line; upcoming steps stay visible and dim.",
        "Damage is one row per type (fire, radiant, slashing and so on) with its own icon, colour and burst of particles when it lands. Fire throws flames, lightning throws sparks, cold throws ice, radiant throws light.",
        "Before you roll, the Damage step already lists every type and its dice, including a Divine Smite or Primal Strike you have picked.",
        "Divine Smite, Primal Strike and other damage riders are picked after the attack lands and roll together with the damage, so a critical hit doubles their dice. Pick one after the damage and it joins the row of its type.",
        "Primal Strike asks which type before it is added.",
        "Every die is drawn with its face. A critical hit shows its extra dice marked. Pools over 8 dice fold into one line per die size with a subtotal; Show dice opens them.",
        "Each row has a resistance button: x1, half, x2 or 0. The total follows.",
        "The saving throw, its DC and what a pass does show before you roll the damage.",
        "Savage Attacker now rerolls only the weapon's own dice.",
        "Quick roll (Settings > Play) rolls the attack and the damage in one tap. Reduced motion does the same.",
      ] },
    ],
  },
  {
    v: "0.1.153",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Containers, phone item sheet, estimated weights.",
    groups: [
      { title: "Gear", items: [
        "Bag of Holding, Portable Hole, Handy Haversack and Efficient Quiver open into their own window with a look per item. Put items in, take them out, or take everything out.",
        "Contents do not add to your carried weight. Going over a limit, or putting one extradimensional item in another, asks first and destroys the container; Undo brings it back.",
        "Search finds items inside containers.",
        "The phone item window shows the same details as the laptop pane: type, weight, quantity, rules text, notes and contents.",
        "Every item in the rules now has a weight. Estimates show with a ~ and can be replaced with Set weight.",
      ] },
      { title: "Cleanup", items: [
        "Removed the old Advanced-sheet inventory code that nothing could reach.",
      ] },
    ],
  },
  {
    v: "0.1.152",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Gear and inventory fixes.",
    groups: [
      { title: "Gear", items: [
        "Drop is now Remove. Remove has no confirm; Undo puts the item back in its bag spot, worn slot and hotbar spot.",
        "The item detail pane sits beside the list and follows you down the page. Equip, Attack and Remove are at its top.",
        "Packs fold open in the list. Search finds items inside packs.",
        "Weight breakdown by kind, heaviest stacks, and a No weight filter. Set any item's weight in Edit details.",
        "Zero weights from old imports no longer hide real weights. Wands, staffs, rods and potions use their kind's weight.",
      ] },
      { title: "Fixes", items: [
        "Removing an item no longer leaves a dead hotbar slot.",
        "An item at quantity 0 is taken off and cannot be equipped.",
        "Consumables list no longer includes Ring of Regeneration, Hammer of Thunderbolts, scroll cases or prayer beads.",
        "Thunderbolt and Lightning Bolt items no longer count as ammunition.",
      ] },
    ],
  },
  {
    v: "0.1.151",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Shop landing page, checkout weight preview, property links.",
    groups: [
      { title: "Shop", items: [
        "Shop opens on Discover: shelves, kits (your class first), recommended gear, ammunition for your launchers.",
        "Gear banner reads Tap to open, with the arrow beside the text and a soft pulse.",
        "Checkout shows Your purse, After checkout, then an encumbrance bar with current, added and total weight.",
        "Item properties (Piercing, Ammunition, Heavy armor...) are links that open the shop filtered to them.",
        "Wishlist heart lives on item rows and lists, not in checkout.",
      ] },
    ],
  },
  {
    v: "0.1.150",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Loadouts get their own page.",
    groups: [
      { title: "Loadouts", items: [
        "New Loadouts page under Gear, laid out like the Shop: My Loadouts, Browse, Imported.",
        "Browse lists the shop's premade kits. Open one to see every item as OWNED or NOT OWNED with its cost.",
        "Buy remaining gear puts the chosen missing items in the cart and saves the kit to My Loadouts.",
        "Three-dot menu per loadout: view, equip, rename, update from worn, export, delete.",
        "Equip and delete both ask first. Equip shows what changes.",
        "Export a loadout as a code or file; Import reads either.",
        "New backpack icon for loadouts.",
      ] },
    ],
  },
  {
    v: "0.1.149",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Loadouts can list gear you do not own.",
    groups: [
      { title: "Loadouts", items: [
        "A loadout stores item names, so it can include gear that is not in your bag yet.",
        "Missing items show their shop price. Pick which to buy or select all, then Add to cart.",
        "A partly owned loadout can be equipped; the toast names what is missing.",
        "Loadouts follow your bag: sell an item and it shows as missing again.",
      ] },
      { title: "Gear slots", items: [
        "Equipping into a full slot asks before replacing the item.",
      ] },
    ],
  },
  {
    v: "0.1.148",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Tools merged. Configure edits Quick tools.",
    groups: [
      { title: "Tools", items: [
        "Dice roller holds d20 and Initiative. Hit points holds Death save. Rest holds Short and Long rest.",
        "Configure lists Quick tools first, marked with a check and slot number; the rest are grouped.",
        "Configure > Edit: pick a slot, then swap, move left or right, or remove. Settings opens it in Edit.",
        "Saved Quick lists keep working; merged tools map to their new home.",
      ] },
      { title: "Interface", items: [
        "Quick tools panel on laptop stays blue, with brighter labels and icons.",
        "Recommended badge on the Background list in character creation.",
      ] },
    ],
  },
  {
    v: "0.1.147",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Recommended badge, Configure, white Quick tools.",
    groups: [
      { title: "Interface", items: [
        "Recommended looks the same on feats, subclasses, species and backgrounds: one badge with a medal icon.",
        "All tools is now Configure, with a wrench icon.",
        "On laptop and iPad landscape the Quick tools panel is white, apart from the page tabs.",
        "Skill and save rows are taller; their buttons fill the row.",
      ] },
    ],
  },
  {
    v: "0.1.146",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Learned spells stand out. Spell glossary is a tool.",
    groups: [
      { title: "Spells", items: [
        "Learned spells carry a filled Learned badge and an accent edge in the spell glossary.",
        "Filter > Show: switch Learned spells and Other class spells on or off.",
        "Spell glossary is also in All tools and can be a Quick tool.",
      ] },
      { title: "Testing", items: [
        "tests/a11y.test.mjs checks tap size, control names and text contrast on every main screen at 390, 360 and 1280 wide.",
      ] },
    ],
  },
  {
    v: "0.1.145",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Batch 5 close-out.",
    groups: [
      { title: "Editor", items: [
        "The DM editor's glossary category is now called Glossary rules.",
      ] },
    ],
  },
  {
    v: "0.1.144",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Swipe between sheet tabs on a phone.",
    groups: [
      { title: "Phone", items: [
        "Swipe left or right on the sheet to move between Play, Sheet, Features, Spells and Gear.",
        "Swipes that start at a screen edge, on a scrolling row or field, or under a window are ignored.",
        "Settings > Sheet > Swipe between tabs turns it off.",
      ] },
    ],
  },
  {
    v: "0.1.143",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Rollable numbers look tappable.",
    groups: [
      { title: "Sheet", items: [
        "Skill and save rows, ability modifiers, Initiative, Speed and Passive Perception carry an accent edge; Proficiency, which does nothing, does not.",
      ] },
    ],
  },
  {
    v: "0.1.142",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Rules is now Glossary.",
    groups: [
      { title: "Navigation", items: [
        "The Rules tab, Home card, search results, Back labels and the start-tab setting read Glossary.",
        "The Rules category inside the Glossary keeps its name.",
      ] },
    ],
  },
  {
    v: "0.1.141",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Shorter Play list.",
    groups: [
      { title: "Play", items: [
        "Spells you have not prepared sit behind a Not prepared row at the end of the list; search still finds them.",
      ] },
    ],
  },
  {
    v: "0.1.140",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Larloch's Minor Drain rolls damage and gives temp HP.",
    groups: [
      { title: "Spells", items: [
        "Spell damage is read with any capitalisation (\"Necrotic Damage\"), so homebrew spells roll damage.",
        "Upcasting reads \"damage of the spell increases\".",
        "Spells that grant temp HP from damage dealt add a Gain button to the roll card.",
      ] },
    ],
  },
  {
    v: "0.1.139",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Folder-style sheet tabs and a collapsible Quick tools rail.",
    groups: [
      { title: "Sheet", items: [
        "Play, Sheet, Features, Spells and Gear are folder tabs with icons; the open tab joins a bordered panel.",
      ] },
      { title: "Laptop and iPad", items: [
        "Quick tools in the side rail show two to a row and collapse from their header, so All tools no longer falls off the bottom.",
      ] },
    ],
  },
  {
    v: "0.1.138",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Training boxes open the real weapon and armor lists.",
    groups: [
      { title: "Proficiencies", items: [
        "Simple and Martial open the Weapons list filtered to that group.",
        "Light, Medium, Heavy and Shields open the Items list filtered to that armor group.",
        "Items has a new Armor filter (Light, Medium, Heavy, Shield).",
      ] },
      { title: "Fixes", items: [
        "Homebrew features with no name show as Subclass (no name) in the Rules list instead of a blank row.",
      ] },
    ],
  },
  {
    v: "0.1.137",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Manage is a register with Edit, PDF, Backup and Delete per character.",
    groups: [
      { title: "Manage", items: [
        "One row per character: Edit, PDF, Backup and Delete without opening the sheet. Delete still asks for the name and keeps 30 days.",
        "Living and Dead tabs with counts. Dead appears after the first death, with a skull, RIP before the name, the cause of death and Revive.",
        "Backup all, Restore backup, Recently deleted and the DM editor sit under the list.",
        "The card carousel and the separate Graveyard screen are gone.",
      ] },
    ],
  },
  {
    v: "0.1.136",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Proficiencies, tools and languages open their rules entry.",
    groups: [
      { title: "Proficiencies", items: [
        "Armor and weapon training boxes open the matching rules entry.",
        "Tools and languages are chips with an icon. Tap one to open its entry, or a search for it when the rules have none.",
        "Back from that entry returns to the character in one step.",
        "Edit lists shows the text fields for tools and languages.",
      ] },
      { title: "Fixes", items: [
        "The Rules list no longer fails on homebrew subclass features without a name.",
      ] },
    ],
  },
  {
    v: "0.1.135",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Cantrips use the same row as weapons.",
    groups: [
      { title: "Weapons and cantrips", items: [
        "Classic Weapons and damage lists cantrips in the weapon row layout: icon, name, category, numbers, hotbar star and a Cast button.",
        "A cantrip row shows its spell attack bonus or save DC, damage and range.",
        "Damage types read the same on every row.",
      ] },
    ],
  },
  {
    v: "0.1.134",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Clearer spell slots, area and cost tags, and readable prepared lists.",
    groups: [
      { title: "Spells", items: [
        "The slot panel button reads Adjust / Done instead of Details.",
        "The Always prepared key sits above the spell list.",
        "Spell rows show an area tag (Cube 5 ft) and the material gold cost, marked used when the spell consumes it. The spell browser shows the same cost.",
        "Prepared lists are labelled, and a list preview shows every spell A to Z with its level: green check when it is in your spells, red X when it is not.",
      ] },
    ],
  },
  {
    v: "0.1.133",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Creation has a Choose button that stays in reach, and combat asks before it starts.",
    groups: [
      { title: "Character creation", items: [
        "With a class, species or background open, the bottom button reads Choose and the name. After choosing it goes back to Continue.",
      ] },
      { title: "Combat", items: [
        "Start combat asks first, like End combat does.",
      ] },
    ],
  },
  {
    v: "0.1.132",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Casting opens a window with the rules, then walks you through the rolls.",
    groups: [
      { title: "Casting", items: [
        "Every Cast (Play, Spells, hotbar, rituals) opens a window with the spell's rules text, its slot choices and what it will ask you to roll.",
        "Cancel leaves the slot, the action and concentration untouched. They are spent when you roll the first die, or at once for a spell with no dice.",
        "Attack spells open on Roll attack, then damage. Save spells show the DC and the damage, then Fails the save and Passes the save (half or none).",
        "Characters whose class casts nothing (Magic Initiate, species spells) now get a spell DC and attack bonus from the ability picked for the feat, else their best of Int, Wis, Cha.",
      ] },
    ],
  },
  {
    v: "0.1.131",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Long rest redesigned: rations table, results list, visual mastery swap.",
    groups: [
      { title: "Long rest", items: [
        "Review is a table: rations in your bag, rations the rest consumes (red), and the total after (green above 0, yellow at 0, red and greyed when short).",
        "When you are short, the screen says you do not have enough rations and Long rest stays off.",
        "After a long rest a list shows everything you got back, plus any choices you made.",
        "Weapon mastery swap is now cards: pick the mastery to drop, pick its replacement, see the swap before you confirm.",
        "Rations per long rest moved to Settings > Experimental features (0 to 4, default 1).",
      ] },
      { title: "Rations", items: [
        "Rations have a food icon in the bag, loadouts, Trackers and the long rest screen.",
      ] },
    ],
  },
  {
    v: "0.1.130",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Dice roller and Play menu fixes. Humans start with Heroic Inspiration.",
    groups: [
      { title: "Fixes", items: [
        "The box around the d20 in the dice roller is gone.",
        "A critical hit or miss no longer leaves a flash or sparkle on the next roll.",
        "The Play sort menu fits above the bottom bar and scrolls on phones.",
        "Characters whose species or feat grants Heroic Inspiration on a long rest (Human, Imperial) start with it.",
      ] },
    ],
  },
  {
    v: "0.1.129",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Long rest review, then options. Hit Dice rule fixed.",
    groups: [
      { title: "Long rest", items: [
        "Step 1 is a review: rations in your pack, rations the rest needs, rations left, whether supplies are enough, and a before and after for everything the rest changes.",
        "Step 2 lists the choices: subclass spell list, weapon mastery, prepared spells, and any other 'when you finish a Long Rest' option from your species, class, subclass and feats.",
        "A long rest now returns half your Hit Dice (at least one), as in the 2024 rules. It returned all of them before.",
        "Heroic Inspiration from a species or feat that grants it on a long rest (Human, Imperial) is gained automatically.",
      ] },
    ],
  },
  {
    v: "0.1.128",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Effect chips by name, effect tables, combat summary.",
    groups: [
      { title: "Effects", items: [
        "Chips on the status card show the name only, with an icon. A crowded bar keeps just the icons. Dying sits with the other conditions.",
        "An effect opens as a table: orange down arrow for penalties, green up arrow for bonuses, a dash for notes. Tap a row to read what the term means. Full rules text and a Read more row cover what the table cannot show.",
      ] },
      { title: "Combat", items: [
        "Start combat turns into a red End combat button. Next turn and Back sit beside it.",
        "Ending a combat shows a summary: rounds, damage dealt and taken, healing, d20 rolls and average, attacks, biggest hit, natural 20s and 1s, spells cast.",
      ] },
    ],
  },
  {
    v: "0.1.127",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Combat: Back turn, confirmed End, effect timers.",
    groups: [
      { title: "Combat", items: [
        "Play Mode has Back and End combat next to Next turn. End combat asks first.",
        "Action, Bonus Action and Reaction are only spent during combat.",
        "Effects that last rounds (Bless, Shield, Rage, Innate Sorcery) count down each turn. The remaining rounds show on the chip and in a timer list under the turn bar. An effect that runs out is announced, not removed.",
      ] },
    ],
  },
  {
    v: "0.1.126",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Active effects open a detail view; removing asks first.",
    groups: [
      { title: "Active effects", items: [
        "Effect chips (conditions, exhaustion, active abilities, concentration, spell effects, drains) no longer have an X. Tap one to see what it does on your sheet and what you track yourself.",
        "Remove is in the detail view and asks first, naming the effect. Closing the view never removes anything.",
      ] },
    ],
  },
  {
    v: "0.1.125",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Vitals shown once, XP preview, level-up celebration.",
    groups: [
      { title: "Sheet", items: [
        "The top bar no longer repeats HP, AC, Speed, Initiative and Proficiency. They live in the status card only. On laptop and iPad, HP and AC appear in the top bar while the status card is scrolled out of view.",
        "The status card has AC beside the level, then the HP bar, and a small XP bar under the level.",
      ] },
      { title: "Level up", items: [
        "Add XP shows a preview on the bar: the current progress, the gain striped after it, and the amount over the bar. Nothing changes until you tap Add.",
        "A gain that reaches the next level shows the new level on the preview. Adding it plays a short fanfare with confetti and a Level banner (a quiet banner only when reduced motion is on).",
      ] },
    ],
  },
  {
    v: "0.1.124",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Navigation: Back goes one step at a time, Home button.",
    groups: [
      { title: "Navigation", items: [
        "Back now goes one step at a time: an open window closes first, then a detail inside the page (spell in the Spell glossary, rule in Rules, note in Notes), then the page. Before, Back from a spell detail left the whole glossary.",
        "The portrait button is now a Home button. It jumps to your character from any page; Back still goes to the previous page.",
        "Top bar order is Search, Hint, Home. The Back label no longer wraps and the stat pills fit at iPad width.",
      ] },
    ],
  },
  {
    v: "0.1.123",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Hint highlight cleanup, Sheet empty box.",
    groups: [
      { title: "Fixes", items: [
        "A hint's highlight no longer stays behind after you open another screen or tab. It is cleared as soon as its target is gone or belongs to another screen.",
        "Sheet: the Stat web card no longer sticks inside the two-column layout, which could draw an empty box on iPad Safari.",
        "Features: Age, Size, Speed and Creature Type lines in older species entries are no longer listed as abilities. They are shown as species facts again, word for word.",
        "Features: a feature gained at a level-up now shows New until you open it once, even after you level up again. Opening it clears the badge. Species traits that start above level 1 get the badge too.",
        "New sword icon (a real blade, guard and grip; the old one read as a pencil) and a new Loadouts icon (shield with a sword).",
        "iPad: the death-save circles no longer run past their box; the label wraps above them when the box is narrow.",
        "iPad: the character name keeps room in the top bar. The search box shrinks first and hides its Ctrl K tag on touch screens.",
      ] },
    ],
  },
  {
    v: "0.1.122",
    date: "2026-11-30",
    stage: "Pre-build",
    blurb: "Weekend bug-report pass: encumbrance, Features pane, the roll die, hints.",
    groups: [
      { title: "Fixes", items: [
        "Encumbrance's Apply button actually applies the penalty now. It had no action wired to it, so tapping it did nothing.",
        "The Features detail pane no longer slides under the header when you scroll on laptop width; it now sticks just below it and scrolls on its own if it runs long.",
        "The d20 in the roll animation no longer shows a stray square box around it mid-roll. The glow was applied to the rotating die face itself, which some browsers render as a visible box during the 3D tumble; it now sits on the die's outer frame instead.",
        "Hints could silently stop appearing for an entire session if the storage notice on Home was closed with X instead of \"I understand\". Hints no longer wait on that.",
      ] },
    ],
  },
  {
    v: "0.1.121",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Spell glossary fixes.",
    groups: [
      { title: "Fixes", items: [
        "The Shop hint no longer points at the Spell glossary. The glossary has its own hint.",
        "The spell glossary list uses the full page instead of a short scroll box with an empty bar below.",
      ] },
    ],
  },
  {
    v: "0.1.120",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Hints replace the first-run tours.",
    groups: [
      { title: "Hints", items: [
        "Hints replace the Home, sheet and DM tours. Each one pops in with an animation.",
        "A hint follows you: scroll its target away and after 3 seconds it hops to the next unseen hint on screen.",
        "Got it moves to the next hint after a short pause, so hints form a trail.",
        "The cap button always shows a hint for the screen, including ones you have seen. Tap again for the next.",
        "DM screens have hints for tabs, the screen view and initiative.",
        "Silver accent unlocks after seeing 10 hints.",
      ] },
    ],
  },
  {
    v: "0.1.119",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Spell glossary page, new level emblems, compact spell slots, material costs and compare.",
    groups: [
      { title: "Spell glossary", items: ["Spells open as a full page like the Shop, from the banner on the Spells tab.", "Tap a spell to read it, then learn it or bookmark it. There is no one-tap add any more.", "Mark up to three spells and compare them side by side."] },
      { title: "Emblems", items: ["Spell levels use a polygon with level plus two sides, the Roman numeral inside, and the school's colour and lettering. Cantrips are a dashed ring."] },
      { title: "Spell slots", items: ["Slots are one row of level chips. Tap a chip to spend a slot, with Undo.", "Details expands to a gem per slot."] },
      { title: "Casting", items: ["Spells with a consumed material that has a gold price ask first, then charge the gold or let you say you have it.", "A Recent row on the Spells tab recasts your last spells.", "Concentration, ritual and prepared show as chips on every spell row."] }
    ]
  },
  {
    v: "0.1.118",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Spell overhaul, part two: scribing, premade lists, ritual casting and grouping.",
    groups: [
      { title: "Wizard", items: ["Scribe copies a spell into your spellbook from a named scroll in your bag or from another book. It shows the cost (50 gp per level) and time (2 hours per level) first, and a scroll is used up.", "Ritual casts a ritual spell from your spellbook without preparing it or using a slot."] },
      { title: "Spell browser", items: ["A Lists shelf has themed spell lists for each caster class. Preview shows what is added, owned or skipped."] },
      { title: "Your spell list", items: ["Group by level, school or prepared.", "A Rituals filter shows only ritual spells."] }
    ]
  },
  {
    v: "0.1.117",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Spell follow-ups: editable role tags, loadouts that survive removed spells, spell hints, and a cap icon for help.",
    groups: [
      { title: "Spells", items: ["The DM editor has a Role tags field on every spell. Blank means the tags are read from the text.", "A loadout keeps spells you removed and marks them Removed. Applying it skips them and says how many."] },
      { title: "Help", items: ["The help button and the first-run note use the cap icon from the hints.", "New hints for spell icons, Prepare, Edit list, the browser filter, levels, Wanted and area diagrams."] }
    ]
  },
  {
    v: "0.1.116",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Spell overhaul, part one: school icons, area diagrams, a real spell browser, a prepare menu and spell loadouts.",
    groups: [
      { title: "Spell icons", items: ["Every spell has an icon: a Roman numeral for its level, a ring for cantrips.", "The school sets the colour and the lettering."] },
      { title: "Area diagrams", items: ["Areas in spell text are underlined. Tap one to see it on a 5-foot grid.", "Switch the grid between square and hex. Sphere, cone, line, cube, cylinder and emanation are drawn."] },
      { title: "Spell browser", items: ["Filter and sort by school, role, area shape, damage type, saving throw, casting time, concentration and ritual.", "Star spells to keep them on a Wanted shelf.", "Damage and healing by slot level (or character level for cantrips) show in each spell."] },
      { title: "Your spell list", items: ["Prepare opens a menu with a count against your limit, All and None, search and level filters.", "Save prepared sets as loadouts and apply them after a preview.", "Edit list shows the remove buttons. They are hidden otherwise."] }
    ]
  },
  {
    v: "0.1.115",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Search and jump replaces the edit button.",
    groups: [
      { title: "Search", items: [
        "The sheet header has a search in place of the pencil. Find any tab, tool, skill, feature, spell or item, then Enter opens the top result. Ctrl K opens it on a laptop.",
        "Edit character is a tool: search for it or find it under All tools.",
        "The Search sheet bar is gone from the Sheet page."
      ] }
    ]
  },
  {
    v: "0.1.114",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Sheet page is its own page.",
    groups: [
      { title: "Sheet", items: [
        "Abilities and skills: six compact cards, each with the score, its saving throw and the skills under it. Proficient only filters them.",
        "New Physical traits block: age, height, weight, eyes, hair and skin. Added to character creation. Existing characters are asked once.",
        "New Allies and organizations notes block.",
        "Favorites (the old Hotbar) moves to the Sheet page. Play shows it only when the block is hidden.",
        "The default layout is Character sheet: only what other tabs do not show. Weapons, spellcasting, trackers, equipped, coins and feats are off by default. Everything turns them all on."
      ] }
    ]
  },
  {
    v: "0.1.113",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Stat web and more Sheet blocks.",
    groups: [
      { title: "Sheet", items: [
        "New Stat web block: the ability radar with six tap-to-roll score tiles and Initiative.",
        "New Saves and skills block: searchable list with proficiency, filters and roll buttons.",
        "New blocks: Equipped (armor class, attunement, weight, worn gear), Coins and Feats.",
        "Character details and Proficiencies now show on the Sheet page by default; they leave the Features page while shown.",
        "New Stat web preset. Ability cards keep their old look."
      ] }
    ]
  },
  {
    v: "0.1.112",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Sheet page layout presets.",
    groups: [
      { title: "Sheet", items: [
        "The Sheet page is built from blocks you can reorder and hide: Identity, Status, Abilities, Weapons, Spellcasting, Senses, Trackers, Proficiencies and Character details.",
        "Edit layout offers four presets: Printed sheet, Numbers, Caster and Combat.",
        "The layout is saved on this device and applies to every character. Reset restores the preset. One block always stays shown.",
        "Proficiencies and details move off the Features page when you show them on Sheet."
      ] }
    ]
  },
  {
    v: "0.1.111",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Fix: sideways page after Start combat.",
    groups: [
      { title: "Fixes", items: [
        "Play: Start combat no longer pushes the page wider than the phone screen.",
        "Turn tracker wraps onto two lines; search and Sort stay on one row."
      ] }
    ]
  },
  {
    v: "0.1.110",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Features page rebuilt.",
    groups: [
      { title: "Features", items: [
        "Shelves: All, Class, Subclass, Species, Feats and Saved, with counts.",
        "One sort button: group by source or level, sort by level, name or uses left, show only action types or limited use, show upcoming.",
        "Each row shows its source, level, use type and uses left. New features from your last level-up are tagged.",
        "Star a feature to bookmark it. Bookmarks are saved per character.",
        "On laptops a detail pane sits beside the list with Bookmark and Add to hotbar.",
        "Level track is folded under the list. Both sheet styles use the same page."
      ] }
    ]
  },
  {
    v: "0.1.109",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "All tools, hint icon, blue default.",
    groups: [
      { title: "Tools", items: [
        "Quick tools menu has an All tools entry that opens every tool in one window.",
        "All tools links to Edit Quick tools, no Settings trip needed."
      ] },
      { title: "Hints", items: [
        "Every hint shows the graduation cap icon with Hint: and its name beside it."
      ] },
      { title: "Look", items: [
        "Blue is the default accent. A colour you picked stays.",
        "Fixed the shop checkout bar staying red on other accents."
      ] }
    ]
  },
  {
    v: "0.1.108",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "The shop update: an online-style shop, kits, encumbrance and a tidier Gear page.",
    groups: [
      { title: "Shop", items: ["Tap an item for its page: price, weight, shelf, what you own, attunement slots used, and what the weight does to your load.", "Cart with quantities, Save for later and a running total. A bar shows count, total and what is left, and leads to Checkout.", "Checkout takes the coins, adds everything to your bag and flags attunement items and a heavier encumbrance tier. Undo is on the toast.", "Wish lists: up to 8 named lists per character, sorted by name, price or weight, with Add all to cart.", "Search forgives typos. One sort button holds sorting, the Affordable, Wishlist, Light and In cart filters, and the Proficient switch (was Trained).", "Browse, Cart and Lists have icons. The shop icon is now a bag.", "New Loadouts shelf: six ready-made kits at the full price of everything inside."] },
      { title: "Encumbrance", items: ["The weight bar shows Light, Encumbered, Heavily encumbered and Over capacity, with marks at 5x and 10x Strength.", "Apply switches the penalties on for that character: speed down, and disadvantage when heavily encumbered. Off by default."] },
      { title: "Gear", items: ["Equipped is smaller and sits beside the item list on wide screens, with details, coins and armor class under it.", "Coins use the shop's purse look. Tap it to add or spend.", "Hints cover the shop, cart, lists, coins and encumbrance."] }
    ]
  },
  {
    v: "0.1.107",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Gear layout fix and Home tidy-up.",
    groups: [
      { title: "Gear", items: ["On wide screens the item list sits in the left column under Equipped, and the item details, coins and armor class sit in the right column, so no empty gap."] },
      { title: "Home", items: ["Rulesets has a sliders icon and reads Content allowed with the active ruleset.", "Settings moved from the header to a card beside Rulesets."] }
    ]
  },
  {
    v: "0.1.106",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "One coin panel, Back fix, compact gear.",
    groups: [
      { title: "Wallet", items: ["One panel for adding and spending: a row per coin with its symbol, abbreviation and name, a change field with minus and plus, and a step size.", "Net shows green with + when you gain and red with - when you spend. A coin that would go below zero is covered from your other coins.", "Coin symbols and names on the Gear page are clearer and further apart."] },
      { title: "Navigation", items: ["Back from Gear, Spells or Features returns to the Character page. Main menu is only one Back from the Character page."] },
      { title: "Gear", items: ["On laptops the item list runs in two columns, so there is less scrolling."] }
    ]
  },
  {
    v: "0.1.105",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Delete confirms and a faster wallet.",
    groups: [
      { title: "Confirms", items: ["Removing an item, pack, custom bonus, counter, saved background or debug changes now asks first, with the consequence named.", "Clearing roll history asks once there is more than a few rolls."] },
      { title: "Wallet", items: ["Tap any coin or Add or spend to open one quick panel: Add or Spend, amount, coin type, +1 / +5 / +10 / +50 / +100 chips, and a before and after line.", "Spending makes change automatically and blocks when you are short.", "Combine coins merges everything into the fewest coins.", "Total in gold on the panel header, Undo on every change."] }
    ]
  },
  {
    v: "0.1.104",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Pack contents.",
    groups: [
      { title: "Gear", items: [
        "Packs open. Explorer's, Burglar's, Dungeoneer's, Entertainer's, Priest's and Scholar's packs list what is inside, with weights.",
        "Take 1 or Take out moves an item from the pack to the bag. Take all out empties the pack.",
        "Put in pack moves plain bag items inside. Worn, attuned and weapon items stay out.",
        "Pack weight follows its contents."
      ] }
    ]
  },
  {
    v: "0.1.103",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Gear redesign, loadouts menu, slower heartbeat.",
    groups: [
      { title: "Gear", items: [
        "Gear summary: armor class, attunement, item count and weight bar in one panel.",
        "Worn gear as a slot grid. Tap a slot to pick from your bag, with the armor class change shown.",
        "Loadouts moved to one button. It lists your saved sets, each with its armor class, and saves the current gear.",
        "Bag search and filters: All, Equipped, Consumables, Attunement, 10 lb and up.",
        "Type groups show their weight. Quantity has plus and minus buttons."
      ] },
      { title: "Hit point bar", items: [
        "Heartbeat is slower and each beat is larger: a long first beat, a softer second, then a pause.",
        "Screen edge glow swells and fades with each beat."
      ] }
    ]
  },
  {
    v: "0.1.102",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "One character sheet.",
    groups: [
      { title: "Sheet", items: [
        "The Advanced sheet and the style switch are gone. Every character uses the one sheet with five sections: Play, Sheet, Spells, Gear, Features.",
        "The Tools section is gone. Tools stay in the round button in the bottom bar.",
        "Features now shows the level 1 to 20 progression.",
        "The sheet chooser after creating a character is gone."
      ] }
    ]
  },
  {
    v: "0.1.101",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Hit point bar color fix, red screen edges at low health.",
    groups: [
      { title: "Hit point bar", items: [
        "Fixed the bar turning green, purple and blue at very low HP. It now stays red.",
        "At half HP or less the screen edges glow red. The glow grows as health falls and beats with the heartbeat."
      ] }
    ]
  },
  {
    v: "0.1.100",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Debug mode.",
    groups: [
      { title: "Settings", items: [
        "Experimental features > Debug mode. Turning it on shows a warning and downloads a full backup first.",
        "Edit character gets Debug fields for AC, speed, initiative, hit point max, Passive Perception, spell save DC and spell attack. Type the number you want.",
        "Each override is a removable Debug bonus in the bonus list. Clear debug changes removes them all."
      ] }
    ]
  },
  {
    v: "0.1.99",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Read random picks before keeping them. A tenser hit point bar.",
    groups: [
      { title: "Random picks", items: [
        "Read button on the random result card in character creation.",
        "Read buttons on random subclass, spell, cantrip, feat and option picks at level-up."
      ] },
      { title: "Hit point bar", items: [
        "Slanted cuts removed. Quarter marks instead, with the half mark as the bloodied line.",
        "Fill moves through green, yellow, amber, orange, red and crimson as health drops.",
        "Bloodied tag at half HP or less. Down tag at 0.",
        "Below half HP the edge glows red and the glow grows as health falls.",
        "A heartbeat starts below half HP and gets faster and harder. At 1 HP it is at its worst."
      ] }
    ]
  },
  {
    v: "0.1.98",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Base game ruleset, Rulesets on Home.",
    groups: [
      { title: "Rulesets", items: [
        "New built-in ruleset: Base game (SRD 5.2). Only the free SRD classes, species, backgrounds, feats and spells.",
        "New devices start on the base game. Devices with characters keep the group rules.",
        "The group rules stay selectable as the second built-in ruleset.",
        "Rulesets moved to a card on Home. Removed from the Characters page."
      ] }
    ]
  },
  {
    v: "0.1.97",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Hints stay on their element, Play Mode resources, random picks you can undo.",
    groups: [
      {
        title: "Hints",
        items: [
          "A hint follows its element while you scroll and hides when it leaves the screen.",
          "Pause after Got it is now 10 seconds.",
          "Turn off hints shows an Undo.",
          "New hints for Notes (Note level, Sort notes) and Rules (Rule categories)."
        ]
      },
      {
        title: "Play Mode",
        items: [
          "The side column is now Resources: hit dice, Heroic Inspiration, trackers and spell slots, with the rest buttons under them.",
          "Hotbar has its label back, with Add and Edit under it.",
          "Start combat has a play icon, a bigger target, and turns the tracker on if it was off. End combat offers Undo.",
          "Unarmed Strike with a fixed damage shows Deal damage instead of Roll damage.",
          "Feats that grant a Fighting Style (Fighting Initiate) now apply the style you picked, so Unarmed Fighting changes your Unarmed Strike."
        ]
      },
      {
        title: "Creation and level-up",
        items: [
          "Continue on an unfinished step scrolls to the open choice that says Choose.",
          "Random species, class and background show a result card under the search bar with Undo, Reroll and Keep.",
          "Randomize on a level-up or class-choice step hides the list and shows the picks with Undo, Reroll and Continue."
        ]
      }
    ]
  },
  {
    v: "0.1.96",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Play Mode rework and more hints.",
    groups: [
      {
        title: "Play Mode",
        items: [
          "Phone: one list at a time. Action, Bonus, Reaction, Spells and More, each with its own count. Spells group by level with slots on top; More holds trackers and rests.",
          "Sort menu: Type, Level, Uses left, A to Z. Hotbar items stay on top and show a star. The Show list moved inside it.",
          "Lighter rows: only attacks, spells and items show a description line.",
          "Phone: Start combat, Search and Sort share one row, and the hotbar sits in one compact strip. Laptop: slimmer hotbar.",
          "The Turn tracker: On button is gone; switch it off in Settings."
        ]
      },
      {
        title: "Hints",
        items: [
          "New hints: Sheet sections, Hit points, Sort and show, One list at a time, Details, Turn tracker, Spell slots, Rests, Shop, Backups (Home).",
          "Hints now also appear on Home.",
          "After a tour ends, hints wait 15 seconds or until you open another tab or subtab."
        ]
      }
    ]
  },
  {
    v: "0.1.95",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Spells that change your sheet.",
    groups: [
      {
        title: "Spell effects",
        items: [
          "13 spells now carry real effects: Longstrider, Shield of Faith, Shield, Mage Armor, Barkskin, Aid, Bless, Pass without Trace, Divine Favor, Hunter's Mark, Hex, Stoneskin, Darkvision.",
          "Apply from Effects > Spells, or right after casting a spell with no roll. Aid asks which slot level.",
          "Applied spells show as chips and in Effects, each with End. Concentration spells end when concentration does.",
          "Barkskin sets AC to at least 17."
        ]
      }
    ]
  },
  {
    v: "0.1.94",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "One-time hints and device-specific tour wording.",
    groups: [
      {
        title: "Hints",
        items: [
          "One-time bubbles over the parts that are new to a sheet: Quick tools, Active effects, Hotbar, Trackers, Tools. Each shows once, after the tour, one at a time.",
          "Got it dismisses one. Turn off hints stops them all.",
          "Settings > App and help: Hints switch and Show hints again."
        ]
      },
      {
        title: "Tour",
        items: [
          "Sheet tour has an Active effects step.",
          "The Quick tools step reads differently on a laptop (sidebar) and a phone (round button)."
        ]
      }
    ]
  },
  {
    v: "0.1.93",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Subclass picker, informed HP roll, Quick tools.",
    groups: [
      {
        title: "Level up",
        items: [
          "Subclass list and page: Ability score needed (green, gold or red against your score) first, Features at level last.",
          "Rolling hit points asks first and shows the range and the average. The roll is final once confirmed."
        ]
      },
      {
        title: "Navigation",
        items: [
          "The Quick button is now Quick tools, in the bar, the menu, Settings and the tour."
        ]
      }
    ]
  },
  {
    v: "0.1.92",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Status card fits wide screens.",
    groups: [
      {
        title: "Status card",
        items: [
          "Laptop and wide iPad: HP row and quick stats sit side by side, so the card is about 40% shorter.",
          "iPad portrait: one column with the HP bar kept from stretching.",
          "The layout follows the space the card has, not the screen width."
        ]
      }
    ]
  },
  {
    v: "0.1.91",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Compact status card.",
    groups: [
      {
        title: "Status card",
        items: [
          "Level, HP, AC, quick stats and effects now share one card, about half the height on a phone.",
          "XP and the Effects button sit on one line. Active effects scroll sideways in one row.",
          "Quick stats are a single band along the bottom of the card. Labels are shorter.",
          "The card follows the accent colour. Quick menu Conditions is now Effects."
        ]
      }
    ]
  },
  {
    v: "0.1.90",
    date: "2026-11-27",
    stage: "Pre-build",
    blurb: "Active effects menu, smite prompts, one accent colour, cleaner Settings.",
    groups: [
      {
        title: "Active effects",
        items: [
          "The Conditions menu is now Active effects, with search and tabs: Conditions, Spells, Drains, Custom.",
          "Spells tab: Aid, Shield of Faith, Shield and Longstrider apply in one tap and End in one tap. Aid raises max and current HP.",
          "Drains tab: lower an ability score (roll 1d4 or 1d6). Modifiers, saves, skills, attacks, spell DC and HP follow it.",
          "Active effects show as chips under the header."
        ]
      },
      {
        title: "Rolls",
        items: [
          "Smite spells and Divine Smite are offered after a melee weapon damage roll, one chip per slot level. Slots are spent when you pick one.",
          "Paladins get the free Divine Smite once per long rest."
        ]
      },
      {
        title: "Help and look",
        items: [
          "The ? menu now asks before starting a tour, then takes you to the right screen.",
          "Accent colour now changes the header, cards, level seal and Home card, not just buttons.",
          "Settings regrouped into 8 sections, only Appearance open at first. Accessibility joined Appearance. Per-section reset buttons removed, Reset settings stays."
        ]
      }
    ]
  },
  {
    v: "0.1.89",
    date: "2026-11-26",
    stage: "Pre-build",
    blurb: "Quick options listed on the laptop sidebar. New app icon.",
    groups: [
      {
        title: "Changed",
        items: [
          "Laptop: the Quick options (Dice, Conditions, Calculator, Rest, Initiative) are listed in the sidebar, one click each. Phones and tablets keep the Quick button.",
          "App icon is now the die symbol used in the app header. Installed copies pick it up after an update; an already-installed home-screen icon may need a reinstall to change."
        ]
      }
    ]
  },
  {
    v: "0.1.88",
    date: "2026-11-26",
    stage: "Pre-build",
    blurb: "Roll card shows every die. Classic sheet gets a Play tab.",
    groups: [
      {
        title: "New",
        items: [
          "Classic sheet: a Play tab with one-tap abilities, attacks and spells, the same list as the Advanced sheet.",
          "Roll card: every damage die is drawn with its size and face, crit dice marked, dropped dice struck through. Extras you add (Sneak Attack, Smite) show their dice too.",
          "Roll card: the extras you can add to a roll sit under an Add to this roll label."
        ]
      }
    ]
  },
  {
    v: "0.1.87",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Dead characters leave Continue, death asks first, the tour waits.",
    groups: [
      {
        title: "Fixed",
        items: [
          "A character who died no longer shows under Continue on Home. With no living character, Home offers a new one and Manage still opens the Graveyard.",
          "A third failed death save or massive damage asks before the character is marked dead. Not dead takes the last failure back.",
          "The sheet tour waits for a quiet screen: no open window or page over it, and its first target in view."
        ]
      }
    ]
  },
  {
    v: "0.1.86",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Storage risk tag readable in the light theme.",
    groups: [
      {
        title: "Fixed",
        items: [
          "The storage risk tag in Settings and the storage notice was too faint in the light theme."
        ]
      }
    ]
  },
  {
    v: "0.1.85",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Monk Unarmed Strike uses Dexterity. Focus Point damage rolls.",
    groups: [
      {
        title: "Fixed",
        items: [
          "Monk Unarmed Strikes and Monk weapons use Dexterity when it is higher, with no armor and no shield.",
          "The Martial Arts die (d6, d8 at 5, d10 at 11, d12 at 17) shows on the Unarmed Strike."
        ]
      },
      {
        title: "Added",
        items: [
          "Monk and Warrior of the Street Focus Point rolls: Deflect Redirect, Energy Blast, Guard Breaker. Each spends a point.",
          "Combo shows as an optional bonus on the Unarmed Strike attack roll."
        ]
      }
    ]
  },
  {
    v: "0.1.84",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Close buttons visible in the light theme. First-run notices close.",
    groups: [
      {
        title: "Fixed",
        items: [
          "The X on pop-ups was invisible in the light theme.",
          "The install and storage notices closed with X, then reopened at once. They now stay closed until the next launch.",
          "Full backup file names list the character names, for example character-runner-Gandork-the-Green-Tark-2026-11-25.json."
        ]
      }
    ]
  },
  {
    v: "0.1.83",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Custom Quick menu, six new tools, Sneak Attack and more combat buttons.",
    groups: [
      {
        title: "Added",
        items: [
          "Sneak Attack shows as an extra-damage button on Finesse and ranged hits, with the right dice for your level.",
          "Brutal Strike adds its extra damage button while Reckless Attack is on.",
          "Cleric level 7 picks Divine Strike or Potent Spellcasting. Divine Strike adds a 1d8 button on weapon hits.",
          "Steady Aim gives Advantage on your attack while it is on.",
          "Choose what the Quick button shows: Edit Quick menu on the Tools tab, or Settings. Up to 5 tools.",
          "New tools: Roll d20, Death save, Rest, Stat sources, Edit character, Back up."
        ]
      },
      {
        title: "Changed",
        items: [
          "On laptops Quick is a button at the bottom of the side rail. It opens a menu beside the rail."
        ]
      },
      {
        title: "Fixed",
        items: [
          "Rogue expertise picks made at creation are now saved on the character.",
          "Blowgun damage reads 1, not 1.0.",
          "Milestone characters no longer show an XP line."
        ]
      }
    ]
  },
  {
    v: "0.1.82",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Install steps on first visit.",
    groups: [
      {
        title: "Added",
        items: [
          "First visit shows how to install on your device: iPhone, Android, or computer.",
          "Install button where the browser allows it."
        ]
      }
    ]
  },
  {
    v: "0.1.81",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Rogue creation fix, Altered fix, full book titles.",
    groups: [
      {
        title: "Fixed",
        items: [
          "Rogue creation could not pass Class Choices: Weapon mastery showed the Expertise list.",
          "Altered: Natural Armor and Natural Weapons now apply.",
          "Source filters and the ruleset book list show full titles, not codes."
        ]
      },
      {
        title: "Changed",
        items: [
          "Species and Background say Recommended for your class."
        ]
      }
    ]
  },
  {
    v: "0.1.80",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Quick button, class weapon mastery, Natural Armor, creation cleanup.",
    groups: [
      {
        title: "Changed",
        items: [
          "The round bottom button is now Quick: white, with a bolt icon.",
          "Weapon Mastery lists only the weapons your class can use. Barbarian: melee. Rogue: Finesse or Light.",
          "Altered: Natural Armor now sets AC to 13 plus Dex or Con.",
          "Classic is preselected on the sheet chooser.",
          "The sheet header wraps the class line instead of cutting it.",
          "Skills you already have are listed after the ones you can pick.",
          "Background increases show Primary, Useful or Low value in words.",
          "Randomize all is Randomize details. Alignment and Languages fill the width.",
          "The first-run storage notice folds its long explanations into Details."
        ]
      }
    ]
  },
  {
    v: "0.1.79",
    date: "2026-11-25",
    stage: "Pre-build",
    blurb: "Creation lists fit a 360px phone.",
    groups: [
      {
        title: "Changed",
        items: [
          "Sort and filter menus wrap instead of cutting off their labels on small phones.",
          "Choose stays visible above the bottom bar while a class, species or background is open.",
          "Creation screens lost their intro sentence.",
          "Home hides the second New character tile and Manage until a character exists.",
          "Best fit is now Recommended.",
          "After a pick opens follow-up choices, the first one scrolls into view.",
          "First-run help appears right after the storage notice, not half a second later."
        ]
      }
    ]
  },
  {
    v: "0.1.78",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "Back goes to the page you came from, and the header says where you are.",
    groups: [
      {
        title: "Changed",
        items: [
          "Back on the sheet returns to the previous page: Gear after the Shop, Character after Notes, Main menu from the character.",
          "The header shows the page title with its path above it, for example Gandork the Green > Gear.",
          "Edit is a pencil icon. A portrait button next to it jumps straight back to your character from any page."
        ]
      }
    ]
  },
  {
    v: "0.1.77",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "The Classic sheet shows more of what the printed sheet has.",
    groups: [
      {
        title: "Added",
        items: [
          "Senses and defenses box: passive Perception, Investigation and Insight, senses, resistances, immunities.",
          "Spell slot pips on the Sheet page, under Spellcasting.",
          "Cantrips in the weapons list with a Cast button.",
          "Character details on Features: alignment, appearance, backstory."
        ]
      }
    ]
  },
  {
    v: "0.1.76",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "A round Tools button replaces the floating buttons, and the Shop moves to Gear.",
    groups: [
      {
        title: "Changed",
        items: [
          "A round Tools button sits in the middle of the sheet bar. It fans out Dice, Conditions, Calculator, Rest and Initiative.",
          "The ? button moved into each screen header, next to Edit character on the sheet.",
          "The Shop is a wide button at the top of the Gear tab. It is no longer a tab.",
          "The floating dice button is gone."
        ]
      }
    ]
  },
  {
    v: "0.1.75",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "Help button on every screen, tours that start themselves, and a full reset.",
    groups: [
      {
        title: "Added",
        items: [
          "A ? button on every screen replays the tour for that screen, or lists the tours.",
          "First launch shows a note about the ? button, then the Home tour starts. The sheet and DM tours start the first time those screens open.",
          "Settings > Reset and repair > Reset app erases everything on the device after the group password."
        ]
      },
      {
        title: "Changed",
        items: [
          "The DM tutorial icon is gone from the DM header; the ? button replaces it.",
          "The heavy damage sound is a third quieter."
        ]
      }
    ]
  },
  {
    v: "0.1.74",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "Classic sheet 2.0: conditions on the sheet, a Tools tab and a dice button.",
    groups: [
      {
        title: "Added",
        items: [
          "Conditions sit above the health bar on both sheets, with a Condition button and a short effect label on each chip.",
          "Conditions change your own rolls: disadvantage or advantage on attacks, checks and Dex saves, speed 0, and exhaustion lowering speed. Auto-fail Str and Dex saves show on the roll card.",
          "Tools tab replaces Notes on the Classic sheet: dice roller, calculator, conditions, hit points, initiative, rests, inspiration, level up, notes, rules and sheet PDF.",
          "A dice button floats on the Classic sheet and opens the dice roller."
        ]
      },
      {
        title: "Changed",
        items: [
          "Classic Sheet page reads like the paper sheet: identity row, then inspiration, size, hit dice and death saves boxes.",
          "Proficiencies and languages moved to the Features tab."
        ]
      }
    ]
  },
  {
    v: "0.1.73",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "New main menu and multiple DM campaigns.",
    groups: [
      {
        title: "Changed",
        items: [
          "Home has a Continue button, a Player and DM switch, and a list of characters or campaigns, newest first.",
          "Rules and Notes are their own cards on Home. Settings uses a gear icon.",
          "Back buttons on the sheet and DM mode read Main menu.",
          "The Home tour and the DM tour cover the new layout."
        ]
      },
      {
        title: "Added",
        items: [
          "DM mode holds several campaigns, each with its own party, creatures and fights.",
          "Backups include every campaign."
        ]
      }
    ]
  },
  {
    v: "0.1.72",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "DM mode: five tabs, one Combat tab, and a tutorial.",
    groups: [
      {
        title: "Changed",
        items: [
          "The Table tab is part of Combat. Combat has a Board, List and Screen switch.",
          "Screen holds the preview, push message and what the TV shows. Conditions settings joined Show.",
          "Add creatures opens on demand. The header keeps Roll initiative and Next turn."
        ]
      },
      {
        title: "New",
        items: ["DM tour: the info button in the DM header walks through every tab and the table screen."]
      }
    ]
  },
  {
    v: "0.1.71",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "DM mode: the Combat tab is now the table board.",
    groups: [
      {
        title: "Changed",
        items: [
          "Combat shows the table layout as a working board: party, initiative, enemies, with real numbers.",
          "Tap a portrait to edit HP, conditions and details. Hidden creatures stay on your board, tagged.",
          "Board and List switch for the old row view. Initiative is editable in the creature details."
        ]
      }
    ]
  },
  {
    v: "0.1.70",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "DM mode: Table tab with display controls, a live preview and pushed messages.",
    groups: [
      {
        title: "Added",
        items: [
          "Table tab, the sixth DM tab, with a live preview of the screen.",
          "Choose what shows: party, enemies, initiative, round, current and next creature, conditions, armor class.",
          "Health display per side: numbers, bar, words or nothing. Defeated creatures dim or hide.",
          "Look: dark or parchment theme, four accents, four text sizes, three portrait sizes.",
          "Push a title and message to the screen, or blank it.",
          "Per creature: hide from the table, or show under another name."
        ]
      }
    ]
  },
  {
    v: "0.1.69",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "DM mode: table screen for a TV, a second window, or a phone.",
    groups: [
      {
        title: "Added",
        items: [
          "Table screen: party on the left, enemies on the right, initiative order in the middle.",
          "Portraits with hit point bars and active conditions. Enemy bars hide the numbers; Enemy HP shows them.",
          "Opens here, or in a new window that follows the DM window. On a phone it stacks with the order as a strip.",
          "Allies: mark a creature as Ally in Combat to put it on the party side."
        ]
      }
    ]
  },
  {
    v: "0.1.68",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "DM mode, stage 2: five tabs, the SRD bestiary, rewards.",
    groups: [
      {
        title: "Added",
        items: [
          "DM mode uses the sheet layout: a tab rail on a laptop, a bottom bar on a phone, a status strip on top.",
          "Five tabs: Party, Combat, Bestiary, Encounters, Rewards.",
          "Bestiary with 341 SRD 5.2 creatures: search, challenge and type filters, full stat blocks.",
          "Add any creature to an encounter or to combat. Copy one into your own book.",
          "Rewards: XP from defeated creatures plus bonus XP and gold, split across the party, with level-up flags."
        ]
      },
      {
        title: "Fixed",
        items: ["A screen redraw started by a field losing focus no longer errors."]
      }
    ]
  },
  {
    v: "0.1.67",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "DM mode, stage 1: party board, combat tracker, encounter budget.",
    groups: [
      {
        title: "Added",
        items: [
          "DM button on Home opens Party, Combat and Prep.",
          "Players send a code from Edit character. The DM imports it to see AC, HP, passives, saves and conditions.",
          "Combat tracker: initiative order, HP with temporary hit points, conditions with round counters, concentration DC.",
          "Creature book and an encounter budget from the 2024 Dungeon Master's Guide XP table.",
          "Full backups include the party and creature book."
        ]
      }
    ]
  },
  {
    v: "0.1.66",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "Tour highlight fix.",
    groups: [
      { title: "Fixed", items: ["Tour highlight sat off its target when Size was not Normal."] }
    ]
  },
  {
    v: "0.1.65",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "Subclass picker rebuilt, missing subclass levels, update window.",
    groups: [
      {
        title: "Added",
        items: [
          "Subclass list shows the stats each one uses, its feature levels, and one pick that fits your scores.",
          "Subclass page lists every level the class expects. Empty levels read Not in the game yet.",
          "At a level with no subclass feature you can tell your DM or take a feat instead.",
          "After an update, a window lists every change since your last version, rule changes included.",
          "Settings, About has a switch for the update window. It is on by default."
        ]
      },
      {
        title: "Changed",
        items: [
          "The subclass page is plain: no hero banner and no burst when you pick."
        ]
      }
    ]
  },
  {
    v: "0.1.64",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "Experimental loot boxes, sheet tour on first open, dots on unvisited tabs.",
    groups: [
      {
        title: "Added",
        items: [
      "Settings > Experimental features (off by default). With Loot boxes on, the Shop gets a Loot boxes shelf.",
      "Three boxes at 40, 50 and 65 gp. Exact odds are shown before you buy. Boxes wait in your bag until you open them.",
      "Opening asks first, then a reel spins through shop items and lands with a sound and effect that grows with rarity.",
      "Rarity is rolled top down: Legendary first, then Epic, Rare, Uncommon. Common is what is left.",
      "The sheet tour now starts the first time a character opens, with a Rules step. Notes, Rules and Shop show a dot until opened."
        ]
      }
    ]
  },
  {
    v: "0.1.63",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "Storage safety: first-open explainer, device risk, Recently deleted.",
    groups: [
      {
        title: "Added",
        items: [
          "First launch explains where characters are saved, what erases them, and what to do. It names your device and browser and rates the risk.",
          "Settings, Data shows the same risk and reopens the explainer.",
          "Deleting a character needs its name typed, and offers a copy first.",
          "Deleted characters stay in Recently deleted for 30 days, with Restore."
        ]
      },
      {
        title: "Changed",
        items: [
          "The browser's permanent-storage request waits until you have read the explainer."
        ]
      }
    ]
  },
  {
    v: "0.1.62",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "App tours and one button standard.",
    groups: [
      {
        title: "Fixed",
        items: [
          "A damaged save no longer blanks the app. Bad entries are skipped or repaired when read.",
          "Backup files with empty or malformed entries are refused with a message.",
          "Typing a huge HP amount no longer breaks the layout.",
          "Sheet no longer scrolls sideways on 320px phones.",
          "If the browser blocks storage, the app opens and says nothing will be saved."
        ]
      },
      {
        title: "Added",
        items: [
          "Home tour and Sheet tour, 4 steps each. Skip any time, replay from Settings, About.",
          "Finishing a tour unlocks the Silver accent colour."
        ]
      },
      {
        title: "Changed",
        items: [
          "Every button now has the same shape, label style and press. Actions are 44px, small actions 36px.",
          "Small controls shrink on press, wide rows and cards dim slightly. Hover no longer lifts buttons.",
          "Play Mode action buttons were 32px with larger text. They now match."
        ]
      }
    ]
  },
  {
    v: "0.1.61",
    date: "2026-11-24",
    stage: "Pre-build",
    blurb: "Level-down fix, recommended feats, Add feat in Edit.",
    groups: [
      {
        title: "Fixed",
        items: [
          "Lowering a level used to change only the number. It now undoes that level's HP, feats, ability increases and choices.",
          "Characters already lowered by hand are repaired when opened. HP uses the logged change, or the average die."
        ]
      },
      {
        title: "Changed",
        items: [
          "Level in Edit character is Lower and Level up buttons, not a typed number.",
          "Add feat moved to Edit character, with a note that it adds the name only.",
          "The level-up feat list sorts Recommended first: picks for your class, and feats that raise your main ability."
        ]
      }
    ]
  },
  {
    v: "0.1.60",
    date: "2026-11-23",
    stage: "Pre-build",
    blurb: "Advanced sheet overhaul and a segmented HP bar.",
    groups: [
      {
        title: "Changed",
        items: [
          "The HP bar is segmented, with the number on the bar, a lit edge, and a layout that fits at 360px.",
          "Play has one filter row (Action, Bonus, Reaction, Ready) and a Show menu for sources. The Sections list is gone.",
          "The level 1 to 20 timeline moved from Play to Features as Progression.",
          "Play's side column holds hit dice, Heroic Inspiration, short and long rest next to spell slots and trackers.",
          "The Hotbar shrinks to one line while it is empty.",
          "More is now Stats: an ability radar with six score tiles, saving throws and skills with roll buttons, proficiencies and languages.",
          "Rolls is all dice: a tray (d4 to d100, count, modifier), pinned checks, saved formulas and recent rolls.",
          "Spells and the bag have a filter row and search.",
          "Turn tracker and concentration prompts moved to Settings. Conditions are added from the chip row under the level seal."
        ]
      }
    ]
  },
  {
    v: "0.1.59",
    date: "2026-11-22",
    stage: "Pre-build",
    blurb: "Settings overhaul. Advanced sheet rail matches Classic.",
    groups: [
      {
        title: "New",
        items: [
          "Settings: accent colour, corner shape, spacing, small text, laptop width.",
          "Settings: Character sheet section with XP line and quick stats switches.",
          "Settings: backup reminder interval, Reset section on every section, settings file export and import.",
          "Advanced sheet: floating side rail and header match the Classic sheet.",
          "Rules tab on the sheet no longer shows the character header."
        ]
      }
    ]
  },
  {
    v: "0.1.58",
    date: "2026-11-21",
    stage: "Pre-build",
    blurb: "Shop, Notes and Settings open as pages beside the sidebar.",
    groups: [
      {
        title: "Changed",
        items: [
          "Shop is a sidebar item. Notes, Shop and Settings open in the sheet frame like Rules, not in a pop-up or on a separate screen.",
          "On a laptop the shop keeps the purse and shelves in a side column next to the list."
        ]
      }
    ]
  },
  {
    v: "0.1.57",
    date: "2026-11-21",
    stage: "Pre-build",
    blurb: "Shop redesign: purse card, shelf tabs, aisles, price tags.",
    groups: [
      {
        title: "Changed",
        items: [
          "Both shops share one look: purse card with coin counts, shelf tabs with item counts, aisle headings, price tags.",
          "Armor rows show AC, Strength and Stealth. Tools get their own shelf on the sheet shop."
        ]
      }
    ]
  },
  {
    v: "0.1.56",
    date: "2026-11-21",
    stage: "Pre-build",
    blurb: "Notes: read and write are separate. Badges became note levels.",
    groups: [
      {
        title: "New",
        items: [
          "Notes open in a read view with an Edit button at the top right.",
          "New and edited notes use an editor with a Save check and Discard. Nothing is stored until Save. Discard asks first.",
          "Note level replaces the badge list: one level per length milestone, with a live count to the next level while you write.",
          "Saving a note that crosses a level shows a level-up card with a fun fact.",
          "Spells: Gift, Vampiric Claws, Quicksand, Life Siphon."
        ]
      }
    ]
  },
  {
    v: "0.1.55",
    date: "2026-11-21",
    stage: "Pre-build",
    blurb: "Content updates stay until checked. Notes get more room.",
    groups: [
      {
        title: "New",
        items: [
          "Content update stays open on launch until Done is pressed. Closing it leaves a banner on Home.",
          "Players who skipped several updates see one total: oldest Before against newest After for each entry.",
          "Notes are stored in IndexedDB, which has far more room than the 5 MB shared by localStorage. Existing notes move over once, with a verified backup copy. Characters are not touched.",
          "Storage meter shows what the browser reports for this site.",
          "Home warns when Safari is not installed to the Home Screen (it erases site data after 7 days of no use) and when the last backup is older than 14 days."
        ]
      }
    ]
  },
  {
    v: "0.1.54",
    date: "2026-11-20",
    stage: "Pre-build",
    blurb: "Notes ledger: one place for every note.",
    groups: [
      {
        title: "New",
        items: [
          "Notes screen from Home and from every sheet, not tied to one sheet style.",
          "Categories, pins, search and sorting by edit date, created, title, length or category.",
          "Markdown editor with toolbar, preview and checklists.",
          "Counters for notes, characters, words and storage, with book-length milestones.",
          "22 length badges from the first text message to War and Peace, each with an explanation and fun facts.",
          "Old sheet notes move into the ledger. Full backups include notes.",
          "Export notes as Markdown, or as a PDF: one note, or everything in the current category or search."
        ]
      }
    ]
  },
  {
    v: "0.1.53",
    date: "2026-11-20",
    stage: "Pre-build",
    blurb: "Content update popup and dated export names.",
    groups: [
      {
        title: "New",
        items: [
          "Content update popup: New, Changed and Removed with counts, each change with Before and After.",
          "Buff and nerf tags on changed spells, feats and classes.",
          "Settings > About reopens the last content update.",
          "Export file names carry the date."
        ]
      }
    ]
  },
  {
    v: "0.1.52",
    date: "2026-11-20",
    stage: "Pre-build",
    blurb: "Rules glossary: searchable list, entry pages, saved entries.",
    groups: [
      {
        title: "Added",
        items: [
          "Rules: category tabs with counts, filters and sortable columns.",
          "Star an entry to save it; the Saved tab keeps them on this device.",
          "Laptop: list and entry side by side.",
          "SRD 5.2 glossary: skills, damage types, languages, hazards, senses and 90 more rules.",
          "Terms such as Saving Throw and Long Rest are listed, not only linked."
        ]
      },
      {
        title: "Changed",
        items: [
          "Class and subclass pages show every feature in full.",
          "Search covers every category and reads rule text."
        ]
      }
    ]
  },
  {
    v: "0.1.51",
    date: "2026-11-18",
    stage: "Pre-build",
    blurb: "Creation: guidance, locked side panel, class list, rules links.",
    groups: [
      {
        title: "Added",
        items: [
          "Continue scrolls to the missing choice and flags it.",
          "Confirm before Random character and before changing the class.",
          "Hit die icon and ability chips on the class list.",
          "Light theme: stronger text and accent contrast.",
          "Rules links: any case, spell names, 20 new terms.",
          "Variants (lineage, ancestry, legacy): pick first, nothing preselected, rest hidden until picked.",
          "Unanswered choice boxes get a running red outline and a ! badge.",
          "Home: development notice.",
          "Class list: Hit die and Primary stat labels.",
          "Species: Best fit sort and tag for the chosen class.",
          "Name and Finish: Random buttons and Randomize all.",
          "Gear: None option.",
          "New character: Paper or Digital choice, then Classic or Advanced with details.",
          "Rules links: damage types, Expertise, Sorcery Points.",
          "Classic sheet: tappable rows use the accent edge, wider item names, Gear tab label.",
          "Level-up: numbered step markers that fit the screen, new features always open.",
          "Classic sheet redesign: floating header and dock, card panels, underline tabs.",
          "Sheet choice: Advanced is marked experimental."
        ]
      },
      {
        title: "Changed",
        items: [
          "Feats, traits and abilities in creation are always open.",
          "Class Choices comes after Ability Scores.",
          "Side panel stays in view while scrolling.",
          "The name flash after Create character is gone.",
          "Sheet header buttons are readable in the light theme."
        ]
      },
      {
        title: "Fixed",
        items: [
          "Burning Hands is the spell, not the Burning condition."
        ]
      }
    ]
  },
  {
    v: "0.1.50",
    date: "2026-11-08",
    stage: "Pre-build",
    blurb: "Ability score cells fit narrow phones.",
    groups: [
      {
        title: "Fixed",
        items: [
          "Ability scores: Constitution and Charisma no longer cut off."
        ]
      }
    ]
  },
  {
    v: "0.1.49",
    date: "2026-11-07",
    stage: "Pre-build",
    blurb: "Creation card look, one style for tappable controls.",
    groups: [
      {
        title: "Changed",
        items: [
          "Creation: oxblood preview card, separate description, facts and traits.",
          "Tappable controls share an accent edge and label.",
          "Static labels are neutral, not filled."
        ]
      }
    ]
  },
  {
    v: "0.1.48",
    date: "2026-11-07",
    stage: "Pre-build",
    blurb: "Warlock class list fixed, full descriptions.",
    groups: [
      {
        title: "Changed",
        items: [
          "Class list no longer shows every invocation or metamagic option as a feature.",
          "Class, species and background descriptions show in full."
        ]
      }
    ]
  },
  {
    v: "0.1.47",
    date: "2026-11-06",
    stage: "Pre-build",
    blurb: "Rules text previews on rows, fewer taps.",
    groups: [
      {
        title: "Changed",
        items: [
          "Traits, feats, spells and options preview their text before opening.",
          "Level-up features preview their text."
        ]
      }
    ]
  },
  {
    v: "0.1.46",
    date: "2026-11-06",
    stage: "Pre-build",
    blurb: "Creation flow: roll one stat at a time, terse background synergy.",
    groups: [
      {
        title: "Changed",
        items: [
          "Ability scores: roll 4d6 one stat at a time, swap after.",
          "Removed suggested-for-class array option.",
          "Background synergy: green/red boost indicator, not sentences.",
          "Background list: sort by Recommended option.",
          "Randomize: one button beside Sort, fills choices too.",
          "Trait rows preview their text before opening.",
          "Creation accent stays fixed; emblem haze removed.",
          "Light theme: sheet header buttons readable."
        ]
      }
    ]
  },
  {
    v: "0.1.45",
    date: "2026-11-05",
    stage: "Pre-build",
    blurb: "Roster, character cards and modals restyled.",
    groups: [
      {
        title: "Changed",
        items: [
          "Character cards: oxblood stat chips, parchment open button.",
          "New-character card: oxblood dashed border.",
          "Modals: oxblood gradient header, card radii, tinted borders.",
          "Roll cards: matching radii and border tint.",
          "Consistent card radii across home, roster and modals."
        ]
      }
    ]
  },
  {
    v: "0.1.44",
    date: "2026-11-04",
    stage: "Pre-build",
    blurb: "Sheet restyle: oxblood header, tabs, panels.",
    groups: [
      {
        title: "Changed",
        items: [
          "Sheet header and tabs restyled with oxblood card look.",
          "Panels: larger radius, soft shadow, single border.",
          "Stats strip and laptop pills: inset dark cells."
        ]
      }
    ]
  },
  {
    v: "0.1.42",
    date: "2026-11-03",
    stage: "Pre-build",
    blurb: "New home screen.",
    groups: [
      {
        title: "Changed",
        items: [
          "Home shows the last character on one screen.",
          "Characters are cards."
        ]
      }
    ]
  },
  {
    v: "0.1.41",
    date: "2026-11-03",
    stage: "Pre-build",
    blurb: "Renamed The Sheet.",
    groups: [
      {
        title: "Changed",
        items: [
          "The app is now called The Sheet."
        ]
      }
    ]
  },
  {
    v: "0.1.40",
    date: "2026-11-03",
    stage: "Pre-build",
    blurb: "New name and icon.",
    groups: [
      {
        title: "Changed",
        items: [
          "The app is now called Sheet. New icon: a gold d20 over a character sheet with a wax seal, on a deep red sunburst. If you installed the old one, remove it and install again to get the new name and icon on your home screen."
        ]
      }
    ]
  },
  {
    v: "0.1.39",
    date: "2026-11-03",
    stage: "Pre-build",
    blurb: "Shorter interface text everywhere.",
    groups: [
      {
        title: "Changed",
        items: [
          "Removed how-to sentences, reassurance and chatty wording from the sheet, level-up, creation, rest, backup, settings, ruleset and DM editor screens. Labels and messages are now short (Export character, Restore backup, Breakdown, Cancel, 3 attunements max).",
          "Screen reader labels now name the value only (Hit points 12 of 20), not the gesture."
        ]
      }
    ]
  },
  {
    v: "0.1.38",
    date: "2026-11-03",
    stage: "Pre-build",
    blurb: "Shorter wording on the new screens.",
    groups: [
      {
        title: "Changed",
        items: [
          "New character, Random, Load and the sheet chooser use short labels (Manual, Random, Load, Reroll, Create, Edit) and no explanatory text."
        ]
      }
    ]
  },
  {
    v: "0.1.37",
    date: "2026-11-02",
    stage: "Pre-build",
    blurb: "New character start menu, random character, templates.",
    groups: [
      {
        title: "New",
        items: [
          "New character now opens a menu with three ways to start: build it step by step, a random character, or load a template or character file.",
          "Random character: lock the class, species, background or name you want to keep, roll the rest again, roll one part on its own, and pick how ability scores are set (suggested, standard array or 4d6). Then create it, or open it in the builder to change more.",
          "Templates: on the last step of the builder (and on the random screen), save your choices as a file or copy a short code. Load takes a template file, a code, or a character file, shows a preview, and lets you rename it, change it in the builder, or create it.",
          "A character file is added as a new character, so it never replaces one you already have."
        ]
      },
      {
        title: "Changed",
        items: [
          "Choosing a sheet: tap Classic or Advanced to select it (each has a small picture of its layout and what it gives you), then press the button at the bottom to confirm. Nothing applies until you confirm. The wording is shorter and plainer."
        ]
      }
    ]
  },
  {
    v: "0.1.36",
    date: "2026-11-01",
    stage: "Pre-build",
    blurb: "DM editor in blocks, with book pickers and bulk fixes.",
    groups: [
      {
        title: "Changed",
        items: [
          "Every entry in the DM editor is split into blocks (Basics, Training, Features, Rules text...). Tap a block to open it. Blocks you leave closed are never touched.",
          "Book, type, damage type and similar fields now let you pick one that already exists or type your own. Backgrounds can have a book too.",
          "New: Fix books in bulk. Set the book of one entry, or of everything shown, in one go.",
          "New: a subclass shows which levels its class expects but it lacks (one tap adds a feature at that level), shows the spell list the app reads from it, and can add a spell table to fill in.",
          "New: a list of spells the subclass tables name that your spell list is missing, each with an Add button that opens a new spell with the name filled in. Spells have Save and add another.",
          "Counters and sheet effects can be edited as data on any entry or feature (under Other data), and are checked before saving."
        ]
      }
    ]
  },
  {
    v: "0.1.35",
    date: "2026-11-01",
    stage: "Pre-build",
    blurb: "Rulesets; the DM editor is open to everyone.",
    groups: [
      {
        title: "New",
        items: [
          "Rulesets: make your own set of allowed content. Switch whole books on or off, then switch single classes, subclasses, species, backgrounds, feats or spells. A single entry beats its book. Find it on the character list under Rulesets.",
          "Share a ruleset as a code: tap Share, send the code, and anyone can paste it under Import. Your group's own rules are built in; copy them to start from there.",
          "The ruleset in use only changes what you can pick. Characters you already made keep everything they have.",
          "The DM editor no longer asks for a PIN. Anyone can add or change entries, and the changes stay on their device."
        ]
      }
    ]
  },
  {
    v: "0.1.34",
    date: "2026-11-01",
    stage: "Pre-build",
    blurb: "Pulling down no longer refreshes.",
    groups: [
      {
        title: "Fixed",
        items: [
          "Swiping down at the top of a page no longer reloads the app, and scrolling inside a panel no longer drags the page behind it.",
          "A level-up in progress now survives a reload or switching apps (kept for 24 hours). Before, only characters in creation did."
        ]
      }
    ]
  },
  {
    v: "0.1.33",
    date: "2026-11-01",
    stage: "Pre-build",
    blurb: "A real long rest screen.",
    groups: [
      {
        title: "New",
        items: [
          "Long rest now opens one screen. It shows the rations in your pack and how many this rest uses (one by default, change it with the - and + buttons), then lists what you can change after resting: a subclass spell list that you pick between (Circle of the Land, Harvest Domain, Daemonologist) and one weapon mastery. Pressing Long rest without touching anything changes nothing. A spell list you never chose is picked at random.",
          "You cannot take a long rest without enough rations. Rations are still ordinary items in your pack and still weigh something; the Trackers panel has a Rations counter that adds to or eats from them.",
          "Cleric, Druid, Paladin, Ranger and Wizard get a shortcut to change their prepared spells."
        ]
      }
    ]
  },
  {
    v: "0.1.32",
    date: "2026-11-01",
    stage: "Pre-build",
    blurb: "Species and feat counters.",
    groups: [
      {
        title: "New",
        items: [
          "Species traits and feats with limited uses now keep their own counters too: Dragonborn Breath Weapon, Orc Adrenaline Rush, Aasimar Healing Hands, Dwarf Stonecunning, the species spells (Duergar, Firbolg, Genasi, Gith, Yuan-Ti), Fey-Touched, Shadow-Touched, Hero, Crafter and about 30 more.",
          "Uses come from the trait's own text (a number equal to your Proficiency Bonus, once per rest). Goliath and Azurite keep their hand-made counters."
        ]
      }
    ]
  },
  {
    v: "0.1.31",
    date: "2026-11-01",
    stage: "Pre-build",
    blurb: "Class and subclass counters.",
    groups: [
      {
        title: "New",
        items: [
          "Rage, Bardic Inspiration, Channel Divinity, Wild Shape, Second Wind, Action Surge, Indomitable, Focus Points, Sorcery Points, Lay on Hands, Favored Enemy, Mystic Arcanum and about 80 subclass features now keep their own use counters, with the number of uses worked out from your level and abilities.",
          "A short rest gives back what the book says: Rage, Wild Shape, Channel Divinity and Second Wind return one use, Action Surge and Focus Points return all. Bardic Inspiration changes to a short-rest counter at level 5.",
          "The Classic sheet now has a Trackers panel. Existing characters get their counters when opened."
        ]
      }
    ]
  },
  {
    v: "0.1.30",
    date: "2026-11-01",
    stage: "Pre-build",
    blurb: "Subclasses start at level 3; subclass spells.",
    groups: [
      {
        title: "Changed",
        items: [
          "Every subclass feature the book places before level 3 is now gained at level 3, when the subclass is chosen.",
          "A subclass page says which levels the class expects but your rules file has no feature for.",
          "Domain, oath, circle and patron spell lists now give you those spells, always prepared, as you reach each class level, even when the table sits inside another feature's text. Existing characters get them when opened. Spells the books name that are not in your rules file yet are skipped. Lists you choose between (Harvest Domain, Circle of the Land) are read but wait for the long rest screen."
        ]
      }
    ]
  },
  {
    v: "0.1.29",
    date: "2026-10-31",
    stage: "Pre-build",
    blurb: "Variants live inside their ability; fixes.",
    groups: [
      {
        title: "Changed",
        items: [
          "Lineage, ancestry, legacy and gem choices are now picked inside their own ability, as a list of options with each option's text under it. The separate Variants row is gone, and the book's table is shown as that list.",
          "Table leftovers are gone from the ability text (Dragonborn, Tiefling, Azurite). Dragonborn's Breath Weapon is now its own ability, and Ardling can choose Swimmer.",
          "At creation every prepared spell must be chosen, so a spellcaster can no longer finish with none.",
          "Warden and Protector training now counts in the creation shop."
        ]
      },
      {
        title: "Fixed",
        items: [
          "Pressing Back on the first creation step tells you your character is saved instead of doing nothing.",
          "Point buy now rejects scores outside 8 to 15.",
          "Each equipment group says which option is selected, so it is clear you can change it."
        ]
      }
    ]
  },
  {
    v: "0.1.28",
    date: "2026-10-30",
    stage: "Pre-build",
    blurb: "Class choices right after Class, clearer species and class pages, trained-gear shop.",
    groups: [
      {
        title: "New",
        items: [
          "Class Choices is now the step right after Class. Druid asks for Primal Order, Cleric for Divine Order, Rogue for a language; every class's level 1 picks were checked. Rogue expertise is asked on Skills and Gear, once your skills are chosen.",
          "Magician and Thaumaturge give one extra cantrip and a Wisdom bonus to their skill checks; Warden and Protector add the weapon and armor training."
        ]
      },
      {
        title: "Changed",
        items: [
          "Class, species and background pages now read in this order: image, description, facts, variants (A to Z, first one selected), abilities, then Choose at the bottom.",
          "Abilities that need a choice are marked. Open the ability to read it and make the choice right under it.",
          "The Shop button on Skills and Gear is a bright button at the top and under your equipment.",
          "The Shop on the sheet now shows only gear you are trained in. Switch to All gear to see everything."
        ]
      }
    ]
  },
  {
    v: "0.1.27",
    date: "2026-10-30",
    stage: "Pre-build",
    blurb: "Shop in character creation.",
    groups: [
      {
        title: "New",
        items: [
          "Skills and Gear now has a Shop. It lists weapons, armor, shields and tools your class and background train you in, plus ordinary adventuring gear, and spends the gold from your equipment options.",
          "Magic items are not sold at creation. Changing class, background or equipment trims your shop list to what you can still afford and are trained to use."
        ]
      },
      {
        title: "Changed",
        items: [
          "Shop prices now follow the 2024 Player's Handbook. Magic item prices are unchanged.",
          "Added gear that was missing: Totem, Wooden Staff, and the Pack, Riding and Military saddles. Crossbows now show in the shop, and gear that was listed twice under two names is listed once.",
          "Nine items named after Elder Scrolls gods were renamed: Crown of Might, Candle of Last Stand, Gambler's Coin, Stormbreath Feather, Inspiring Rose, Scale of Swiftness, Scroll of Wizardry, Radiant Grenade and Tear of Mercy. Characters who already own one keep the old name until you rename it."
        ]
      }
    ]
  },
  {
    v: "0.1.26",
    date: "2026-10-30",
    stage: "Pre-build",
    blurb: "Character creation no longer loses or breaks characters.",
    groups: [
      {
        title: "Fixed",
        items: [
          "A character in progress is kept on this device for 24 hours, so closing the app or switching apps no longer loses it.",
          "A damaged or outdated saved draft is repaired or dropped instead of leaving a blank screen.",
          "The Back button steps back one creation step instead of leaving the app.",
          "Ability scores can no longer be left at the default 10s: choose Suggested, Standard array, Point buy, Roll, or type your own.",
          "Background increases can no longer push a score above 20.",
          "Randomize everything keeps the name, alignment, appearance and backstory you already wrote.",
          "Changing class, species or background after making picks now says what was reset.",
          "Names made only of invisible characters are rejected, and names are limited to 60 characters.",
          "Create character checks every step again before it builds the character."
        ]
      }
    ]
  },
  {
    v: "0.1.25",
    date: "2026-10-30",
    stage: "Pre-build",
    blurb: "Plainer character creation.",
    groups: [
      {
        title: "Changed",
        items: [
          "Every creation step now opens with one line saying what it sets, in plain rules terms.",
          "Class rows read Primary ability, hit die and Spellcaster. The class filter is Spellcasters / Non-spellcasters.",
          "Shorter, neutral prompts and messages across creation and level-up (Choose, Select, Randomize). Alignment, appearance and backstory are now optional on the last step. Fixed a species hint that said a variant row was above when it is below."
        ]
      }
    ]
  },
  {
    v: "0.1.24",
    date: "2026-10-30",
    stage: "Pre-build",
    blurb: "Species variants, Goliath and Azurite boons.",
    groups: [
      {
        title: "New",
        items: [
          "Species variants: open a species with a lineage, ancestry, legacy or gem (Elf, Goliath, Dragonborn, Tiefling, Azurite and others) and a Variants row lets you flip through them. Each one shows its own ability under the species' normal traits. Choosing the species keeps the variant you were looking at.",
          "Saving throws, skill checks and Strength checks now read your abilities for advantage and disadvantage, so Danger Sense (Dexterity saves), Rage (Strength checks and saves) and similar apply on their own. Resistances show as chips on the sheet.",
          "Abilities can now define their own limited-use trackers, so Goliath and Azurite get their per-rest uses automatically."
        ]
      },
      {
        title: "Fixed",
        items: [
          "Goliath: Giant Ancestry now shows only the boon you picked as its own ability in Play Mode. Fire's Burn and Frost's Chill appear as damage options on your attack roll and use up a charge. Stone's Endurance and Storm's Thunder are Reactions that roll their dice. Large Form is a toggle that adds Speed and Strength-check advantage.",
          "Azurite: your gem boon is its own ability (Mindveil, Solidify, Enhance, Ultra Sense or Blast Back). Warding Flesh gives Force resistance and Crystalline Skin sets your AC when unarmored."
        ]
      }
    ]
  },
  {
    v: "0.1.23",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Plainer wording, icon assists.",
    groups: [
      {
        title: "Changed",
        items: [
          "Play Mode: the turn tracker is now one button that reads Turn tracker: Off or Turn tracker: On, with no explanation text.",
          "Play Mode rows: ranged attacks show a bow and melee a sword; spells show their level in a badge, with C for concentration and R for ritual beside the name.",
          "Shorter, plainer wording across hints and empty states."
        ]
      }
    ]
  },
  {
    v: "0.1.22",
    date: "2026-10-30",
    stage: "Pre-build",
    blurb: "Death is final, sheet chooser, simpler Classic gear.",
    groups: [
      {
        title: "Changed",
        items: [
          "A dead character can no longer be touched: the whole sheet is locked until you press Revive, and the moment a third death save fails a dramatic death screen appears. Closing it, or editing the saves, cannot get around it.",
          "After you finish a new character the app always asks whether you want the Classic or Advanced sheet.",
          "Death saves now show the result only after the die has stopped rolling.",
          "Classic sheet Gear tab is now a plain list of items with weight and quantity, an Equipped strip on top, coins, and item details beside the list on wide screens. The paper doll stays on the Advanced sheet.",
          "New sheet header: a slim bar on phones, and a banner on laptops with HP, AC, speed, initiative and proficiency always in view."
        ]
      }
    ]
  },
  {
    v: "0.1.21",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "The Graveyard.",
    groups: [
      {
        title: "New",
        items: [
          "Characters can die. Fail a third death save (or choose Mark as dead in Edit character) and the app asks how they died. A dead character's sheet turns black and white with a banner and a Revive button.",
          "Dead characters leave your character list and rest in the new Graveyard (a button under your list). Each gets a tombstone with their name, level, species, class, subclass and cause of death. Tap a stone to open the sheet, or press Revive to bring them back at 1 hit point."
        ]
      }
    ]
  },
  {
    v: "0.1.20",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Fewer ways to cheat the action economy, and a smarter roll card.",
    groups: [
      {
        title: "New",
        items: [
          "Attacks now use up your Attack action: one swing for most characters, two with Extra Attack, three or four for a high-level Fighter. When the swings are gone the Action is spent (the off-hand attack with a second Light weapon takes your Bonus Action). Unarmed Strike shares the same limit.",
          "Abilities that spend a tracked use (Rage, Wild Shape, Action Surge, Lucky and so on) now ask first and tell you what they will spend and how many uses are left.",
          "The roll card tags every bonus with where it came from, like Rage +2 or Archery +2, and notes where a reroll changed a die.",
          "You can reroll a single damage die with Heroic Inspiration or Piercer, roll the damage twice and keep the better with Savage Attacker, and reroll a d20 with Heroic Inspiration or Halfling Lucky when you roll a 1. Goblin's Fury of the Small shows up as an extra damage option and has its own use tracker."
        ]
      },
      {
        title: "Changed",
        items: [
          "Abilities that switch on and off now have one button: Activate, then End. The separate power-symbol button is gone.",
          "Unarmed Strike is one attack. Claws, bites, horns, Tavern Brawler and the like replace the plain strike with the better version instead of adding a second row. Only a truly separate attack, like the Shifter's Longtooth, gets its own row.",
          "Level up: once you roll for hit points, the roll is locked in, even if you back out and come back.",
          "The heavy-hit sound is 25% quieter."
        ]
      }
    ]
  },
  {
    v: "0.1.19",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Attack and damage rolls now use your feats, features and species.",
    groups: [
      {
        title: "New",
        items: [
          "Unarmed Strike is now an attack of its own, with the options your character really has: Tabaxi, Khajiit and Leonin claws, Lizardfolk bite, Minotaur horns, Satyr ram, Dhampir bite, Shifter fangs, Tavern Brawler, Unarmed Fighting, and the Altered feat's Natural Weapons.",
          "Archery, Dueling, Great Weapon Fighting, Two-Weapon Fighting, Thrown Weapon Fighting, Close Combat Artillerist, Rage damage and Reckless Attack advantage now change your attack and damage rolls by themselves, and the roll card says where each bonus came from.",
          "Optional extras (a thrown weapon's bonus, Ardling's once-per-turn damage) show up as buttons on the roll card instead of being added for you."
        ]
      },
      {
        title: "Changed",
        items: [
          "The off-hand attack with a second Light weapon no longer adds your ability modifier to damage unless you have Two-Weapon Fighting (or it is negative), as the 2024 rules say.",
          "A Versatile weapon counts as one-handed and as two-handed when your other hand is empty, so Dueling and Great Weapon Fighting both apply to it. If you have both styles, only use the one that matches how you actually hold it."
        ]
      },
      { title: "Fixed", items: ["Action Surge no longer costs an action to use."] }
    ]
  },
  {
    v: "0.1.18",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "One-shot abilities no longer stay on.",
    groups: [
      {
        title: "Fixed",
        items: [
          "Action Surge, Second Wind and other one-shot abilities no longer stay switched on after you use them. Only abilities that last a while (Rage, Wild Shape and similar) get an on/off switch."
        ]
      }
    ]
  },
  {
    v: "0.1.17",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "A fuller rules engine underneath.",
    groups: [
      {
        title: "Changed",
        items: [
          "The effects engine now understands conditions (armor, shield, weapon in hand, attack type, toggles, health), formulas (levels, proficiency, ability scores, steps, if/else), set and better-of rules, advantage, rerolls, bonus dice and resistances.",
          "Unarmored Defense for Barbarian, Monk and Draconic Sorcery now comes from data instead of code. Armor Class results are the same."
        ]
      }
    ]
  },
  {
    v: "0.1.16",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Feats and features now change your numbers.",
    groups: [
      {
        title: "New",
        items: [
          "Effects engine: hit points, Armor Class, speed, initiative, saves and skills are worked out from your features, feats and species instead of being set once. Hearty, Tough, Alert, Defense, Speedy, Scout, Fast Movement, Unarmored Movement, Jack of All Trades, Draconic Resilience, Dwarven Toughness and Northern Toughness now apply.",
          "Existing characters are updated automatically. Tough was already counted; anything newly recognized (for example Hearty) is added on top.",
          "Edit character > Custom bonuses lets you add your own +/- to AC, speed, initiative, hit points, saves, skills and spells, and a screen that shows how HP, AC, speed and initiative are worked out. Tap Speed on the sheet for the same screen.",
          "Setting max HP by hand is kept as an adjustment on top of the calculated number."
        ]
      }
    ]
  },
  {
    v: "0.1.15",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Advanced sheet cleanup; proficiencies are read-only.",
    groups: [
      {
        title: "Changed",
        items: [
          "Armor and weapon training boxes can no longer be ticked by tapping. They show what your class gives you.",
          "Advanced > Rolls, Features and More use the same row style as Play, Spells and Gear. Features is grouped into Class, Species and background, and Feats, with no filter or sort controls.",
          "More: rests and Heroic Inspiration are in one panel, and the duplicate Roll initiative button is gone (use the header)."
        ]
      }
    ]
  },
  {
    v: "0.1.14",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Full-screen sheet choice, Classic sub-tabs, proficiency check boxes.",
    groups: [
      {
        title: "New",
        items: [
          "The sheet style choice is now a full screen with a side-by-side comparison. The swap lives in Edit character instead of the top of the sheet.",
          "The Classic sheet has sub-tabs (Sheet, Features, Spells, Equipment, Notes) instead of one long scroll.",
          "Armor and weapon training are check boxes. Older characters are converted automatically; tools and other training stay as text."
        ]
      }
    ]
  },
  {
    v: "0.1.13",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Everything for a character now lives on the Character screen.",
    groups: [
      {
        title: "New",
        items: [
          "Gear and Spells are no longer bottom tabs. The bottom bar is just Character and Rules.",
          "First time you open a character you pick a sheet style: Classic (the printed 2024 sheet on one page, recommended if it is familiar) or Advanced (tabs, Play Mode, loadouts, turn tracking). Switching later asks you to confirm.",
          "Classic now holds your spells and equipment on the same page, and has a search bar for skills, features, spells and items.",
          "Advanced sheet tabs: Play, Spells, Gear, Rolls, Features, More (tools and notes together)."
        ]
      }
    ]
  },
  {
    v: "0.1.12",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Loadouts and a new Gear screen for the Advanced sheet.",
    groups: [
      {
        title: "New",
        items: [
          "Advanced sheet > Gear is rebuilt: a status strip (carrying and attunement), saved loadouts, and your worn gear as rows. The Classic sheet keeps the doll.",
          "Loadouts remember what you are wearing and holding. Tapping one shows a preview of what changes and your new AC. Nothing changes until you press Equip loadout.",
          "Death saves, the hotbar and the Great Weapon Master switch now sit on Play Mode."
        ]
      },
      {
        title: "Removed",
        items: ["The Combat sub-tab on the Advanced sheet. Play Mode does everything it did."]
      }
    ]
  },
  {
    v: "0.1.11",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "One look for lists (first batch of the visual overhaul).",
    groups: [
      {
        title: "Changed",
        items: [
          "Attacks, your spell list, every pick list (spells, feats, weapon mastery, options, conditions) and the level-up New this level step now share the Play Mode look: icon tile, name, small caption, detail line, status and buttons on the right.",
          "Feats are a list instead of a card grid. Ones you cannot take yet are dimmed with the reason underneath.",
          "Section headings use one style everywhere."
        ]
      }
    ]
  },
  {
    v: "0.1.10",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Randomize on every choice screen.",
    groups: [
      {
        title: "New",
        items: [
          "Every class-choice screen (subclass, fighting style, expertise, weapon mastery, tool and option picks, cantrips, spells) has a Randomize button that fills just that screen. It works in creation and in level-up."
        ]
      }
    ]
  },
  {
    v: "0.1.9",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "Creation fixes.",
    groups: [
      {
        title: "Fixed",
        items: [
          "Surprise me now scrolls the chosen class, species or background into view.",
          "You can no longer continue past the cantrips step without picking them all. A Randomize cantrips button fills them in.",
          "The Update now bar no longer covers the page header while it is showing."
        ]
      }
    ]
  },
  {
    v: "0.1.8",
    date: "2026-10-29",
    stage: "Pre-build",
    blurb: "New look for character creation.",
    groups: [
      {
        title: "New",
        items: [
          "Creation has a chapter rail on the left and a live character sheet on the right (laptops). HP, Armor Class, speed, a radar of your ability scores, proficiencies, spells and features update as you choose. Phones show the same sheet under the chapter.",
          "Every class, species and background has its own emblem instead of a letter. Names without a drawing show a monogram. Your own uploaded portrait still replaces the emblem.",
          "The accent colour, the falling particles (leaves, forge sparks, snow, stars and more) and a short colour wash follow whatever you are looking at. Settings > Character creation effects turns them off; the system Reduce motion setting turns them off too.",
          "Point buy joins Standard array, Suggested and Roll 4d6 on the Ability Scores step: 27 points, scores 8 to 15, with + and - on each score. Rolls pop in one by one.",
          "Backgrounds say how they fit the class you picked: which increases hit its primary ability and which skills are already on its list.",
          "Finishing a character stamps a wax seal over the new sheet."
        ]
      }
    ]
  },
  {
    v: "0.1.7",
    date: "2026-10-28",
    stage: "Pre-build",
    blurb: "Play Mode redesign and interactive rolls.",
    groups: [
      {
        title: "New",
        items: [
          "Play Mode now follows the laptop design: sections rail, list with a one-line summary under every ability (to-hit, damage or save DC, range), a detail panel and a roll log. Phones get the same list in one column.",
          "Only the weapon in your hand can attack. Swap weapon is a Bonus Action that picks a different one from your bag. Items shows only things you can use now.",
          "Feats are their own group. A feat with several benefits (Lucky, War Caster) opens into a submenu of its abilities. Lucky now tracks Luck Points.",
          "Rolls wait for a tap. A switch in the corner picks Disadvantage, Normal or Advantage and rolls two dice. After the attack you roll damage with a second tap.",
          "Add-ons appear on the roll screen and can be ignored: Lucky advantage before a d20, Primal Strike (+1d8, once per turn) after a weapon hit, Chalice on healing spells while Starry Form is on, and a Luminous Arrow attack for Starry Form.",
          "Keyboard shortcuts for laptops (/ search, J and K move, Enter use, N next turn, 1 2 3 spend Action, Bonus Action, Reaction). Settings > Keyboard shortcuts turns them off."
        ]
      }
    ]
  },
  {
    v: "0.1.6",
    date: "2026-10-28",
    stage: "Pre-build",
    blurb: "Play Mode.",
    groups: [
      {
        title: "New",
        items: [
          "Play Mode, the first sub-tab on the Advanced sheet: one list of attacks, spells, features and items grouped by Action, Bonus Action, Reaction, Other and Passive. Each row has an icon in its action's colour. Buttons dim when you have no action, reaction or spell slot left; tap a dimmed button to see why.",
          "A Show row with checkboxes for Features, Attacks, Spells, Items and Standard actions (Dodge, Dash, Disengage, Help, Hide, Influence, Ready, Search, Study, Utilize, Grapple, Shove, Opportunity Attack and more). Standard actions are off by default.",
          "Level progression strip, shown while Features is checked. Tap a level to see what it gives.",
          "Full-screen dice roll with special effects for a natural 20 and a natural 1. Settings > Roll animation: Full, Crits only or Off. It calms down if your device asks to reduce motion.",
          "The turn tracker is now on by default. Healing and Superior Healing style potions roll their healing when used from Play Mode."
        ]
      },
      {
        title: "Changed",
        items: ["\"Always on\" is now \"Passive\" in the Combat tab."]
      }
    ]
  },
  {
    v: "0.1.5",
    date: "2026-10-28",
    stage: "Pre-build",
    blurb: "Active abilities.",
    groups: [
      {
        title: "New",
        items: [
          "Turn on an ability (Starry Form, Rage and so on) from its detail on the Combat tab. It shows as an Active chip on your sheet until you turn it off or take a rest. The app only tracks that it is on; it does not apply its effects for you yet.",
          "Hotbar buttons are now bookmarks: tap to add (the bookmark fills with a pop and the new slot appears), tap again to remove. The same small pop plays when you prepare a spell, favorite something in the picker or turn an ability on."
        ]
      },
      {
        title: "Fixed",
        items: [
          "The XP bar and the numbers now agree. The bar always showed progress through your current level (25,000 XP at level 7 is 2,000 of 11,000, so 18%) while the text showed the total; the dialog and sheet now say which is which.",
          "At level 20 the level dialog no longer offers to level up to 21."
        ]
      }
    ]
  },
  {
    v: "0.1.4",
    date: "2026-10-27",
    stage: "Pre-build",
    blurb: "New Character tab and level-up.",
    groups: [
      {
        title: "New",
        items: [
          "Character tab with Combat, Rolls, Features, Tools and Notes. Combat shows what you can do this turn, filtered by Action, Bonus Action or Reaction. Things you cannot use right now are greyed out; tap one to see why.",
          "Tools: optional turn tracker, concentration prompts, initiative, Heroic Inspiration, rests, trackers, conditions and the dice tray.",
          "Classic character sheet (new default): one page laid out like the printed 2024 sheet. The tabbed sheet is now the Advanced sheet; switch any time in Settings or at the top of the sheet.",
          "New look for the sheet: your level is a wax seal with an XP ring (tap it for XP and level up), and your armor shield gets sturdier as AC rises: cloth, leather, wood, steel, banded steel, mithral, then gold.",
          "Spells page redone as a clean list with gem spell slots. Removing a spell or feat now asks \"Are you sure?\" first.",
          "Bag is now a list with each item's weight and a carrying total against your Strength limit (weights from the SRD; items with no listed weight are left out). Coins use coin pictures.",
          "Dark theme recoloured to candlelight with a warm red accent. Fixed menus and buttons replaying their animations on every tap, and the page shifting sideways when a menu opened. Fixed feats with a choice in brackets, like Magic Initiate (Cleric), saying they had no rules data.",
          "Laptop layout: tabs move to a rail on the left and the classic sheet spreads into columns.",
          "Level and XP bar at the top of the sheet (tap to add XP or level up). Tap Armor Class to see and change its bonuses.",
          "Download PDF now fills in the official 2024 character sheet.",
          "Subclass list shows a one-line description of each subclass. The Add a feat button only shows on the Feats list.",
          "Choosing a subclass opens a full page you scroll to read: every feature by level, its own colour and seal. Tap Choose at the bottom.",
          "Hit points now react when you are hit or healed, with sounds. Calm mode (Settings) keeps it quiet.",
          "Level up with XP or milestones, see every new feature first, and feats now apply their ability increases and Tough hit points. Origin feats can be taken at any feat level, and you can make a custom background."
        ]
      }
    ]
  },
  {
    v: "0.1.3",
    date: "2026-10-23",
    stage: "Pre-build",
    blurb: "DM editor.",
    groups: [
      {
        title: "New",
        items: [
          "DM editor on the main menu (PIN protected): edit or add species, classes, subclasses, backgrounds, feats, spells, weapons, items and rules.",
          "Every new entry starts from a template shaped like the real data, so it fits the game.",
          "Export your changes, then fold them into the locked rules so every player gets them in one update."
        ]
      }
    ]
  },
  {
    v: "0.1.2",
    date: "2026-10-23",
    stage: "Pre-build",
    blurb: "Tester build. A new way to pick your species.",
    groups: [
      {
        title: "New",
        items: [
          "Species picker redone: portrait cards you tap open. Sort by A to Z, Source or Favorites first, filter by source, and search by name. Star a species to keep it near the top.",
          "Add your own image to any species (Add image inside the card). It is shrunk and kept on this device only, and it is included when you make a full backup.",
          "Everything a species gives you is on its card, each ability tagged Passive (always on) or Active (an action or limited uses). Tap an ability to read the book text.",
          "Choices are now big tap-able tiles inside the card (dragon color, elf lineage, skills and so on), with the full rules text for your pick right under them.",
          "Choices that belong to a later level (like the Aasimar transformation at level 3) are no longer asked at character creation; the abilities show a Level tag."
        ]
      },
      {
        title: "Good to know",
        items: [
          "The Passive/Active tags and usage lines are the app's reading of the text and can be wrong for oddly written species. The ability text itself is word for word from the rules file.",
          "Tapping a species card also picks it. Tap it again to fold it up; your pick stays."
        ]
      }
    ]
  },
  {
    v: "0.1.1",
    date: "2026-10-23",
    stage: "Pre-build",
    blurb: "Tester build. HP, gear and bug-fix update.",
    groups: [
      {
        title: "New",
        items: [
          "Resistance and vulnerability in the HP box: enter 10, pick Resistant, tap Damage, and 5 is taken. Vulnerable doubles it. A preview shows the result.",
          "Your character figure on the Gear tab now shows what you wear: one marker per slot (head, neck, back, body, hands, rings, belt, feet, main hand, ranged, off hand). Fancier art per item comes later.",
          "The Cloak slot is now called Back and also takes a backpack."
        ]
      },
      {
        title: "Fixed",
        items: [
          "The HP box now opens at the top of the screen, so the phone number pad no longer covers the buttons.",
          "A stack of identical items (like 2 daggers) can now fill more than one slot, one copy each, instead of moving the single copy around."
        ]
      }
    ]
  },
  {
    v: "0.1.0",
    date: "2026-10-23",
    stage: "Pre-build",
    blurb: "First tester build. Played by Caleb and one player; expect rough edges.",
    groups: [
      {
        title: "New",
        items: [
          "Tap the health bar to change HP. Damage, heal and temp HP live behind it now.",
          "The health bar changes as you get hurt: colour slides green to red, cracks appear, and it pulses when you are low.",
          "Dark Tome look: warm dark theme with gold, framed panels and Cinzel headings. Light theme is now Parchment and Ink.",
          "Button animations: press, hover glow, pulse, and an active-tab marker.",
          "Button sounds and a light buzz, made in the app itself (no downloads, works offline).",
          "Settings is now one tap from any screen (gear in the top bar) and has sections: Appearance, Sound and feel, Play, Accessibility, Data and backups, About.",
          "This changelog."
        ]
      },
      {
        title: "Also in this build",
        items: [
          "Glossary on the Rules tab: browse classes, subclasses, progression tables, spells, conditions, items and more.",
          "Phone launch QR code fixed (it did not scan before).",
          "Guided character creation, level-up, SRD 5.2 content, attacks and hotbar, bag grid, short and long rests.",
          "Works offline once loaded. Characters are stored on your device only."
        ]
      },
      {
        title: "Known rough edges",
        items: [
          "Sounds and buzz are untested on iPhone. iPhones do not support the buzz at all.",
          "No automated test suite yet, so regressions are caught by hand.",
          "Back up your characters now and then (Settings > Data and backups). They live only on this device."
        ]
      }
    ]
  }
];
