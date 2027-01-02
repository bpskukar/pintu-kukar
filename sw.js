/* PINTU Kukar — service worker: halaman tetap terbuka walau sinyal lemah.
   Hanya berkas situs yang disimpan. Daftar berkas disimpan terpisah (IndexedDB) oleh aplikasi. */
var CACHE = "pintu-v20270104a";
var INTI = ["./", "index.html", "assets/css/style.css", "assets/css/jalur.css", "assets/js/config.js", "assets/js/cari.js", "assets/js/kanal.js", "assets/js/dls.js", "assets/js/evaluasi.js", "assets/js/bersama.js", "assets/js/kenali.js", "assets/js/xlsx-mini.js", "assets/js/jalur.js", "assets/data/jalur-bukti.json", "assets/js/app.js", "assets/js/hari-ini.js", "assets/css/hari-ini.css", "manifest.webmanifest", "assets/img/favicon.svg", "assets/img/icon-192.png"];
self.addEventListener("install", function (e) {
  /* "reload": jangan ambil dari simpanan browser (GitHub Pages 10 menit), yang bisa masih versi lama */
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(INTI.map(function (u) { return new Request(u, { cache: "reload" }); })).catch(function () {}); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  if (/\.(mp4|pdf)(\?|$)/.test(req.url)) return;   /* video dan PDF diambil bertahap (range), jangan lewat simpanan */
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req, { cache: "no-cache" }).then(function (res) {
      if (res && res.ok) { var salin = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, salin); }); }
      return res;
    }).catch(function () {
      /* utamakan versi yang persis sama; index.html hanya pengganti untuk halaman, bukan untuk skrip/gaya */
      return caches.match(req).then(function (r) { return r || caches.match(req, { ignoreSearch: true }); }).then(function (r) { return r || (req.mode === "navigate" ? caches.match("index.html") : Response.error()); });
    }));
    return;
  }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(function (r) {
      return r || fetch(req).then(function (res) { var salin = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, salin); }); return res; });
    }));
  }
});
