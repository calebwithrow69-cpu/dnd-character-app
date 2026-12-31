// Offline support.
// - App files: one complete, versioned copy per release. A new release is
//   downloaded whole in the background (never mixing old and new files),
//   then the page applies it: automatically at launch, or with one tap on
//   the "Update ready" banner if the app is already open.
//   => Bump CACHE_VERSION on EVERY code/style change, or players won't get it.
// - Rules data (data/*.json): network first when online, cache when not.
//   Those update live without a version bump.
// - Google Fonts: cached the first time they load, so offline keeps the look.
const CACHE_VERSION = "v336";
const SHELL = "shell-" + CACHE_VERSION;
const FONTS = "fonts-v1";

const SHELL_FILES = [
  "js/prepsrule.js",
  "./", "index.html", "manifest.json", "css/styles.css",
  "js/app.js", "js/tvfx.js", "js/tvstage.js", "js/dmimages.js", "js/loadouts.js", "js/views/loadouts.js", "js/views/planner.js", "js/builds.js", "js/views/builds.js", "js/xpprev.js", "js/unlocks.js", "js/notefx.js", "js/dmattacks.js", "js/monfx.js", "js/views/statblock.js", "js/views/dmrun.js", "js/views/dmsetup.js", "js/richdoc.js", "js/richedit.js", "js/duration.js", "js/effectrows.js", "js/combatstats.js", "js/levelfx.js", "js/data.js", "js/store.js", "js/rules.js", "js/dice.js", "js/ui.js", "js/gear.js", "js/progression.js", "js/crypt.js", "js/spells.js", "js/install.js", "js/choices.js", "js/subclassspells.js", "js/views/trackers.js", "js/rest.js", "js/rulesets.js", "js/templates.js", "js/views/start.js", "js/views/rulesets.js", "js/equipment.js", "js/qr.js", "js/sfx.js", "js/motion.js", "assets/sfx/ui-tap.wav", "assets/sfx/ui-tick.wav", "assets/sfx/ui-pip.wav", "assets/sfx/ui-tab.wav", "assets/sfx/ui-back.wav", "assets/sfx/ui-confirm.wav", "assets/sfx/ui-warn.wav",  "js/changelog.js", "js/species.js", "js/speciesfit.js", "js/glossary.js", "js/views/glossary.js", "js/contentupdate.js", "js/markdown.js", "js/notes.js", "js/notetemplates.js", "js/kv.js", "js/prefsdata.js", "js/milestones.js", "js/notespdf.js", "js/views/notes.js", "js/views/contentupdate.js", "js/portraits.js", "js/dm.js", "js/creation.js", "js/pdf.js", "js/refpdf.js", "js/summons.js", "js/summonactions.js", "js/views/summons.js", "js/views/feats.js", "js/featfx.js", "js/combat.js", "js/subtone.js", "js/shield.js", "js/weights.js", "js/views/subclass.js", "js/views/swapboard.js", "js/views/castflow.js", "js/stdactions.js", "js/interactions.js", "js/dmpack.js", "js/backup.js", "js/montrack.js", "js/magic.js", "js/itemactions.js", "js/views/magicview.js", "js/views/usewin.js", "js/views/stdflow.js", "js/deathsave.js", "js/views/deathbar.js", "js/skillicons.js", "js/swipe.js","js/views/profs.js", "js/views/classic.js", "js/hpbar.js", "js/views/character.js", "js/views/play.js", "js/play.js", "js/rollstage.js", "js/rollcard.js", "js/rollfx.js", "js/damagetypes.js", "js/riders.js", "js/emblems.js", "js/cxfx.js", "assets/sfx/hit.mp3", "assets/sfx/hit-big.mp3", "js/custombg.js", "js/views/home.js", "js/vendor/pdf-lib.min.js",
  "js/views/roster.js", "js/conditions.js", "js/views/tools.js", "js/views/statussheet.js", "js/views/effects.js", "assets/hint-cap.png", "js/views/jump.js", "js/sheetlayout.js", "js/phys.js", "js/lifestate.js", "js/namegen.js", "js/namedata.js", "js/spellnames.js", "js/views/layoutedit.js", "js/featurelist.js", "js/views/features.js", "js/hints.js", "js/packs.js", "js/containers.js", "js/views/stash.js", "js/encumbrance.js", "js/capacity.js", "js/popupkind.js", "js/layoutdrag.js", "js/kits.js", "js/shopdata.js", "js/shopsearch.js", "js/views/packview.js", "js/spellfx.js", "js/statfx.js",
  "js/nav.js", "js/levelcommit.js", "js/buildplan.js", "js/views/create.js", "js/views/cxshop.js", "js/views/shopkit.js", "js/views/shop.js", "js/views/stats.js", "js/levelfix.js", "js/tour.js", "js/storagerisk.js", "js/trash.js", "js/lootbox.js", "js/tabsseen.js", "js/views/lootbox.js", "js/subclassinfo.js",
  "js/dmmode.js",
  "js/dmactions.js",
  "js/views/dmmode.js", "js/bestiary.js", "js/views/bestiary.js", "js/foegen.js", "js/views/studio.js", "js/views/studiobench.js", "js/views/studioframe.js", "js/views/studiomake.js", "js/views/studioparts.js", "js/views/studiolaptop.js", "js/monver.js", "js/reshape.js", "js/foetools.js", "js/studioacts.js", "js/monexport.js", "js/monfind.js", "js/studiostore.js", "js/studiofields.js", "js/studioload.js", "js/views/studionew.js", "js/views/dmview.js", "js/views/dmtable.js", "js/whatsnew.js", "js/spellinfo.js", "js/spelllists.js", "js/areagrid.js", "js/views/spellicon.js", "js/views/spellbrowser.js", "js/views/whatsnew.js", "js/tourdata.js", "js/featfit.js", "js/featpicks.js", "js/elixirs.js", "js/views/companion.js", "js/views/featpicks.js", "js/views/sheet.js", "js/views/modals.js", "js/views/levelup.js", "js/views/settings.js", "js/views/species.js", "js/views/codex.js", "js/views/dm.js", "js/views/loadout.js", "js/views/classicgear.js", "js/effects.js", "js/attackctx.js",
  "data/library.enc.json", "data/campaign.json", "data/seed-gandork.json", "data/seed-rylan.json", "data/oneshot.json", "js/views/oneshot.js", "data/terms.json", "data/srd-names.json",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  // cache: "reload" skips the browser's HTTP cache so the new copy is really new.
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES.map((u) => new Request(u, { cache: "reload" })))));
  // No skipWaiting here: the page decides when to switch (see index.html).
});

self.addEventListener("message", (event) => {
  if (event.data === "apply-update") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== FONTS && k !== "rules-good").map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function putCopy(cacheName, request, response) {
  if (!response || (!response.ok && response.type !== "opaque")) return;
  const copy = response.clone(); // clone synchronously, before the body is read
  caches.open(cacheName).then((c) => c.put(request, copy));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { putCopy(FONTS, req, res); return res; })));
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes("/data/") && url.pathname.endsWith(".json")) {
    event.respondWith(
      fetch(req, { cache: "no-cache" }).then((res) => { putCopy(SHELL, req, res); return res; })
        .catch(() => caches.open(SHELL).then((c) => c.match(req, { ignoreSearch: true })))
    );
    return;
  }

  // App files: only from this release's cache, so every file matches.
  event.respondWith(
    caches.open(SHELL).then((c) => c.match(req, { ignoreSearch: true }))
      .then((hit) => hit || fetch(req).then((res) => { putCopy(SHELL, req, res); return res; }))
  );
});
