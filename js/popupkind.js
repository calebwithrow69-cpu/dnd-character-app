// Popup law. Every window the app opens is one of three kinds, and the kind decides how it looks and where it sits:
//   sheet   - choosing or acting (More, tools, pickers, editors): a bottom sheet on phones, a centred panel on wide screens.
//   dialog  - only "Are you sure?" and one-time notices that need an answer: always centred, small, never a sheet.
//   overlay - rolls (the roll card, #rcard, outside this system) and full-screen effects (level up, death), never a modal.
// A new modal type must be listed here; tests/popups.test.mjs fails when a case in views/modals.js is in neither list.
// ASCII only.

export const DIALOG = [
  "confirmDelete", "confirmAsk", "confirmClass", "confirmRemove", "confirmUse", "scribeConfirm", "tourAsk", "nbDiscard",
  "delevel", "swLeave", "revive", "died", "lootConfirm", "resetApp", "debugOn", "loadoutEquip"
];
export const SHEET = [
  "restoreGuide", "helpIntro", "help", "homeMenu", "more", "restPick", "status", "statusCfg", "tool", "quickEdit", "allTools", "detail",
  "subclass", "ac", "tile", "swap", "area", "matCost", "spCompare", "spFilter", "spList", "scribe", "spPrep", "spLoadPrev", "picker",
  "install", "storage", "trash", "customBg", "levelMenu", "cxShop", "applySpell", "stdFlow", "castFlow", "cast", "item", "itemMenu",
  "hotbarAdd", "shopItem", "jump", "phys", "sheetLayout", "spListFilter", "ftFilter", "shopFilter", "shopLists", "shopListName", "wallet",
  "pack", "stash", "build", "buildSave", "buildRename", "buildExport", "buildImport", "loadout", "loadoutMenu", "loadoutRename", "featPick", "summons", "summon", "summonAdd",
  "loadoutExport", "loadoutImport", "loadoutSave", "slot", "shortRest", "clsSummary", "planned", "longRest", "restDone", "conditions",
  "effect", "statFx", "combatSummary", "resource", "breakdown", "edit", "dmRow", "dmCreature", "dmSend", "dmMon", "dmCamps", "dmCampName",
  "dmPc", "dmRules", "dmInit", "dmQuick", "dmScreen", "dmEdit", "dmFights", "settings", "changelog", "badges", "levelUp", "whatsNew", "contentUpdate",
  "hp", "slots", "nbLink", "osGuide", "usePick", "strike", "drink", "itemUse", "itemSetup"
];
export const popupKind = type => DIALOG.includes(type) ? "dialog" : "sheet";
