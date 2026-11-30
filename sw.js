/* ==========================================================================
   sw.js
   トロッコアドベンチャー：ワールドフラッグ197
   Service Worker（GitHub Pages HTTPS配信＆オフライン動作対応）
   ========================================================================== */

const CACHE_NAME = "worldflag197-trocco-v1";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.webmanifest",
  "./data/glossary.js",
  "./data/countries.js",
  "./js/storage.js",
  "./js/audio.js",
  "./js/scene3d.js",
  "./js/quiz.js",
  "./js/report.js",
  "./js/passport.js",
  "./js/share.js",
  "./js/main.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return Promise.resolve();
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  const isSameOrigin = url.origin === self.location.origin;
  const isExternalAsset =
    url.hostname === "flagcdn.com" ||
    url.hostname === "cdnjs.cloudflare.com" ||
    url.hostname === "unpkg.com";

  if (!isSameOrigin && !isExternalAsset) return;

  event.respondWith(
    caches.match(req).then(function (cachedResponse) {
      const fetchPromise = fetch(req)
        .then(function (networkResponse) {
          if (
            networkResponse &&
            (networkResponse.status === 200 || networkResponse.type === "opaque")
          ) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, clone);
            });
          }
          return networkResponse;
        })
        .catch(function () {
          return cachedResponse;
        });

      return cachedResponse || fetchPromise;
    })
  );
});
