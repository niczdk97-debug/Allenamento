/*
  Service worker: salva i file dell'app nel telefono, così funziona senza internet.

  IMPORTANTE: ogni volta che modifichi un file dell'app, aumenta il numero di VERSIONE qui sotto.
  Il telefono se ne accorge, scarica TUTTI i file nuovi insieme e solo dopo li usa
  (così non si mescolano mai file vecchi e nuovi). I dati degli allenamenti non vengono toccati.
*/
var VERSIONE = "allenamento-v6";
var PREFISSO = "allenamento-"; // si cancellano solo le copie di questa app, mai quelle di altri siti
var FILE = [
  "./", "index.html", "style.css", "app.js", "programma.js", "programmi.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSIONE).then(function (c) {
    // "reload" = scarica dalla rete, non da copie vecchie del browser
    return c.addAll(FILE.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (nomi) {
    return Promise.all(nomi.filter(function (n) { return n.indexOf(PREFISSO) === 0 && n !== VERSIONE; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

// si usa sempre la copia salvata della versione corrente; la rete solo per ciò che manca
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSIONE).then(function (c) {
    var richiesta = e.request.mode === "navigate" ? "./" : e.request; // aprire l'app = pagina principale
    return c.match(richiesta, { ignoreSearch: true }).then(function (salvata) {
      return salvata || fetch(e.request);
    });
  }));
});
