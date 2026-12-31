const VERSION = "til-preview-v15";
const SHELL = ["/", "/families", "/venues", "/responders", "/demo", "/pierce", "/pricing", "/products", "/studio", "/vorlan", "/contact", "/install", "/settings", "/privacy", "/terms", "/offline.html", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Never intercept media or byte-range requests: iOS Safari loads <video> with
  // Range: bytes=... (HTTP 206), and caching a 206 response throws.
  if (req.headers.has("range")) return;
  if (url.pathname.startsWith("/media/")) return;
  if (req.destination === "video" || req.destination === "audio") return;
  if (url.pathname.startsWith("/data/")) {
    event.respondWith(
      caches.open(VERSION).then(async (cache) => {
        const cached = await cache.match(req);
        const fetched = fetch(req)
          .then((res) => {
            if (res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => undefined);
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      }),
    );
    return;
  }
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.status === 200 && res.type !== "opaque") {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(async () => (await caches.match(req)) || caches.match("/offline.html")),
  );
});
