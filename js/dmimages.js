// Creature images for the DM table screen. One image per group (all "Goblin 1".."Goblin 20" share one), kept in this browser's IndexedDB,
// shrunk before saving, carried in full backups, never uploaded. A second window (the TV) hears about changes through a BroadcastChannel.
// ASCII only.

const DB = "cr-dm-images", STORE = "i", MAXSIDE = 720;
const cache = new Map();
let ready = null, broken = false, chan = null;
const listeners = [];

function open() {
  return new Promise((res, rej) => {
    if (typeof indexedDB === "undefined") return rej(new Error("no indexedDB"));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function readAll() {
  const db = await open();
  await new Promise(done => {
    const tx = db.transaction(STORE, "readonly"), q = tx.objectStore(STORE).openCursor();
    q.onsuccess = () => { const c = q.result; if (c) { cache.set(c.key, c.value); c.continue(); } };
    tx.oncomplete = done; tx.onerror = done; tx.onabort = done;
  });
  db.close();
}
export function loadImages(force = false) {
  if (ready && !force) return ready;
  ready = (async () => { try { cache.clear(); await readAll(); } catch (e) { broken = true; } })();
  return ready;
}
export const imageFor = key => (key && cache.get(key)) || "";
export const imagesBroken = () => broken;
export const allImages = () => Object.fromEntries(cache);

function tell() {
  try { if (typeof BroadcastChannel !== "undefined") { chan = chan || new BroadcastChannel("cr-dm-images"); chan.postMessage({ at: Date.now() }); } } catch (e) { /* the other window just keeps its copy */ }
}
// Call once: runs `fn` after another window changed an image (the cache is already refreshed).
export function onImagesChanged(fn) {
  listeners.push(fn);
  try {
    if (typeof BroadcastChannel !== "undefined" && !onImagesChanged._ch) {
      onImagesChanged._ch = new BroadcastChannel("cr-dm-images");
      onImagesChanged._ch.onmessage = () => { loadImages(true).then(() => listeners.forEach(f => f())); };
    }
  } catch (e) { /* no channel: the other window refreshes on its next load */ }
}

async function write(fn) {
  try {
    const db = await open();
    await new Promise((done, fail) => { const tx = db.transaction(STORE, "readwrite"); fn(tx.objectStore(STORE)); tx.oncomplete = done; tx.onerror = () => fail(tx.error); tx.onabort = () => fail(tx.error); });
    db.close(); return true;
  } catch (e) { broken = true; return false; }
}

// Keep the picture as it is (so a cut-out with a clear background stays clear), only scaled down. Photos become JPEG.
export function shrink(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const sc = Math.min(1, MAXSIDE / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      const keepAlpha = /png|webp|gif/.test(file.type || "");
      res(keepAlpha ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("That file isn't an image the browser can open.")); };
    img.src = url;
  });
}
// Returns true when it was also saved for next time.
export async function saveImage(key, file) {
  if (!key) return false;
  const data = await shrink(file); cache.set(key, data);
  const ok = await write(s => s.put(data, key)); tell(); return ok;
}
export async function removeImage(key) { cache.delete(key); const ok = await write(s => s.delete(key)); tell(); return ok; }
export async function importImages(obj) {
  const entries = Object.entries(obj || {}).filter(([k, v]) => k && typeof v === "string" && v.startsWith("data:image/"));
  entries.forEach(([k, v]) => cache.set(k, v));
  if (entries.length) { await write(s => entries.forEach(([k, v]) => s.put(v, k))); tell(); }
  return entries.length;
}
