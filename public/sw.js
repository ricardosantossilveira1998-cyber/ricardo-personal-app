const CACHE = "rs-app-v2";
const SHELL = ["/", "/index.html", "/app.js", "/exercises.js", "/styles.css", "/manifest.webmanifest", "/logo.png", "/icon-192.png",
  "/vendor/leaflet/leaflet.css", "/vendor/leaflet/leaflet.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.pathname.startsWith("/api/")) return; // dados sempre pela rede; o app guarda cópia própria
  if (url.hostname.endsWith("tile.openstreetmap.org")) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put("/index.html", c)); return r; }).catch(() => caches.match("/index.html")));
    return;
  }
  // rede primeiro, cache se estiver offline
  e.respondWith(fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; }).catch(() => caches.match(req)));
});

// Aviso de fim do descanso (melhor esforço: o sistema pode pausar o app em segundo plano)
let restT;
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type === "rest") {
    clearTimeout(restT);
    restT = setTimeout(() => {
      self.clients.matchAll({ type: "window" }).then((cs) => {
        const visible = cs.some((c) => c.visibilityState === "visible");
        if (!visible) self.registration.showNotification("Descanso acabou! 💪", { body: `Próxima série: ${d.label || ""}`, tag: "rest", renotify: true, vibrate: [300, 100, 300] });
      });
    }, (d.seconds || 60) * 1000);
  }
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow("/"))));
});
