/*
  Service worker: salva i file dell'app nel telefono, così funziona senza internet.
  IMPORTANTE: ogni volta che modifichi un file dell'app, aumenta il numero di VERSIONE qui sotto,
  altrimenti i telefoni continuano a usare la copia vecchia.
*/
var VERSIONE = "allenamento-v2";
var FILE = [
  "./", "index.html", "style.css", "app.js", "programma.js", "programmi.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSIONE).then(function (c) { return c.addAll(FILE.map(function (f) { return new Request(f, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (nomi) {
    return Promise.all(nomi.filter(function (n) { return n !== VERSIONE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

// prima la copia salvata (veloce e offline), intanto si aggiorna in background se c'è internet
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.open(VERSIONE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (salvata) {
      var rete = fetch(e.request).then(function (r) {
        if (r && r.ok && new URL(e.request.url).origin === location.origin) c.put(e.request, r.clone());
        return r;
      }).catch(function () { return salvata; });
      return salvata || rete;
    });
  }));
});
