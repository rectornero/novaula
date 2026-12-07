// Novaula ha lasciato novaula.netlify.app. Questo service worker sostituisce quello vecchio, svuota la cache,
// si disinstalla e porta le schede aperte al nuovo indirizzo (stesso percorso e stesso #).
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.registration.unregister(); })
      .then(function () { return self.clients.matchAll({ type: "window" }); })
      .then(function (list) {
        list.forEach(function (c) {
          var u = new URL(c.url);
          c.navigate("https://novaula.pages.dev" + u.pathname + u.search + u.hash).catch(function () {});
        });
      })
  );
});
