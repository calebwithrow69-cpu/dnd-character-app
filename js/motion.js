// The one answer to "should this move less?": the app's Motion setting or the device's own. ASCII only.
// Every script effect asks here; CSS uses :root[data-motion="reduced"] and prefers-reduced-motion.
export function reducedMotion() {
  return document.documentElement.getAttribute("data-motion") === "reduced"
    || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
}
