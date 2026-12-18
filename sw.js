const CACHE = "nynas-v2-shell-v7";
const CORE = [
  "./", "./index.html", "./styles.css", "./app.js",
  "./manifest.webmanifest", "./app-icon.svg", "./favicon.svg",
  "./favicon.png", "./data/menu.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("nynas-v2-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);

    // Menu data changes independently of the app shell: always prefer the
    // newest published JSON, while keeping the last good copy for offline use.
    if (url.pathname.endsWith("/data/menu.json")) {
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
          return response;
        }
        if (cached) return cached;
        return response;
      } catch (error) {
        if (cached) return cached;
        return new Response("Matsedeln är inte tillgänglig offline ännu.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    }

    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && request.destination !== "document") {
        const cache = await caches.open(CACHE);
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      if (request.mode === "navigate") return caches.match("./index.html");
      return new Response("Offline – innehållet är inte tillgängligt ännu.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});