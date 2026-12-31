/* GAMEVERSE AI — Service Worker
   يجعل التطبيق يعمل كتطبيق أندرويد مثبت: إقلاع فوري، عمل دون اتصال للهيكل
   الأساسي، وتحديث تلقائي عند نشر نسخة جديدة. */
const CACHE = "gameverse-v1";
const SHELL = ["/", "/manifest.webmanifest", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    // الصور الخارجية: شبكة أولًا مع تخزين مؤقت
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => undefined);
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || Response.error())),
    );
    return;
  }
  if (url.pathname.startsWith("/api/")) return; // بيانات حيّة دائمًا من الخادم
  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => undefined);
            return res;
          })
          .catch(() => caches.match("/")),
    ),
  );
});
