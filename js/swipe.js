// Swipe between sheet sub-tabs on a phone. Pure rules, no listeners (those live in app.js). ASCII only.
export const SWIPE = { minX: 64, maxMs: 600, ratio: 1.8, edge: 28, maxWidth: 700 };

// -1 = previous tab (finger moved right), 1 = next tab (finger moved left), 0 = not a swipe.
// A swipe that starts at a screen edge is left to the system (back gesture); one that starts on a horizontal scroller scrolls it.
export function swipeDir(dx, dy, ms, startX, width, onScroller) {
  if (onScroller || ms > SWIPE.maxMs) return 0;
  if (startX < SWIPE.edge || startX > width - SWIPE.edge) return 0;
  if (Math.abs(dx) < SWIPE.minX || Math.abs(dx) < Math.abs(dy) * SWIPE.ratio) return 0;
  return dx < 0 ? 1 : -1;
}

// Is a horizontal scroller (or a control that uses horizontal drags) under this element?
export function hasHScroll(el) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    if (n.matches && n.matches("input,textarea,select,canvas,[contenteditable],.rstage,.modal,.subtabs")) return true;
    const cs = getComputedStyle(n);
    if ((cs.overflowX === "auto" || cs.overflowX === "scroll") && n.scrollWidth > n.clientWidth + 1) return true;
  }
  return false;
}

// Only on the sheet's own page, phone width, nothing open on top.
export function swipeOk(app, target) {
  if (app.prefs && app.prefs.swipetabs === false) return false;
  if (app.screen !== "sheet" || app.sheetTab !== "stats" || app.modal || app.hubOpen) return false;
  if (typeof innerWidth === "number" && innerWidth >= SWIPE.maxWidth) return false;
  return !!(typeof document !== "undefined" && document.querySelector(".subtabs button[data-sub]"));
}
