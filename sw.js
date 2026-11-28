// SoundDrop Service Worker: lets the app open with no internet.
// Network first: when online the newest version loads and a copy is saved;
// when offline (airplane mode) the saved copy is used. "no-cache" asks the
// server whether a file changed, so a new version shows on the next load.
const CACHE = "sounddrop-v11";                    // change the name to replace old saved copies
const FILES = ["./", "./index.html", "./style.css", "./future.css", "./bootstrap.min.css", "./app.js", "./modem.js", "./icon.svg",
  "./manifest.webmanifest", "./fonts/space-grotesk.woff2", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];

// install: save every file of the app
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

// activate: delete copies saved by older versions
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// fetch: try the network, fall back to the saved copy
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url), home = new URL("./", self.registration.scope).pathname;
  const isApp = req.mode === "navigate" && (url.pathname === home || url.pathname === home + "index.html");
  const key = isApp ? "./index.html" : req;                     // the app itself is always index.html
  event.respondWith(
    fetch(req.mode === "navigate" ? new Request(req.url, { cache: "no-cache" }) : new Request(req, { cache: "no-cache" }))
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((cache) => cache.put(key, copy)); }
        return res;
      })
      .catch(() => caches.match(key, { ignoreSearch: true }))
  );
});
