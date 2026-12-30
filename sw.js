const CACHE_NAME = "hisab-v11";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=11",
  "./app.js?v=11",
  "./lang.js?v=6",
  "./firebase-config.js?v=6",
  "./emailjs-config.js?v=6",
  "./manifest.json"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(STATIC_ASSETS);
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
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  const reqUrl = event.request.url;

  // Only handle GET requests and skip Firebase/external APIs and sw.js itself
  if (
    event.request.method !== "GET" ||
    reqUrl.includes("sw.js") ||
    reqUrl.includes("firestore.googleapis.com") ||
    reqUrl.includes("identitytoolkit.googleapis.com")
  ) {
    return;
  }

  const isSameOrigin = reqUrl.startsWith(self.location.origin);
  const fetchRequest = isSameOrigin
    ? new Request(event.request, { cache: "no-cache" })
    : event.request;

  // Network-First strategy (bypassing stale HTTP cache for same-origin files)
  event.respondWith(
    fetch(fetchRequest)
      .then(function (networkResponse) {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(function () {
        return caches.match(event.request).then(function (cached) {
          return cached || (isSameOrigin ? caches.match("./index.html") : undefined);
        });
      })
  );
});
