// Hints: one-time bubbles over the parts of this app that are new to a D&D sheet. Each is shown once,
// until "Got it", and can be switched back on in Settings. State: localStorage dnd-hints-v1 {id: time}.
// The bubble lives in #hint-root, outside #app. Content is in HINTS (not copy-linted). ASCII only.

const KEY = "dnd-hints-v1";
// where = screen the hint belongs to; sel = first visible match; wideSel/wideBody = laptop wording (1100px and up).
export const HINTS = [
  { id: "cap", where: "*", sel: '[data-a="helpOpen"]', title: "Hints", body: "Tap the cap any time to see a hint for what is on screen, even one you have seen." },
  { id: "quick", where: "sheet", sel: ".hubbtn", wideSel: ".hubfan", title: "More",
    body: "More lists your top tools, plus Plan, Manage and Settings. Configure picks which tools sit here.",
    wideBody: "Always open at the side: dice, conditions, rest, hit points. Configure picks which tools sit here." },
  { id: "effects", where: "sheet", sel: ".condbar", title: "Active effects",
    body: "Add conditions, spell effects and drains. Tap a chip to read what it changes or to end it." },
  { id: "hotbar", where: "sheet", sel: ".hotbar-panel, .hb-slim", title: "Favorites",
    body: "Pin attacks, spells and items here. One tap uses them." },
  { id: "loadouts", where: "sheet", sel: '[data-a="loadoutsMenu"]', title: "Loadouts",
    body: "Save what you wear and hold as a set, browse shop kits, import a code. Swapping shows a preview first." },
  { id: "trackers", where: "sheet", sel: ".trkpanel", title: "Trackers",
    body: "Limited uses and when they reset. Tap a pip to spend one. Rests refill them." }
];

HINTS.splice(0, 0,
  { id: "subtabs", where: "sheet", sel: ".classic .subtabs", title: "Sheet sections",
    body: "Play, Sheet, Features, Spells for casters, and Gear. On a phone, swipe sideways to switch." },
  { id: "status", where: "sheet", sel: ".statcard", title: "Status card",
    body: "AC, HP, speed and initiative. Scroll down and AC and HP stay pinned under the header." },
  { id: "hpbar", where: "sheet", sel: '[data-a="openHp"]', title: "Hit points",
    body: "Tap the bar for damage, healing or temporary HP. At 0 HP it becomes the death save bar." });
HINTS.push(
  { id: "playsort", where: "sheet", sel: ".pm-top .psm", title: "Sort and show",
    body: "Sort by type, level or uses left. Favorites stay on top. Choose which sources appear." },
  { id: "playview", where: "sheet", sel: ".pvseg", title: "One list at a time",
    body: "Action, Bonus, Reaction, Spells or More. Each shows only its own rows." },
  { id: "playdetail", where: "sheet", sel: ".pm-side .det", title: "Details",
    body: "Select a row to read it here. Your last rolls are listed underneath." },
  { id: "playturn", where: "sheet", sel: ".pm .tracker", title: "Turn tracker",
    body: "Start combat begins round one. Action, Bonus and Reaction mark as you use them, and Next turn clears them." },
  { id: "slots", where: "sheet", sel: ".pm-rail .pips .pip, .pm-slots .pips .pip", title: "Spell slots",
    body: "Tap a gem to spend a slot or give it back." },
  { id: "rests", where: "sheet", sel: '[data-a="openShortRest"]', title: "Rests",
    body: "Short rest spends hit dice. Long rest refills HP, slots and trackers, then offers changes." },
  { id: "shop", where: "sheet", sel: '.shopban[data-a="openShop"]', title: "Shop",
    body: "Spend gold on gear. Price and weight show before you buy. Discover suggests kits and gear for your class." },
  { id: "glossary", where: "sheet", sel: '.shopban[data-a="openGlossary"]', title: "Spell glossary",
    body: "Browse every spell. Open one to read it, then learn it or bookmark it. Compare up to three side by side." },
  { id: "nbLevel", where: "notes", sel: ".nb-level", title: "Note level",
    body: "Writing earns badges and levels. Length is counted in words." },
  { id: "nbSort", where: "notes", sel: ".nb-sort", title: "Sort notes",
    body: "Sort by newest, oldest or title. Categories sit above." },
  { id: "glTabs", where: "rules", sel: "#gl-tabs", title: "Rule categories",
    body: "Switch between spells, items, feats, classes and conditions. Search covers all of them." },
  { id: "backup", where: "home", sel: ".hbk, .libbar", title: "Backups",
    body: "Back up saves every character, note and campaign to one file. Do it before clearing browser data." }
);

HINTS.push(
  { id: "sheetLayout", where: "sheet", sel: '.shopban[data-a="slOpen"]', title: "Sheet layout",
    body: "Pick a preset, then reorder or hide blocks. It applies to every character on this device.",
    wideBody: "Pick a preset, then drag blocks between two columns, switch Full or Half, or hide them. It applies to every character on this device." },
  { id: "statfx", where: "sheet", sel: ".fxm", title: "Changed numbers",
    body: "A red or green arrow means an effect changed this number. Tap it to see which." },
  { id: "death", where: "sheet", sel: "#dbar", title: "Death saves",
    body: "Roll the d20 or tap a slot. Fail is left, Pass is right. Heal brings you back." },
  { id: "abSkills", where: "sheet", sel: ".abtg, .skg", title: "Abilities and skills",
    body: "Tap a score, save or skill to roll. Tap the dot to change proficiency." },
  { id: "jump", where: "sheet", sel: ".jumpbtn:not([hidden]), .jumpbtn-i", title: "Search and jump",
    body: "Type to find a tab, tool, skill, feature, spell or item. Enter opens the top result. Edit character is a result too." },
  { id: "ftTabs", where: "sheet", sel: ".ft-tabs", title: "Feature shelves",
    body: "Class, subclass, species and feats each have a shelf. Saved holds your bookmarks." },
  { id: "ftSort", where: "sheet", sel: ".shop-sortbtn[data-a=\"ftFilterOpen\"]", title: "Group and filter",
    body: "Group by source or level, sort, show only actions or limited-use, or show upcoming features." },
  { id: "ftStar", where: "sheet", sel: ".ft-star", title: "Bookmark",
    body: "Star a feature to keep it on the Saved shelf. This is separate from Favorites." },
  { id: "plannerOpen", where: "sheet", sel: '.shopban[data-a="plannerOpen"]', title: "Build planner",
    body: "Choose feats, subclass and spells for levels ahead. Level-up opens with your picks filled in." },
  { id: "plTabs", where: "sheet", sel: '.pl-tabs[aria-label="Planner views"]', title: "Plan and Builds",
    body: "Plan is this character's future levels. Builds holds saved plans, shared codes and presets." },
  { id: "plChips", where: "sheet", sel: ".plpage .plchip", title: "Level cards",
    body: "One card per level. Green is chosen, amber is partly chosen, grey is open, red is no longer valid. Tap a card to edit it." },
  { id: "bldTabs", where: "sheet", sel: '.pl-tabs[aria-label="Build lists"]', title: "Saved and preset builds",
    body: "Mine holds builds you saved or imported. Browse lists presets. Apply fills the plan, and invalid steps are listed first." },
  { id: "shopViews", where: "sheet", sel: '.shop-views[aria-label="Shop view"]', title: "Shop views",
    body: "Discover suggests kits and gear. Browse is the full stock, Cart is checkout, Lists holds wish lists." },
  { id: "ldTabs", where: "sheet", sel: '.shop-views[aria-label="Loadouts"]', title: "Loadout tabs",
    body: "My Loadouts holds your saved sets, Browse lists shop kits, Imported holds codes and files you loaded." },
  { id: "shopSearch", where: "sheet", sel: ".shop-find .search", title: "Search",
    body: "Finds items even with a typo. Try a few letters of the name." },
  { id: "shopSort", where: "sheet", sel: ".shop-sortbtn", title: "Sort and filter",
    body: "Sort by price, weight or name. Show only Affordable, Wishlist, Light or In cart. Proficient limits the shop to gear you are trained in." },
  { id: "shopKits", where: "sheet", sel: '.shelf [data-cat="Loadouts"]', title: "Loadouts",
    body: "Ready-made kits. Buy everything you lack or pick items, then equip as a separate step." },
  { id: "shopTap", where: "sheet", sel: ".shopitem .k-main", title: "Item page",
    body: "Tap an item for its stats, weight, attunement and what it does to your load." },
  { id: "shopAdd", where: "sheet", sel: '.shopitem [data-a="shopAdd"]', title: "Add to cart",
    body: "Nothing is spent until you check out. Change amounts in the cart." },
  { id: "shopHeart", where: "sheet", sel: ".shopitem .heart", title: "Wish list",
    body: "Save an item for later. Lists belong to this character, and you can keep up to 8." },
  { id: "cartBar", where: "sheet", sel: ".cartbar", title: "Your cart",
    body: "Count, total and what is left. Checkout opens the cart." },
  { id: "cartLines", where: "sheet", sel: ".cartline", title: "Cart lines",
    body: "Change the amount, remove a line, or save it for later." },
  { id: "cartSum", where: "sheet", sel: ".cartsum", title: "Before you pay",
    body: "Shows your coins after checkout, the weight you add and any attunement or encumbrance flags." },
  { id: "cartGo", where: "sheet", sel: ".cs-go", title: "Check out",
    body: "Takes the coins and adds everything to your bag. Undo is on the message that follows." },
  { id: "lists", where: "sheet", sel: ".lv-tabs", title: "Wish lists",
    body: "Make named lists, sort each by name, price or weight, and add a whole list to the cart." },
  { id: "wallet", where: "sheet", sel: ".cgear .wallet .purse", title: "Coins",
    body: "Tap to add or spend any coins in one go. Combine coins merges them into the fewest." },
  { id: "encumb", where: "sheet", sel: ".wbar .chipbtn", title: "Encumbrance",
    body: "Weight against your carrying capacity, set by Strength and size. Apply puts the Encumbered penalties on this character." },
  { id: "equipped", where: "sheet", sel: ".cg-slots", title: "Equipped",
    body: "Tap a slot to wear or swap an item." },
  { id: "bagFilters", where: "sheet", sel: ".cg-filters", title: "Bag filters",
    body: "Narrow the bag to equipped, consumables, attunement or heavy items." }
);

HINTS.push(
  { id: "spIcons", where: "sheet", sel: ".k-row .spi", title: "Spell icons", body: "The numeral is the spell level and the ring is a cantrip. The school sets the color and lettering." },
  { id: "spPrepare", where: "sheet", sel: '[data-a="spPrepOpen"]', title: "Prepare spells", body: "Count against your limit, All and None, search, and saved loadouts." },
  { id: "spEdit", where: "sheet", sel: '[data-a="spEditToggle"]', title: "Edit list", body: "Shows the remove buttons. Tap again to hide them." },
  { id: "spFilter", where: "spgl", sel: '[data-a="spFilterOpen"]', title: "Filter and sort", body: "Narrow by school, role, area shape, damage, saving throw and casting time." },
  { id: "spLevels", where: "spgl", sel: ".sblv", title: "Spell levels", body: "Numerals are spell levels. The ring is cantrips." },
  { id: "spHeart", where: "spgl", sel: ".sprow .heart", title: "Bookmark", body: "Heart a spell to keep it on the Bookmarks shelf for later." },
  { id: "spLists", where: "spgl", sel: '[data-a="spTab"][data-tab="lists"]', title: "Premade lists", body: "Themed spell lists for your class. Preview first, then add what fits your level." },
  { id: "spGroup", where: "sheet", sel: '[data-a="spListFilterOpen"]', title: "Group spells", body: "Group your list by level, school or prepared." },
  { id: "spScribe", where: "sheet", sel: '[data-a="spScribeOpen"]', title: "Scribe spells", body: "Copy a spell into your spellbook from a scroll or another book. Cost and time show before you commit." },
  { id: "spRitual", where: "sheet", sel: '[data-a="castRitual"]', title: "Ritual casting", body: "Cast a ritual spell from your spellbook without preparing it or using a slot." },
  { id: "spSlots", where: "sheet", sel: ".slotchips", title: "Spell slots", body: "Tap a level to spend a slot. Adjust shows a gem per slot to fix a miscount." },
  { id: "spCmp", where: "spgl", sel: ".cmpbtn", title: "Compare", body: "Mark up to three spells, then compare them side by side." },
  { id: "spArea", where: "spgl", sel: ".areahit", title: "Area diagrams", body: "Underlined areas open a 5-foot grid. Switch between square and hex." }
);

HINTS.push(
  { id: "dmTabs", where: "dm", sel: ".dmview nav.tabs", title: "DM sections", body: "Combat sets up and runs the fight. Party keeps your players." },
  { id: "dmInit", where: "dm", sel: '[data-a="dmRollInit"]', title: "Initiative", body: "Rolls for every creature, then Start begins round one." }
);

const wideNow = () => typeof matchMedia === "function" && matchMedia("(min-width:1100px)").matches;
export function hintState() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; }
}
// Off on a new device; a device that already saw hints keeps them until switched off.
export const hintsOn = prefs => !!prefs && (prefs.hints === true || (prefs.hints === undefined && hintsSeenCount() > 0));
export function hintMark(id) { const s = hintState(); s[id] = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* not kept */ } }
export function hintsReset() { try { localStorage.removeItem(KEY); } catch (e) { /* nothing to clear */ } }
export const hintsSeenCount = () => Object.keys(hintState()).length;
export function hintsLeft() { const s = hintState(); return HINTS.filter(h => !s[h.id]).length; }

const visible = sel => [...document.querySelectorAll(sel)].find(el => { const r = el.getBoundingClientRect(); return (el.offsetParent !== null || getComputedStyle(el).position === "fixed") && r.width > 4 && r.height > 4; }) || null;
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 64 && r.top < innerHeight - 74 && r.right > 0 && r.left < innerWidth; };
const hintAt = (h, wide) => { const el = visible(wide && h.wideSel ? h.wideSel : h.sel); return el ? { hint: h, el, body: wide && h.wideBody ? h.wideBody : h.body } : null; };
const onScreen = (h, screen) => h.where === screen || h.where === "*";
// The first unseen hint for this screen: one whose target is in view first, else one further down the page.
export function nextHint(screen, skip) {
  const s = hintState(), wide = wideNow();
  let far = null;
  for (const h of HINTS) {
    if (!onScreen(h, screen) || s[h.id] || h.id === skip) continue;
    const n = hintAt(h, wide);
    if (!n) continue;
    if (inView(n.el)) return n;
    if (!far) far = n;
  }
  return far;
}
// The cap button: a hint that is on screen right now, found or not. Repeated taps move through them.
let forceN = 0;
export function forceHint(screen) {
  const wide = wideNow(), list = HINTS.filter(h => onScreen(h, screen) && h.id !== "cap").map(h => hintAt(h, wide)).filter(n => n && inView(n.el));
  const cap = HINTS.find(h => h.id === "cap"), c0 = hintAt(cap, wide);
  if (!list.length && c0) list.push(c0);
  if (!list.length) return false;
  const i = forceN++ % list.length, pick = list[shown && list[i].hint.id === shown ? (i + 1) % list.length : i];
  showHint(pick, true);
  return true;
}
let screenOf = () => "";
export function hintScreenGetter(fn) { screenOf = fn; }

let shown = null;
const root = () => document.getElementById("hint-root") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "hint-root" }));
export function hintShownId() { return shown; }
// True when the bubble on screen belongs to somewhere the player has left: another screen, or its target is gone.
// A target that is only scrolled out of view is not stale (the chase logic handles that).
export function hintStale(screen) {
  if (!shown) return false;
  if (!anchor) return true;
  if (!onScreen(anchor.hint, screen)) return true;
  return !(anchor.el && anchor.el.isConnected) && !visible(anchor.sel);
}
export function clearHint() { shown = null; anchor = null; stopChase(); const r = document.getElementById("hint-root"); if (r) r.innerHTML = ""; }
function zoomOf() { const e = root(); const k = e && e.offsetWidth ? e.getBoundingClientRect().width / e.offsetWidth : 1; return k > 0.2 && k < 5 ? k : 1; }
const CHASE_MS = 3000;
let chaseTimer = 0, chaseReady = false;
function stopChase() { clearTimeout(chaseTimer); chaseTimer = 0; chaseReady = false; }
// The hint's target was scrolled away. After a short wait the bubble hops to the next unseen hint that is on screen.
function startChase() {
  if (!anchor) return;
  if (chaseReady) { hop(); return; }
  if (!chaseTimer) chaseTimer = setTimeout(() => { chaseTimer = 0; chaseReady = true; hop(); }, CHASE_MS);
}
function hop() {
  if (!anchor) return;
  const n = nextHint(screenOf(), anchor.hint.id);
  if (n && inView(n.el)) { stopChase(); showHint(n); }
}
let anchor = null; // { hint, sel } of the bubble on screen; it follows its element while the page scrolls
function place() {
  if (!anchor) return;
  const ring = document.querySelector("#hint-root .hint-ring"), b = document.getElementById("hint-bubble");
  if (!ring || !b) return;
  const el = anchor.el && anchor.el.isConnected ? anchor.el : visible(anchor.sel);
  const r = el ? el.getBoundingClientRect() : null, vw = innerWidth, vh = innerHeight;
  // The header stays on screen, so a button in it is never scrolled away (on a phone it ends above the 56px line).
  const off = !r || (r.bottom < 56 && !el.closest(".topbar")) || r.top > vh - 60 || r.right < 0 || r.left > vw;
  ring.style.display = b.style.display = off ? "none" : "";
  if (off) { startChase(); return; }
  stopChase();
  anchor.el = el;
  const k = zoomOf(), w = Math.min(300, vw - 24);
  ring.style.left = Math.round((r.left - 4) / k) + "px"; ring.style.top = Math.round((r.top - 4) / k) + "px";
  ring.style.width = Math.round((r.width + 8) / k) + "px"; ring.style.height = Math.round((r.height + 8) / k) + "px";
  b.style.width = Math.round(w / k) + "px";
  const h = b.offsetHeight * k, cx = r.left + r.width / 2;
  const left = Math.max(12, Math.min(vw - w - 12, cx - w / 2));
  const below = r.bottom + 14 + h <= vh - 70 || r.top - 14 - h < 8;
  const top = below ? Math.min(r.bottom + 14, vh - h - 70) : r.top - 14 - h;
  b.style.left = Math.round(left / k) + "px"; b.style.top = Math.round(Math.max(8, top) / k) + "px";
  b.style.setProperty("--ax", Math.round(Math.max(18, Math.min(w - 18, cx - left)) / k) + "px");
  b.classList.toggle("up", !below);
}
let moving = 0;
export function moveHint() { if (!anchor || moving) return; moving = requestAnimationFrame(() => { moving = 0; place(); }); }
export function showHint({ hint, el, body }, forced) {
  shown = hint.id; stopChase();
  const wide = wideNow();
  anchor = { hint, el, sel: wide && hint.wideSel ? hint.wideSel : hint.sel };
  root().innerHTML = `<div class="hint-ring enter"></div>
    <div class="hint-bubble enter" id="hint-bubble" role="note" aria-label="Hint: ${hint.title}">
      <div class="hint-hd"><span class="hint-ic"><img src="assets/hint-cap.png" alt="" width="22" height="15"></span><h3><span>Hint:</span> ${hint.title}</h3></div><p>${body}</p>
      <div class="hint-act"><button class="linkbtn" data-a="hintsOff">Turn off hints</button><span class="grow"></span><button class="btn sm pri" data-a="hintDone" data-id="${hint.id}">Got it</button></div>
    </div>`;
  place();
}
