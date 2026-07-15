const STATIC_CACHE = "fake-notif-static-v3";
const ASSET_CACHE = "fake-notif-assets-v1";
const LOGO_PATH = "/uploaded-logo";

const ASSETS = ["/", "/index.html", "/app.js", "/manifest.json", "/icons/icon.svg", "/icons/icon-192.svg", "/icons/icon-512.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== ASSET_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (url.pathname === LOGO_PATH) {
    event.respondWith(
      caches
        .open(ASSET_CACHE)
        .then((cache) => cache.match(LOGO_PATH))
        .then((res) => res || fetch("icons/icon-512.svg"))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((clientList) => {
      if (clientList.length > 0) return clientList[0].focus();
      return clients.openWindow("/");
    })
  );
});
