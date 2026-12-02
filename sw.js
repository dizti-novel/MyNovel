const CACHE = "mynovel-shell-v10";

const FILES = [
  "./",
  "./index.html",
  "./app.js",
  "./manifest.json",
  "./my-novel-icon-192.png",
  "./my-novel-icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE).map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);

  if (url.origin === location.origin) {
    const isAppShell = ["app.js", "index.html", "sw.js"].includes(url.pathname.split("/").pop()) || url.pathname.endsWith("/");
    if (isAppShell) {
      event.respondWith(
        fetch(event.request).then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, copy));
          }
          return response;
        }).catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          return caches.match("./index.html");
        })
      );
    } else {
      event.respondWith(
        caches.match(event.request).then(response => response || fetch(event.request))
      );
    }
  }
});
